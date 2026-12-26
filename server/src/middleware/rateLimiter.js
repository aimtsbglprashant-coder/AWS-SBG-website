import rateLimit from 'express-rate-limit';

export const ADMIN_MAX_CONCURRENT_SESSIONS = 4;
export const DESK_MAX_CONCURRENT_SESSIONS = 15;
export const OVERFLOW_BLOCK_MS = 15 * 60 * 1000; // 15 minutes
export const LOGIN_LOCKOUT_MS = 25 * 60 * 1000; // 25 minutes
export const LOGIN_MAX_FAILED_ATTEMPTS = 5;
export const LOGIN_IP_CAP_MAX_FAILED_ATTEMPTS = 25; // Fallback cap per IP

// In-memory trackers for active sessions and 15-min overflow blocks
const activeSessions = {
  admin: new Map(), // unique sessionId -> expiresAtMs
  desk: new Map()   // unique sessionId -> expiresAtMs
};

const overflowBlocks = {
  admin: new Map(), // `${ip}:${deviceId}` -> blockedUntilMs
  desk: new Map()   // `${ip}:${deviceId}` -> blockedUntilMs
};

const getClientIp = (req) => {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
};

// Shared Email + Shared WiFi safe key: combines IP + per-browser deviceId
const getDeviceKey = (req) => {
  const ip = getClientIp(req);
  const rawDeviceId = req.headers?.['x-device-id'] || req.body?.deviceId || '';
  const deviceId = typeof rawDeviceId === 'string' ? rawDeviceId.trim().slice(0, 80) : '';
  return deviceId ? `${ip}:${deviceId}` : ip;
};

const pruneExpired = (map, now = Date.now()) => {
  for (const [key, expiresAt] of map.entries()) {
    if (expiresAt <= now) {
      map.delete(key);
    }
  }
};

export const getActiveSessionCount = (portal) => {
  const store = activeSessions[portal];
  if (!store) return 0;
  pruneExpired(store);
  return store.size;
};

export const registerPortalSession = (portal, sessionId, ttlMs) => {
  const store = activeSessions[portal];
  if (!store || !sessionId) return;
  pruneExpired(store);
  store.set(String(sessionId), Date.now() + ttlMs);
};

export const removePortalSession = (portal, sessionId) => {
  const store = activeSessions[portal];
  if (!store || !sessionId) return;
  store.delete(String(sessionId));
};

const createCapacityMiddleware = (portal, maxConcurrent, label) => (req, res, next) => {
  const now = Date.now();
  const blocks = overflowBlocks[portal];
  const sessions = activeSessions[portal];
  const key = getDeviceKey(req);

  pruneExpired(blocks, now);
  pruneExpired(sessions, now);

  // 1. Check if this IP+deviceId is currently in a 15-minute overflow block
  const blockedUntil = blocks.get(key);
  if (blockedUntil && blockedUntil > now) {
    const minsLeft = Math.max(1, Math.ceil((blockedUntil - now) / 60000));
    return res.status(429).json({
      success: false,
      message: `${label} is currently full. Access temporarily blocked for ${minsLeft} more minute(s).`
    });
  }

  // 2. If capacity is full, block only this device for 15 minutes
  if (sessions.size >= maxConcurrent) {
    blocks.set(key, now + OVERFLOW_BLOCK_MS);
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