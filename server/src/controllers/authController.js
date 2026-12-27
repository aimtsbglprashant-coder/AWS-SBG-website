import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Admin, validateStrongPassword } from '../models/Admin.js';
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
  getClientIp,
  getDeviceLockKey,
  getDeviceLockState,
  recordFailedLoginAttempt,
  clearDeviceLockState,
  buildLockResponse,
  registerPortalSession,
  removePortalSession
} from '../middleware/rateLimiter.js';

const ADMIN_AUTH_COOKIE = 'aws_sbg_admin_token';
const ADMIN_SESSION_COOKIE = 'aws_sbg_admin_sid';

// Constant-time mitigation hash when email does not match any admin record
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6Q4V0gJ0e4c8P0R6S2tF8jL3Y5X9e1a';

const isSessionSlotFull = (registrationResult) => {
  if (registrationResult === false) return true;
  if (registrationResult && typeof registrationResult === 'object') {
    if (registrationResult.allowed === false || registrationResult.registered === false) {
      return true;
    }
  }
  return false;
};

const getBaseCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/'
});

const setAuthCookie = (res, token) => {
  res.cookie(ADMIN_AUTH_COOKIE, token, {
    ...getBaseCookieOptions(),
    maxAge: ADMIN_COOKIE_MAX_AGE_MS
  });
};

const setSessionCookie = (res, sessionId) => {
  res.cookie(ADMIN_SESSION_COOKIE, sessionId, {
    ...getBaseCookieOptions(),
    maxAge: ADMIN_COOKIE_MAX_AGE_MS
  });
};

const clearAdminCookies = (res) => {
  const opts = getBaseCookieOptions();
  res.clearCookie(ADMIN_AUTH_COOKIE, opts);
  res.clearCookie(ADMIN_SESSION_COOKIE, opts);
};

const extractSessionIdFromJwt = (req) => {
  const authHeader = req.headers?.authorization || '';
  const bearerToken =
    typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
  const rawToken = bearerToken || req.cookies?.[ADMIN_AUTH_COOKIE] || '';
  if (!rawToken || typeof rawToken !== 'string') return null;

  try {
    const decoded = jwt.verify(rawToken, getJwtSecret(), {
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE
    });
    if (typeof decoded?.sid === 'string' && decoded.sid.trim()) {
      return decoded.sid.trim();
    }
  } catch {
    // Ignore invalid/expired token during fallback extraction
  }
  return null;
};

const extractSessionId = (req) => {
  const fromCookie = req.cookies?.[ADMIN_SESSION_COOKIE];
  if (typeof fromCookie === 'string' && fromCookie.trim()) return fromCookie.trim();
  const fromHeader = req.headers?.['x-admin-session-id'];
  if (typeof fromHeader === 'string' && fromHeader.trim()) return fromHeader.trim();
  const fromBody = req.body?.sessionId;
  if (typeof fromBody === 'string' && fromBody.trim()) return fromBody.trim();
  return extractSessionIdFromJwt(req);
};

const issueAdminSessionToken = (admin, sessionId = null) =>
  jwt.sign(
    {
      id: String(admin._id),
      email: admin.email,
      role: admin.role,
      tokenVersion: admin.tokenVersion || 0,
      ...(sessionId ? { sid: sessionId } : {}),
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

const safeLogActivity = async (payload) => {
  try {
    await logActivity(payload);
  } catch (err) {
    console.warn(`[AdminActivity] Failed to log ${payload?.action}:`, err?.message || err);
  }
};

export const authController = {
  async login(req, res) {
    let claimedSessionId = null;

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
      const deviceLockKey = getDeviceLockKey(req);
      const deviceLock = await getDeviceLockState('admin', deviceLockKey, nowMs);

      if (deviceLock.lockUntilMs > nowMs) {
        const lockPayload = buildLockResponse(deviceLock.lockUntilMs, nowMs, 'admin');
        res.setHeader('Retry-After', String(lockPayload.retryAfterSeconds));
        return res.status(423).json(lockPayload);
      }

      const admin = await Admin.findOne({ email: normalizedEmail });

      const isMatch = admin
        ? await admin.comparePassword(password)
        : await bcrypt.compare(password, DUMMY_BCRYPT_HASH).then(() => false);

      if (!admin || !isMatch) {
        const updatedLock = await recordFailedLoginAttempt('admin', req, nowMs);

        if (admin) {
          await safeLogActivity({
            action: 'ADMIN_LOGIN_FAILED',
            details: {
              adminEmail: admin.email,
              deviceLockKey: updatedLock.deviceLockKey,
              failedAttempts: updatedLock.attempts,
              locked: updatedLock.lockUntilMs > nowMs
            },
            ipAddress: getClientIp(req),
            userAgent: req.get('User-Agent'),
            performedBy: admin._id
          });
        }

        if (updatedLock.lockUntilMs > nowMs) {
          const lockPayload = buildLockResponse(updatedLock.lockUntilMs, nowMs, 'admin');
          res.setHeader('Retry-After', String(lockPayload.retryAfterSeconds));
          return res.status(423).json(lockPayload);
        }

        return res.status(401).json({
          success: false,
          message: 'Invalid credentials. Access denied.'
        });
      }

      // Valid password clears this device's wrong-password counter even if slots are currently full
      await clearDeviceLockState('admin', deviceLockKey);

      // Atomic fixed-slot allocation; never triggers a lockout or reveals exact live count
      const sessionId = crypto.randomUUID();
      const sessionRegistration = await registerPortalSession('admin', sessionId, ADMIN_COOKIE_MAX_AGE_MS);
      if (isSessionSlotFull(sessionRegistration)) {
        return res.status(409).json({
          success: false,
          code: 'MAX_SESSIONS_REACHED',
          message: 'Portal capacity is currently full. Try again after an active session ends.'
        });
      }

      claimedSessionId = sessionId;

      admin.failedLoginAttempts = 0;
      admin.lockUntil = null;
      admin.lastLoginAt = new Date();
      admin.lastLoginIp = getClientIp(req);
      await admin.save();

      const token = issueAdminSessionToken(admin, sessionId);
      setAuthCookie(res, token);
      setSessionCookie(res, sessionId);

      await safeLogActivity({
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
      if (claimedSessionId) {
        await removePortalSession('admin', claimedSessionId);
      }
      console.error('[Auth Login] Error:', error);
      return res.status(500).json({ success: false, message: 'Authentication error occurred.' });
    }
  },

  async logout(req, res) {
    try {
      // Release only this device's exact session slot immediately (do not bump tokenVersion so shared-email admins stay logged in)
      const sessionId = extractSessionId(req);
      if (sessionId) {
        await removePortalSession('admin', sessionId);
      }

      if (req.admin) {
        await safeLogActivity({
          action: 'ADMIN_LOGOUT',
          details: { adminEmail: req.admin.email },
          ipAddress: getClientIp(req),
          userAgent: req.get('User-Agent'),
          performedBy: req.admin._id
        });
      }

      clearAdminCookies(res);
      return res.status(200).json({ success: true, message: 'Logged out successfully' });
    } catch {
      clearAdminCookies(res);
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

      const previousSessionId = extractSessionId(req);
      if (previousSessionId) {
        await removePortalSession('admin', previousSessionId);
      }

      const freshSessionId = crypto.randomUUID();
      await registerPortalSession('admin', freshSessionId, ADMIN_COOKIE_MAX_AGE_MS);

      const freshToken = issueAdminSessionToken(admin, freshSessionId);
      setAuthCookie(res, freshToken);
      setSessionCookie(res, freshSessionId);

      await safeLogActivity({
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