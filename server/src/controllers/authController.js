import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import {
  Admin,
  MAX_FAILED_ATTEMPTS,
  LOCKOUT_DURATION_MS,
  validateStrongPassword
} from '../models/Admin.js';
import { logActivity } from '../services/activityLogger.js';
import {
  getJwtSecret,
  JWT_ISSUER,
  JWT_AUDIENCE,
  JWT_ALGORITHM,
  ADMIN_JWT_EXPIRES_IN,
  ADMIN_COOKIE_MAX_AGE_MS
} from '../config/jwt.js';

// Constant-time mitigation hash when email does not match any admin record
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6Q4V0gJ0e4c8P0R6S2tF8jL3Y5X9e1a';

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
    sameSite: isProduction ? 'none' : 'lax',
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

      const admin = await Admin.findOne({ email: normalizedEmail });

      if (admin && admin.isLocked()) {
        const remainingMinutes = Math.max(
          1,
          Math.ceil((admin.lockUntil.getTime() - Date.now()) / 60000)
        );
        await logActivity({
          action: 'ADMIN_LOGIN_LOCKED',
          details: { adminEmail: admin.email, remainingMinutes },
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
          performedBy: admin._id
        });
        return res.status(423).json({
          success: false,
          code: 'ACCOUNT_LOCKED',
          message: `Too many failed attempts. Account temporarily locked for ${remainingMinutes} minute(s).`
        });
      }

      const isMatch = admin
        ? await admin.comparePassword(password)
        : await bcrypt.compare(password, DUMMY_BCRYPT_HASH).then(() => false);

      if (!admin || !isMatch) {
        if (admin) {
          const nextFailedCount = (admin.failedLoginAttempts || 0) + 1;
          admin.failedLoginAttempts = nextFailedCount;
          const shouldLock = nextFailedCount >= MAX_FAILED_ATTEMPTS;
          if (shouldLock) {
            admin.lockUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
          }
          await admin.save();

          await logActivity({
            action: shouldLock ? 'ADMIN_ACCOUNT_LOCKED' : 'ADMIN_LOGIN_FAILED',
            details: {
              adminEmail: admin.email,
              failedLoginAttempts: nextFailedCount
            },
            ipAddress: req.ip,
            userAgent: req.get('User-Agent'),
            performedBy: admin._id
          });

          if (shouldLock) {
            return res.status(423).json({
              success: false,
              code: 'ACCOUNT_LOCKED',
              message: 'Too many failed attempts. Account locked for 15 minutes.'
            });
          }
        }

        return res.status(401).json({
          success: false,
          message: 'Invalid credentials. Access denied.'
        });
      }

      admin.failedLoginAttempts = 0;
      admin.lockUntil = null;
      admin.lastLoginAt = new Date();
      admin.lastLoginIp = req.ip || '';
      await admin.save();

      const token = issueAdminSessionToken(admin);
      setAuthCookie(res, token);

      await logActivity({
        action: 'ADMIN_LOGIN',
        details: { adminEmail: admin.email, role: admin.role },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: admin._id
      });

      return res.status(200).json({
        success: true,
        message: 'Admin authentication successful',
        token,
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
      if (req.admin) {
        // Increment tokenVersion to immediately revoke the active JWT server-side
        await Admin.updateOne(
          { _id: req.admin._id },
          { $inc: { tokenVersion: 1 } }
        );

        await logActivity({
          action: 'ADMIN_LOGOUT',
          details: { adminEmail: req.admin.email },
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
          performedBy: req.admin._id
        });
      }

      const isProduction = process.env.NODE_ENV === 'production';

      res.clearCookie('aws_sbg_admin_token', {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax'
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

      await logActivity({
        action: 'ADMIN_PASSWORD_ROTATED',
        details: { adminEmail: admin.email },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: admin._id
      });

      return res.status(200).json({
        success: true,
        message: 'Password updated and previous sessions invalidated.',
        token: freshToken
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
