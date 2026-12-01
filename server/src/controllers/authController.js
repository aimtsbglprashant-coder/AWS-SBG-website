import jwt from 'jsonwebtoken';
import { Admin } from '../models/Admin.js';
import { logActivity } from '../services/activityLogger.js';

export const authController = {
  async login(req, res) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email and password are required'
        });
      }

      const rawInput = email.toLowerCase().trim();
      const admin = await Admin.findOne({
        $or: [
          { email: rawInput },
          { email: `${rawInput}@awssbg-aimt.org` }
        ]
      });
      if (!admin) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials. Access denied.'
        });
      }

      const isMatch = await admin.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials. Access denied.'
        });
      }

      const token = jwt.sign(
        { id: admin._id, email: admin.email, role: admin.role },
        process.env.JWT_SECRET || 'aws_sbg_aimt_super_secret_jwt_key_2026_modern_secure',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );

      const isProduction = process.env.NODE_ENV === 'production';

      res.cookie('aws_sbg_admin_token', token, {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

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
        admin: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role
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

  async getMe(req, res) {
    return res.status(200).json({
      success: true,
      admin: {
        id: req.admin._id,
        name: req.admin.name,
        email: req.admin.email,
        role: req.admin.role,
        createdAt: req.admin.createdAt
      }
    });
  }
};
