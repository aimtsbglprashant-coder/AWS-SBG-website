import rateLimit from 'express-rate-limit';
import { PortalState } from '../models/PortalState.js';

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const ADMIN_MAX_CONCURRENT_SESSIONS = parsePositiveInt(
  process.env.ADMIN_MAX_CONCURRENT_SESSIONS,
  4
);
export const DESK_MAX_CONCURRENT_SESSIONS = parsePositiveInt(
  process.env.DESK_MAX_CONCURRENT_SESSIONS,
  15
);
export const LOGIN_LOCKOUT_MS = parsePositiveInt(
  process.env.LOGIN_LOCKOUT_MS,
  25 * 60 * 1000 // 25 minutes (wrong password lockout only)
);
export const LOGIN_MAX_FAILED_ATTEMPTS = parsePositiveInt(
  process.env.LOGIN_MAX_FAILED_ATTEMPTS,
  5
);
// Raised for shared seminar NAT; still caps brute-force attempts across rotating x-device-id headers
export const LOGIN_IP_CAP_MAX_FAILED_ATTEMPTS = parsePositiveInt(
  process.env.LOGIN_IP_CAP_MAX_FAILED_ATTEMPTS,
  100
);

// Write-through in-memory cache + fallback when MongoDB is temporarily unreachable
const stateCache = {
  session: {
    admin: new Map(), // sessionId -> expiresAtMs
    desk: new Map()
  }
};

const portalLimits = {
  admin: ADMIN_MAX_CONCURRENT_SESSIONS,
  desk: DESK_MAX_CONCURRENT_SESSIONS
};

const getClientIp = (req) => {
  if (typeof req.ip === 'string' && req.ip.trim()) {
    return req.ip.replace(/^::ffff:/, '').trim();
  }
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
};

// Shared Email + Shared WiFi safe key: combines IP + per-browser deviceId
const getDeviceKey = (req) => {
  const ip = getClientIp(req);
  const rawDeviceId = req.headers?.['x-device-id'] || req.body?.deviceId || '';
  const deviceId = typeof rawDeviceId === 'string' ? rawDeviceId.trim().slice(0, 80) : '';
  return deviceId ? `${ip}:${deviceId}` : ip;
};

const pruneExpiredMap = (map, nowMs = Date.now()) => {
  for (const [key, expiresAtMs] of map.entries()) {
    if (expiresAtMs <= nowMs) {
      map.delete(key);
    }
  }
};

const countCachedActiveSessions = (portal, nowMs = Date.now()) => {
  const map = stateCache.session[portal];
  if (!map) return 0;
  pruneExpiredMap(map, nowMs);
  return map.size;
};

const purgeExpiredSessions = async (portal, now = new Date()) => {
  try {
    await PortalState.deleteMany({
      portal,
      kind: 'session',
      expiresAt: { $lte: now }
    });
  } catch {
    // Ignore transient DB errors
  }
};

export const getActiveSessionCount = async (portal) => {
  const map = stateCache.session[portal];
  if (!map) return 0;

  const now = new Date();
  pruneExpiredMap(map, now.getTime());

  try {
    await purgeExpiredSessions(portal, now);
    return await PortalState.countDocuments({
      portal,
      kind: 'session',
      expiresAt: { $gt: now }
    });
  } catch {
    return countCachedActiveSessions(portal, now.getTime());
  }
};

export const registerPortalSession = async (portal, sessionId, ttlMs) => {
  const map = stateCache.session[portal];
  if (!map || !sessionId) return { allowed: false, registered: false };

  const maxConcurrent = portalLimits[portal] ?? 4;
  const key = String(sessionId);
  const nowMs = Date.now();
  const expiresAtMs = nowMs + ttlMs;
  const expiresAt = new Date(expiresAtMs);

  pruneExpiredMap(map, nowMs);

  try {
    await purgeExpiredSessions(portal, new Date(nowMs));

    const activeCount = await PortalState.countDocuments({
      portal,
      kind: 'session',
      expiresAt: { $gt: new Date(nowMs) }
    });

    if (!map.has(key) && activeCount >= maxConcurrent) {
      return { allowed: false, registered: false, activeCount, maxConcurrent };
    }

    map.set(key, expiresAtMs);

    await PortalState.updateOne(
      { portal, kind: 'session', key },
      { $set: { expiresAt } },
      { upsert: true }
    );

    return { allowed: true, registered: true, activeCount: activeCount + (map.has(key) ? 0 : 1), maxConcurrent };
  } catch {
    if (!map.has(key) && map.size >= maxConcurrent) {
      return { allowed: false, registered: false, activeCount: map.size, maxConcurrent };
    }
    map.set(key, expiresAtMs);
    return { allowed: true, registered: true, activeCount: map.size, maxConcurrent };
  }
};

export const removePortalSession = async (portal, sessionId) => {
  const map = stateCache.session[portal];
  if (!map || !sessionId) return;

  const key = String(sessionId);
  map.delete(key);

  try {
    await PortalState.deleteOne({ portal, kind: 'session', key });
  } catch {
    // Ignore transient DB errors
  }
};

const createCapacityMiddleware = (portal, maxConcurrent, label) => async (req, res, next) => {
  const activeCount = await getActiveSessionCount(portal);
  if (activeCount >= maxConcurrent) {
    return res.status(409).json({
      success: false,
      code: 'MAX_SESSIONS_REACHED',
      maxSessions: maxConcurrent,
      message: `${label} has reached its maximum limit of ${maxConcurrent} active users. A slot opens immediately when someone logs out.`
    });
  }

  return next();
};

export const adminCapacityLimiter = createCapacityMiddleware(
  'admin',
  ADMIN_MAX_CONCURRENT_SESSIONS,
  'Admin portal'
);

export const deskCapacityLimiter = createCapacityMiddleware(
  'desk',
  DESK_MAX_CONCURRENT_SESSIONS,
  'Scan Desk portal'
);

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parsePositiveInt(process.env.GENERAL_RATE_LIMIT_MAX, 2000),
  skip: (req) => req.path === '/health' || req.method === 'HEAD',
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again in 15 minutes.' }
});

export const registrationLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: parsePositiveInt(process.env.REGISTRATION_RATE_LIMIT_MAX, 20),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many registration requests. Please wait a few minutes.' }
});

export const attendanceLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: parsePositiveInt(process.env.ATTENDANCE_RATE_LIMIT_MAX, 30),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Attendance rate limit exceeded. Please wait a moment.' }
});

export const lookupLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: parsePositiveInt(process.env.LOOKUP_RATE_LIMIT_MAX, 40),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many certificate search attempts. Please try again shortly.' }
});

export const downloadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: parsePositiveInt(process.env.DOWNLOAD_RATE_LIMIT_MAX, 60),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Download limit exceeded. Please try again shortly.' }
});

export const adminIpCapLimiter = rateLimit({
  windowMs: LOGIN_LOCKOUT_MS,
  max: LOGIN_IP_CAP_MAX_FAILED_ATTEMPTS,
  skipSuccessfulRequests: true,
  keyGenerator: getClientIp,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many failed admin login attempts from this network. Blocked for 25 minutes.'
  }
});

export const deskIpCapLimiter = rateLimit({
  windowMs: LOGIN_LOCKOUT_MS,
  max: LOGIN_IP_CAP_MAX_FAILED_ATTEMPTS,
  skipSuccessfulRequests: true,
  keyGenerator: getClientIp,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many failed Scan Desk login attempts from this network. Blocked for 25 minutes.'
  }
});

export const adminLoginLimiter = rateLimit({
  windowMs: LOGIN_LOCKOUT_MS,
  max: LOGIN_MAX_FAILED_ATTEMPTS,
  skipSuccessfulRequests: true,
  keyGenerator: getDeviceKey,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many failed admin login attempts from this device. Blocked for 25 minutes.'
  }
});

export const deskLoginLimiter = rateLimit({
  windowMs: LOGIN_LOCKOUT_MS,
  max: LOGIN_MAX_FAILED_ATTEMPTS,
  skipSuccessfulRequests: true,
  keyGenerator: getDeviceKey,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many failed Scan Desk login attempts from this device. Blocked for 25 minutes.'
  }
});

export const loginLimiter = adminLoginLimiter;
