import rateLimit from 'express-rate-limit';
import { PortalState } from '../models/PortalState.js';

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parseNonNegativeInt = (value, fallback) => {
  if (value === undefined || value === null || String(value).trim() === '') {
    return fallback;
  }
  const parsed = Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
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
// High safety cap strictly for wrong-password storms with rotating x-device-id headers.
// Set LOGIN_IP_CAP_MAX_FAILED_ATTEMPTS=0 in .env to disable completely.
export const LOGIN_IP_CAP_MAX_FAILED_ATTEMPTS = parseNonNegativeInt(
  process.env.LOGIN_IP_CAP_MAX_FAILED_ATTEMPTS,
  100
);

const SLOT_KEY_REGEX = /^slot:\d+$/;
const DEVICE_LOCK_KIND = 'device_lock';
const IP_CAP_KIND = 'ip_cap';

const portalLimits = {
  admin: ADMIN_MAX_CONCURRENT_SESSIONS,
  desk: DESK_MAX_CONCURRENT_SESSIONS
};

const portalLabels = {
  admin: 'admin',
  desk: 'Scan Desk'
};

// Emergency in-memory fallback caches (used ONLY if MongoDB is temporarily unreachable)
const stateCache = {
  session: {
    admin: new Map(), // slotKey -> { sessionId, expiresAtMs }
    desk: new Map()
  },
  deviceLock: {
    admin: new Map(), // lockKey -> { attempts, lockUntilMs, expiresAtMs }
    desk: new Map()
  },
  ipCap: {
    admin: new Map(), // ip -> { attempts, lockUntilMs, expiresAtMs }
    desk: new Map()
  }
};

export const getClientIp = (req) => {
  if (typeof req.ip === 'string' && req.ip.trim()) {
    return req.ip.replace(/^::ffff:/, '').trim();
  }
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
};

export const getDeviceId = (req) => {
  const rawDeviceId = req.headers?.['x-device-id'] || req.body?.deviceId || '';
  if (typeof rawDeviceId !== 'string') return '';
  return rawDeviceId.trim().replace(/\s+/g, '').slice(0, 128);
};

// Shared Wi-Fi + shared email safe lock key: strictly scoped to x-device-id.
// Falls back to IP only when x-device-id is completely absent (never impacts normal browsers).
export const getDeviceLockKey = (req) => {
  const deviceId = getDeviceId(req);
  if (deviceId) {
    return `dev:${deviceId}`;
  }
  return `ip-no-id:${getClientIp(req)}`;
};

const pruneExpiredSessionsMap = (map, nowMs = Date.now()) => {
  for (const [slotKey, entry] of map.entries()) {
    if (!entry || (entry.expiresAtMs || 0) <= nowMs) {
      map.delete(slotKey);
    }
  }
};

const pruneExpiredCountersMap = (map, nowMs = Date.now()) => {
  for (const [key, entry] of map.entries()) {
    const expiredWindow = (entry?.expiresAtMs || 0) <= nowMs;
    const finishedLock = entry?.lockUntilMs > 0 && entry.lockUntilMs <= nowMs;
    if (!entry || expiredWindow || finishedLock) {
      map.delete(key);
    }
  }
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

const countActiveSlotDocs = async (portal, now = new Date()) =>
  PortalState.countDocuments({
    portal,
    kind: 'session',
    key: { $regex: SLOT_KEY_REGEX },
    expiresAt: { $gt: now }
  });

export const getActiveSessionCount = async (portal) => {
  const map = stateCache.session[portal];
  if (!map) return 0;

  const now = new Date();
  pruneExpiredSessionsMap(map, now.getTime());

  try {
    await purgeExpiredSessions(portal, now);
    return await countActiveSlotDocs(portal, now);
  } catch {
    return map.size;
  }
};

export const registerPortalSession = async (portal, sessionId, ttlMs) => {
  const map = stateCache.session[portal];
  if (!map || !sessionId) return { allowed: false, registered: false };

  const maxConcurrent = portalLimits[portal] ?? 4;
  const sid = String(sessionId).trim();
  if (!sid) return { allowed: false, registered: false };

  const nowMs = Date.now();
  const now = new Date(nowMs);
  const expiresAtMs = nowMs + ttlMs;
  const expiresAt = new Date(expiresAtMs);

  pruneExpiredSessionsMap(map, nowMs);

  try {
    // Refresh if this exact sessionId already owns a live slot
    const existing = await PortalState.findOneAndUpdate(
      {
        portal,
        kind: 'session',
        sessionId: sid,
        expiresAt: { $gt: now }
      },
      { $set: { expiresAt } },
      { new: true }
    ).lean();

    if (existing) {
      map.set(existing.key, { sessionId: sid, expiresAtMs });
      const activeCount = await countActiveSlotDocs(portal, now);
      return {
        allowed: true,
        registered: true,
        slotKey: existing.key,
        activeCount,
        maxConcurrent
      };
    }

    // Atomically claim the first free or expired fixed slot (slot:0 .. slot:maxConcurrent-1)
    for (let i = 0; i < maxConcurrent; i += 1) {
      const slotKey = `slot:${i}`;
      try {
        const claimed = await PortalState.findOneAndUpdate(
          {
            portal,
            kind: 'session',
            key: slotKey,
            expiresAt: { $lte: now }
          },
          { $set: { sessionId: sid, expiresAt } },
          { upsert: true, new: true }
        ).lean();

        if (claimed) {
          map.set(slotKey, { sessionId: sid, expiresAtMs });
          const activeCount = await countActiveSlotDocs(portal, now);
          return {
            allowed: true,
            registered: true,
            slotKey,
            activeCount,
            maxConcurrent
          };
        }
      } catch (err) {
        // Duplicate key (11000) means this slot is currently held by a live session; try next slot
        if (err?.code === 11000) {
          continue;
        }
        throw err;
      }
    }

    return {
      allowed: false,
      registered: false,
      activeCount: maxConcurrent,
      maxConcurrent
    };
  } catch {
    // Emergency fallback strictly for transient DB outages
    for (const [slotKey, entry] of map.entries()) {
      if (entry.sessionId === sid) {
        map.set(slotKey, { sessionId: sid, expiresAtMs });
        return { allowed: true, registered: true, slotKey, activeCount: map.size, maxConcurrent };
      }
    }

    for (let i = 0; i < maxConcurrent; i += 1) {
      const slotKey = `slot:${i}`;
      if (!map.has(slotKey)) {
        map.set(slotKey, { sessionId: sid, expiresAtMs });
        return { allowed: true, registered: true, slotKey, activeCount: map.size, maxConcurrent };
      }
    }

    return {
      allowed: false,
      registered: false,
      activeCount: map.size,
      maxConcurrent
    };
  }
};

export const removePortalSession = async (portal, sessionId) => {
  const map = stateCache.session[portal];
  if (!map || !sessionId) return { removed: false };

  const sid = String(sessionId).trim();
  if (!sid) return { removed: false };

  let removedFromCache = false;
  for (const [slotKey, entry] of map.entries()) {
    if (slotKey === sid || entry?.sessionId === sid) {
      map.delete(slotKey);
      removedFromCache = true;
    }
  }

  try {
    const result = await PortalState.deleteOne({
      portal,
      kind: 'session',
      $or: [{ sessionId: sid }, { key: sid }]
    });
    return { removed: (result?.deletedCount || 0) > 0 || removedFromCache };
  } catch {
    return { removed: removedFromCache };
  }
};

const readCounterState = async ({ portal, kind, key, cacheMap, nowMs = Date.now() }) => {
  pruneExpiredCountersMap(cacheMap, nowMs);
  const now = new Date(nowMs);

  try {
    const doc = await PortalState.findOne(
      { portal, kind, key, expiresAt: { $gt: now } },
      { attempts: 1, lockUntil: 1, expiresAt: 1 }
    ).lean();

    if (doc) {
      const lockUntilMs = doc.lockUntil ? new Date(doc.lockUntil).getTime() : 0;
      const expiresAtMs = doc.expiresAt
        ? new Date(doc.expiresAt).getTime()
        : nowMs + LOGIN_LOCKOUT_MS;

      if (lockUntilMs > 0 && lockUntilMs <= nowMs) {
        cacheMap.delete(key);
        return { attempts: 0, lockUntilMs: 0, expiresAtMs: 0, locked: false };
      }

      const state = {
        attempts: Number(doc.attempts) || 0,
        lockUntilMs: lockUntilMs > nowMs ? lockUntilMs : 0,
        expiresAtMs,
        locked: lockUntilMs > nowMs
      };
      cacheMap.set(key, state);
      return state;
    }

    cacheMap.delete(key);
    return { attempts: 0, lockUntilMs: 0, expiresAtMs: 0, locked: false };
  } catch {
    const cached = cacheMap.get(key);
    if (cached && cached.expiresAtMs > nowMs) {
      const isLocked = (cached.lockUntilMs || 0) > nowMs;
      return {
        attempts: cached.attempts || 0,
        lockUntilMs: isLocked ? cached.lockUntilMs : 0,
        expiresAtMs: cached.expiresAtMs,
        locked: isLocked
      };
    }
    return { attempts: 0, lockUntilMs: 0, expiresAtMs: 0, locked: false };
  }
};

const incrementCounterState = async ({
  portal,
  kind,
  key,
  maxAttempts,
  cacheMap,
  nowMs = Date.now()
}) => {
  pruneExpiredCountersMap(cacheMap, nowMs);
  const now = new Date(nowMs);
  const windowExpiresAt = new Date(nowMs + LOGIN_LOCKOUT_MS);

  try {
    // Purge expired counting window or completed lockout before incrementing
    await PortalState.deleteMany({
      portal,
      kind,
      key,
      $or: [
        { expiresAt: { $lte: now } },
        { lockUntil: { $ne: null, $lte: now } }
      ]
    });

    // Preserve active lock expiry instead of extending it on repeat hits
    const activeLock = await PortalState.findOne(
      { portal, kind, key, lockUntil: { $gt: now } },
      { attempts: 1, lockUntil: 1 }
    ).lean();

    if (activeLock) {
      const lockUntilMs = new Date(activeLock.lockUntil).getTime();
      const lockedState = {
        attempts: Number(activeLock.attempts) || maxAttempts,
        lockUntilMs,
        expiresAtMs: lockUntilMs,
        locked: true
      };
      cacheMap.set(key, lockedState);
      return lockedState;
    }

    let doc = null;
    for (let retry = 0; retry < 2; retry += 1) {
      try {
        doc = await PortalState.findOneAndUpdate(
          { portal, kind, key },
          {
            $inc: { attempts: 1 },
            $setOnInsert: {
              lockUntil: null,
              expiresAt: windowExpiresAt
            }
          },
          { upsert: true, new: true }
        ).lean();
        break;
      } catch (err) {
        if (err?.code === 11000 && retry === 0) {
          continue;
        }
        throw err;
      }
    }

    const attempts = Number(doc?.attempts) || 1;
    const existingLockMs = doc?.lockUntil ? new Date(doc.lockUntil).getTime() : 0;
    if (existingLockMs > nowMs) {
      const lockedState = {
        attempts,
        lockUntilMs: existingLockMs,
        expiresAtMs: existingLockMs,
        locked: true
      };
      cacheMap.set(key, lockedState);
      return lockedState;
    }

    if (attempts >= maxAttempts) {
      const lockUntilDate = new Date(nowMs + LOGIN_LOCKOUT_MS);
      const lockedDoc = await PortalState.findOneAndUpdate(
        {
          portal,
          kind,
          key,
          $or: [{ lockUntil: null }, { lockUntil: { $lte: now } }]
        },
        { $set: { lockUntil: lockUntilDate, expiresAt: lockUntilDate } },
        { new: true }
      ).lean();

      let finalLockMs = lockUntilDate.getTime();
      if (lockedDoc?.lockUntil) {
        finalLockMs = new Date(lockedDoc.lockUntil).getTime();
      } else {
        const latest = await PortalState.findOne({ portal, kind, key }, { lockUntil: 1 }).lean();
        if (latest?.lockUntil) {
          finalLockMs = new Date(latest.lockUntil).getTime();
        }
      }

      const lockedState = {
        attempts,
        lockUntilMs: finalLockMs,
        expiresAtMs: finalLockMs,
        locked: true
      };
      cacheMap.set(key, lockedState);
      return lockedState;
    }

    const expiresAtMs = doc?.expiresAt
      ? new Date(doc.expiresAt).getTime()
      : windowExpiresAt.getTime();
    const state = {
      attempts,
      lockUntilMs: 0,
      expiresAtMs,
      locked: false
    };
    cacheMap.set(key, state);
    return state;
  } catch {
    // Emergency fallback strictly for transient DB outages
    const cached = cacheMap.get(key);
    const active =
      cached &&
      cached.expiresAtMs > nowMs &&
      !(cached.lockUntilMs > 0 && cached.lockUntilMs <= nowMs);

    if (active && cached.lockUntilMs > nowMs) {
      return { ...cached, locked: true };
    }

    const attempts = active ? (cached.attempts || 0) + 1 : 1;
    const locked = attempts >= maxAttempts;
    const lockUntilMs = locked ? nowMs + LOGIN_LOCKOUT_MS : 0;
    const expiresAtMs = locked
      ? lockUntilMs
      : active
        ? cached.expiresAtMs
        : nowMs + LOGIN_LOCKOUT_MS;

    const nextState = { attempts, lockUntilMs, expiresAtMs, locked };
    cacheMap.set(key, nextState);
    return nextState;
  }
};

export const getDeviceLockState = async (portal, deviceLockKey, nowMs = Date.now()) => {
  const cacheMap = stateCache.deviceLock[portal];
  if (!cacheMap || !deviceLockKey) {
    return { attempts: 0, lockUntilMs: 0, expiresAtMs: 0, locked: false };
  }
  return readCounterState({
    portal,
    kind: DEVICE_LOCK_KIND,
    key: String(deviceLockKey),
    cacheMap,
    nowMs
  });
};

export const getIpCapState = async (portal, ip, nowMs = Date.now()) => {
  const cacheMap = stateCache.ipCap[portal];
  if (!cacheMap || !ip || LOGIN_IP_CAP_MAX_FAILED_ATTEMPTS <= 0) {
    return { attempts: 0, lockUntilMs: 0, expiresAtMs: 0, locked: false };
  }
  return readCounterState({
    portal,
    kind: IP_CAP_KIND,
    key: String(ip),
    cacheMap,
    nowMs
  });
};

// Call ONLY on wrong password (401) — never on 409 capacity-full responses
export const recordFailedLoginAttempt = async (portal, req, nowMs = Date.now()) => {
  const deviceCache = stateCache.deviceLock[portal];
  const ipCache = stateCache.ipCap[portal];
  const deviceLockKey = getDeviceLockKey(req);

  const deviceState = await incrementCounterState({
    portal,
    kind: DEVICE_LOCK_KIND,
    key: deviceLockKey,
    maxAttempts: LOGIN_MAX_FAILED_ATTEMPTS,
    cacheMap: deviceCache,
    nowMs
  });

  if (LOGIN_IP_CAP_MAX_FAILED_ATTEMPTS > 0 && ipCache) {
    await incrementCounterState({
      portal,
      kind: IP_CAP_KIND,
      key: getClientIp(req),
      maxAttempts: LOGIN_IP_CAP_MAX_FAILED_ATTEMPTS,
      cacheMap: ipCache,
      nowMs
    });
  }

  return { deviceLockKey, ...deviceState };
};

// Call once password verification succeeds (clears only this device's lock counter)
export const clearDeviceLockState = async (portal, deviceLockKey) => {
  const cacheMap = stateCache.deviceLock[portal];
  if (cacheMap && deviceLockKey) {
    cacheMap.delete(String(deviceLockKey));
  }
  if (!deviceLockKey) return;
  try {
    await PortalState.deleteOne({
      portal,
      kind: DEVICE_LOCK_KIND,
      key: String(deviceLockKey)
    });
  } catch {
    // Ignore transient DB errors
  }
};

export const buildLockResponse = (lockUntilMs, nowMs = Date.now(), label = 'portal') => {
  const remainingMs = Math.max(1000, lockUntilMs - nowMs);
  const retryAfterSeconds = Math.ceil(remainingMs / 1000);
  const minsLeft = Math.max(1, Math.ceil(remainingMs / 60000));
  return {
    success: false,
    code: 'DEVICE_LOCKED',
    lockUntil: new Date(lockUntilMs).toISOString(),
    retryAfterSeconds,
    message: `This device is temporarily locked from ${label} login due to repeated failed password attempts. Try again in ${minsLeft} minute(s).`
  };
};

// Checks only whether THIS device is currently locked; never increments on 409 capacity-full
const createDeviceLockMiddleware = (portal) => async (req, res, next) => {
  const nowMs = Date.now();
  const key = getDeviceLockKey(req);
  const state = await getDeviceLockState(portal, key, nowMs);

  if (state.lockUntilMs > nowMs) {
    const payload = buildLockResponse(state.lockUntilMs, nowMs, portalLabels[portal] || portal);
    res.setHeader('Retry-After', String(payload.retryAfterSeconds));
    return res.status(423).json(payload);
  }

  return next();
};

// High-threshold safety guard against rotating fake x-device-id brute-force storms
const createIpCapMiddleware = (portal) => async (req, res, next) => {
  if (LOGIN_IP_CAP_MAX_FAILED_ATTEMPTS <= 0) return next();

  const nowMs = Date.now();
  const state = await getIpCapState(portal, getClientIp(req), nowMs);

  if (state.lockUntilMs > nowMs) {
    const remainingMs = Math.max(1000, state.lockUntilMs - nowMs);
    const retryAfterSeconds = Math.ceil(remainingMs / 1000);
    res.setHeader('Retry-After', String(retryAfterSeconds));
    return res.status(429).json({
      success: false,
      code: 'RATE_LIMITED',
      lockUntil: new Date(state.lockUntilMs).toISOString(),
      retryAfterSeconds,
      message: 'Too many failed login attempts detected from this network. Please wait before trying again.'
    });
  }

  return next();
};

// Kept exported for backwards compatibility; prefer checking slots via registerPortalSession after password verification
const createCapacityMiddleware = (portal, maxConcurrent) => async (req, res, next) => {
  const activeCount = await getActiveSessionCount(portal);
  if (activeCount >= maxConcurrent) {
    return res.status(409).json({
      success: false,
      code: 'MAX_SESSIONS_REACHED',
      message: 'Portal capacity is currently full. Try again after an active session ends.'
    });
  }
  return next();
};

export const adminCapacityLimiter = createCapacityMiddleware(
  'admin',
  ADMIN_MAX_CONCURRENT_SESSIONS
);

export const deskCapacityLimiter = createCapacityMiddleware(
  'desk',
  DESK_MAX_CONCURRENT_SESSIONS
);

export const adminIpCapLimiter = createIpCapMiddleware('admin');
export const deskIpCapLimiter = createIpCapMiddleware('desk');
export const adminLoginLimiter = createDeviceLockMiddleware('admin');
export const deskLoginLimiter = createDeviceLockMiddleware('desk');
export const loginLimiter = adminLoginLimiter;

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parsePositiveInt(process.env.GENERAL_RATE_LIMIT_MAX, 2000),
  skip: (req) => {
    const url = req.originalUrl || '';
    return (
      req.path === '/health' ||
      req.method === 'HEAD' ||
      url.includes('/admin/login') ||
      url.includes('/desk/login') ||
      url.includes('/admin/logout') ||
      url.includes('/desk/logout')
    );
  },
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