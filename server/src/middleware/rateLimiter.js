import rateLimit from 'express-rate-limit';
import { PortalState } from '../models/PortalState.js';

export const ADMIN_MAX_CONCURRENT_SESSIONS = 4;
export const DESK_MAX_CONCURRENT_SESSIONS = 15;
export const OVERFLOW_BLOCK_MS = 15 * 60 * 1000; // 15 minutes
export const LOGIN_LOCKOUT_MS = 25 * 60 * 1000; // 25 minutes
export const LOGIN_MAX_FAILED_ATTEMPTS = 5;
export const LOGIN_IP_CAP_MAX_FAILED_ATTEMPTS = 25; // Fallback cap per IP

// Write-through in-memory cache + fallback when MongoDB is temporarily unreachable
const stateCache = {
  session: {
    admin: new Map(), // sessionId -> expiresAtMs
    desk: new Map()
  },
  overflow: {
    admin: new Map(), // `${ip}:${deviceId}` -> blockedUntilMs
    desk: new Map()
  }
};

// Rely on Express's validated trust-proxy IP first to avoid spoofed X-Forwarded-For bypasses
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

export const getActiveSessionCount = async (portal) => {
  const now = new Date();
  if (!stateCache.session[portal]) return 0;

  try {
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
  if (!map || !sessionId) return;

  const key = String(sessionId);
  const expiresAtMs = Date.now() + ttlMs;
  const expiresAt = new Date(expiresAtMs);

  pruneExpiredMap(map, Date.now());
  map.set(key, expiresAtMs);

  try {
    await PortalState.updateOne(
      { portal, kind: 'session', key },
      { $set: { expiresAt } },
      { upsert: true }
    );
  } catch {
    // Fallback cache remains active if DB write blips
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

const getOverflowBlockUntil = async (portal, key, nowMs) => {
  const map = stateCache.overflow[portal];
  if (!map) return 0;

  try {
    const doc = await PortalState.findOne(
      { portal, kind: 'overflow', key, expiresAt: { $gt: new Date(nowMs) } },
      { expiresAt: 1 }
    ).lean();

    if (doc?.expiresAt) {
      const expiresAtMs = new Date(doc.expiresAt).getTime();
      map.set(key, expiresAtMs);
      return expiresAtMs;
    }
  } catch {
    // Fallback to local cache
  }

  pruneExpiredMap(map, nowMs);
  return map.get(key) || 0;
};

const setOverflowBlockUntil = async (portal, key, blockedUntilMs) => {
  const map = stateCache.overflow[portal];
  if (!map) return;

  map.set(key, blockedUntilMs);

  try {
    await PortalState.updateOne(
      { portal, kind: 'overflow', key },
      { $set: { expiresAt: new Date(blockedUntilMs) } },
      { upsert: true }
    );
  } catch {
    // Ignore transient DB errors
  }
};

const createCapacityMiddleware = (portal, maxConcurrent, label) => async (req, res, next) => {
  const now = Date.now();
  const key = getDeviceKey(req);

  // 1. Check if this IP+deviceId is currently in a 15-minute overflow block (DB-backed)
  const blockedUntil = await getOverflowBlockUntil(portal, key, now);
  if (blockedUntil > now) {
    const minsLeft = Math.max(1, Math.ceil((blockedUntil - now) / 60000));
    return res.status(429).json({
      success: false,
      message: `${label} is currently full. Access temporarily blocked for ${minsLeft} more minute(s).`
    });
  }

  // 2. If active session capacity is full, block only this device for 15 minutes
  const activeCount = await getActiveSessionCount(portal);
  if (activeCount >= maxConcurrent) {
    await setOverflowBlockUntil(portal, key, now + OVERFLOW_BLOCK_MS);
    return res.status(429).json({
      success: false,
      message: `${label} has reached its maximum limit of ${maxConcurrent} active users. Please try again after 15 minutes.`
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
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again in 15 minutes.' }
});

export const registrationLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many registration requests. Please wait a few minutes.' }
});

export const attendanceLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Attendance rate limit exceeded. Please wait a moment.' }
});

export const lookupLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many certificate search attempts. Please try again shortly.' }
});

export const downloadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Download limit exceeded. Please try again shortly.' }
});

// Fallback cap per IP (prevents attackers from bypassing limit with random x-device-id headers)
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

// Admin login: >5 failed attempts per IP+deviceId => 25 min block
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

// Scan Desk login: >5 failed attempts per IP+deviceId => 25 min block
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