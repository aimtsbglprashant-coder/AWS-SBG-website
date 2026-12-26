import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Admin, validateStrongPassword } from '../models/Admin.js';
import { PortalState } from '../models/PortalState.js';
import { logActivity } from '../services/activityLogger.js';
import {
  getJwtSecret,
  JWT_ISSUER,
  JWT_AUDIENCE,
  JWT_ALGORITHM,
  ADMIN_JWT_EXPIRES_IN,
  ADMIN_COOKIE_MAX_AGE_MS
} from '../config/jwt.js';
import {
  registerPortalSession,
  removePortalSession
} from '../middleware/rateLimiter.js';

const MAX_FAILED_ATTEMPTS = 5;
const ACCOUNT_LOCKOUT_MS = 25 * 60 * 1000; // 25 minutes (wrong password device lockout only)
const MAX_ADMIN_SESSIONS = 4;
const ADMIN_SESSION_COOKIE = 'aws_sbg_admin_sid';
const DEVICE_LOCK_KIND = 'admin_device_lock';

// Constant-time mitigation hash when email does not match any admin record
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6Q4V0gJ0e4c8P0R6S2tF8jL3Y5X9e1a';

// Write-through fallback cache when MongoDB is temporarily unreachable
const deviceLockCache = new Map(); // key -> { attempts, lockUntilMs, expiresAtMs }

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

const getDeviceLockKey = (req, normalizedEmail) => {
  const ip = getClientIp(req);
  const rawDeviceId = req.headers?.['x-device-id'] || req.body?.deviceId || '';
  const deviceId = typeof rawDeviceId === 'string' ? rawDeviceId.trim().slice(0, 80) : '';
  return `${normalizedEmail}:${ip}:${deviceId || 'no-device-id'}`;
};

const pruneDeviceLockCache = (nowMs = Date.now()) => {
  for (const [key, entry] of deviceLockCache.entries()) {
    if ((entry?.expiresAtMs || 0) <= nowMs) {
      deviceLockCache.delete(key);
    }
  }
};

const getDeviceLockState = async (key, nowMs = Date.now()) => {
  pruneDeviceLockCache(nowMs);
  const cached = deviceLockCache.get(key);

  try {
    const doc = await PortalState.findOne(
      { portal: 'admin', kind: DEVICE_LOCK_KIND, key, expiresAt: { $gt: new Date(nowMs) } },
      { attempts: 1, lockUntil: 1, expiresAt: 1 }
    ).lean();

    if (doc) {
      const lockUntilMs = doc.lockUntil ? new Date(doc.lockUntil).getTime() : 0;
      const expiresAtMs = doc.expiresAt ? new Date(doc.expiresAt).getTime() : nowMs + ACCOUNT_LOCKOUT_MS;
      const state = {
        attempts: Number(doc.attempts) || 0,
        lockUntilMs: lockUntilMs > nowMs ? lockUntilMs : 0,
        expiresAtMs
      };
      deviceLockCache.set(key, state);
      return state;
    }
  } catch {
    // Fallback to local cache if MongoDB blips
  }

  if (cached && cached.expiresAtMs > nowMs) {
    return {
      attempts: cached.attempts || 0,
      lockUntilMs: (cached.lockUntilMs || 0) > nowMs ? cached.lockUntilMs : 0,
      expiresAtMs: cached.expiresAtMs
    };
  }

  return { attempts: 0, lockUntilMs: 0, expiresAtMs: 0 };
};

const recordDeviceFailedAttempt = async (key, nowMs = Date.now()) => {
  const current = await getDeviceLockState(key, nowMs);
  const attempts = current.attempts + 1;
  const shouldLock = attempts >= MAX_FAILED_ATTEMPTS;
  const lockUntilMs = shouldLock ? nowMs + ACCOUNT_LOCKOUT_MS : 0;
  const expiresAtMs = shouldLock ? lockUntilMs : nowMs + ACCOUNT_LOCKOUT_MS;

  const nextState = { attempts, lockUntilMs, expiresAtMs };
  deviceLockCache.set(key, nextState);

  try {
    await PortalState.updateOne(
      { portal: 'admin', kind: DEVICE_LOCK_KIND, key },
      {
        $set: {
          attempts,
          lockUntil: shouldLock ? new Date(lockUntilMs) : null,
          expiresAt: new Date(expiresAtMs)
        }
      },
      { upsert: true }
    );
  } catch {
    // Fallback cache remains active
  }

  return nextState;
};

const clearDeviceLockState = async (key) => {
  deviceLockCache.delete(key);
  try {
    await PortalState.deleteOne({ portal: 'admin', kind: DEVICE_LOCK_KIND, key });
  } catch {
    // Ignore transient DB errors
  }
};

const buildLockResponse = (lockUntilMs, nowMs) => {
  const remainingMs = Math.max(1000, lockUntilMs - nowMs);
  const retryAfterSeconds = Math.ceil(remainingMs / 1000);
  const minsLeft = Math.max(1, Math.ceil(remainingMs / 60000));
  return {
    success: false,
    code: 'DEVICE_LOCKED',
    lockUntil: new Date(lockUntilMs).toISOString(),
    retryAfterSeconds,
    message: `This device is temporarily locked due to 5 failed password attempts. Try again in ${minsLeft} minute(s).`
  };
};

const isSessionSlotFull = (registrationResult) => {
  if (registrationResult === false) return true;
  if (registrationResult && typeof registrationResult === 'object') {
    if (registrationResult.allowed === false || registrationResult.registered === false) {
      return true;
    }
  }
  return false;
};

const extractSessionId = (req) => {
  const fromCookie = req.cookies?.[ADMIN_SESSION_COOKIE];
  if (typeof fromCookie === 'string' && fromCookie.trim()) return fromCookie.trim();
  const fromHeader = req.headers?.['x-admin-session-id'];
  if (typeof fromHeader === 'string' && fromHeader.trim()) return fromHeader.trim();
  const fromBody = req.body?.sessionId;
  if (typeof fromBody === 'string' && fromBody.trim()) return fromBody.trim();
  return null;
};

const issueAdminSessionToken = (admin) =>
  jwt.sign(
    {
      id: String(admin._id),
      email: admin.email,
      role: admin.role,
      tokenVersion: admin.tokenVersion || 0,
      type: 'admin_session'
    },
    getJwtSecret(),
    {
      expiresIn: ADMIN_JWT_EXPIRES_IN,
      algorithm: JWT_ALGORITHM,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE
    }
  );

const setAuthCookie = (res, token) => {
  const isProduction = process.env.NODE_ENV === 'production';
  res.cookie('aws_sbg_admin_token', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: ADMIN_COOKIE_MAX_AGE_MS
  });
};

const setSessionCookie = (res, sessionId) => {
  const isProduction = process.env.NODE_ENV === 'production';
  res.cookie(ADMIN_SESSION_COOKIE, sessionId, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: ADMIN_COOKIE_MAX_AGE_MS
  });
};

export const authController = {
  async login(req, res) {
    try {
      const { email, password } = req.body || {};

      if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
        return res.status(400).json({
          success: false,
          message: 'Valid administrator ID (email) and password are required.'
        });
      }

      const normalizedEmail = email.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid administrator email ID.'
        });
      }

      const nowMs = Date.now();
      const deviceLockKey = getDeviceLockKey(req, normalizedEmail);
      const deviceLock = await getDeviceLockState(deviceLockKey, nowMs);

      if (deviceLock.lockUntilMs > nowMs) {
        return res.status(423).json(buildLockResponse(deviceLock.lockUntilMs, nowMs));
      }

      const admin = await Admin.findOne({ email: normalizedEmail });

      const isMatch = admin
        ? await admin.comparePassword(password)
        : await bcrypt.compare(password, DUMMY_BCRYPT_HASH).then(() => false);

      if (!admin || !isMatch) {
        const updatedLock = await recordDeviceFailedAttempt(deviceLockKey, nowMs);

        if (admin) {
          await logActivity({
            action: 'ADMIN_LOGIN_FAILED',
            details: {
              adminEmail: admin.email,
              deviceLockKey,
              failedAttempts: updatedLock.attempts,
              locked: updatedLock.lockUntilMs > nowMs
            },
            ipAddress: getClientIp(req),
            userAgent: req.get('User-Agent'),
            performedBy: admin._id
          });
        }

        if (updatedLock.lockUntilMs > nowMs) {
          return res.status(423).json(buildLockResponse(updatedLock.lockUntilMs, nowMs));
        }

        return res.status(401).json({
          success: false,
          message: 'Invalid credentials. Access denied.'
        });
      }

      await clearDeviceLockState(deviceLockKey);

      // Unique session slot per login; no cooldown/timer on capacity full
      const sessionId = crypto.randomUUID();
      const sessionRegistration = await registerPortalSession('admin', sessionId, ADMIN_COOKIE_MAX_AGE_MS);
      if (isSessionSlotFull(sessionRegistration)) {
        return res.status(409).json({
          success: false,
          code: 'MAX_SESSIONS_REACHED',
          maxSessions: MAX_ADMIN_SESSIONS,
          message: `Maximum ${MAX_ADMIN_SESSIONS} active admin sessions reached. A slot opens immediately when someone logs out.`
        });
      }

      admin.failedLoginAttempts = 0;
      admin.lockUntil = null;
      admin.lastLoginAt = new Date();
      admin.lastLoginIp = getClientIp(req);
      await admin.save();

      const token = issueAdminSessionToken(admin);
      setAuthCookie(res, token);
      setSessionCookie(res, sessionId);

      await logActivity({
        action: 'ADMIN_LOGIN',
        details: { adminEmail: admin.email, role: admin.role, deviceLockKey },
        ipAddress: getClientIp(req),
        userAgent: req.get('User-Agent'),
        performedBy: admin._id
      });

      return res.status(200).json({
        success: true,
        message: 'Admin authentication successful',
        token,
        sessionId,
        expiresIn: ADMIN_JWT_EXPIRES_IN,
        admin: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          lastLoginAt: admin.lastLoginAt
        }
      });
    } catch (error) {
      console.error('[Auth Login] Error:', error);
      return res.status(500).json({ success: false, message: 'Authentication error occurred.' });
    }
  },

  async logout(req, res) {
    try {
      const isProduction = process.env.NODE_ENV === 'production';

      // Release this session slot immediately (supports cookie, header, or sendBeacon body)
      const sessionId = extractSessionId(req);
      if (sessionId) {
        await removePortalSession('admin', sessionId);
      }

      if (req.admin) {
        await Admin.updateOne(
          { _id: req.admin._id },
          { $inc: { tokenVersion: 1 } }
        );

        await logActivity({
          action: 'ADMIN_LOGOUT',
          details: { adminEmail: req.admin.email },
          ipAddress: getClientIp(req),
          userAgent: req.get('User-Agent'),
          performedBy: req.admin._id
        });
      }

      res.clearCookie('aws_sbg_admin_token', {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax'
      });

      res.clearCookie(ADMIN_SESSION_COOKIE, {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax'
      });

      return res.status(200).json({ success: true, message: 'Logged out successfully' });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Logout failed' });
    }
  },

  async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body || {};
      if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Current password and new password are required.'
        });
      }

      const admin = await Admin.findById(req.admin._id);
      if (!admin) {
        return res.status(404).json({ success: false, message: 'Admin account not found.' });
      }

      const isCurrentValid = await admin.comparePassword(currentPassword);
      if (!isCurrentValid) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect.'
        });
      }

      if (currentPassword === newPassword) {
        return res.status(400).json({
          success: false,
          message: 'New password must differ from current password.'
        });
      }

      const strength = validateStrongPassword(newPassword);
      if (!strength.valid) {
        return res.status(400).json({
          success: false,
          message: strength.message
        });
      }

      admin.password = newPassword;
      admin.passwordChangedAt = new Date();
      admin.tokenVersion = (admin.tokenVersion || 0) + 1;
      admin.failedLoginAttempts = 0;
      admin.lockUntil = null;
      await admin.save();

      const freshToken = issueAdminSessionToken(admin);
      setAuthCookie(res, freshToken);

      const previousSessionId = extractSessionId(req);
      if (previousSessionId) {
        await removePortalSession('admin', previousSessionId);
      }
      const freshSessionId = crypto.randomUUID();
      await registerPortalSession('admin', freshSessionId, ADMIN_COOKIE_MAX_AGE_MS);
      setSessionCookie(res, freshSessionId);

      await logActivity({
        action: 'ADMIN_PASSWORD_ROTATED',
        details: { adminEmail: admin.email },
        ipAddress: getClientIp(req),
        userAgent: req.get('User-Agent'),
        performedBy: admin._id
      });

      return res.status(200).json({
        success: true,
        message: 'Password updated and previous sessions invalidated.',
        token: freshToken,
        sessionId: freshSessionId
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Failed to update password.'
      });
    }
  },

  async getMe(req, res) {
    return res.status(200).json({
      success: true,
      admin: {
        id: req.admin._id,
        name: req.admin.name,
        email: req.admin.email,
        role: req.admin.role,
        lastLoginAt: req.admin.lastLoginAt,
        createdAt: req.admin.createdAt
      }
    });
  }
};
