import jwt from 'jsonwebtoken';
import { Admin } from '../models/Admin.js';
import {
  getJwtSecret,
  JWT_ISSUER,
  JWT_AUDIENCE,
  JWT_ALGORITHM
} from '../config/jwt.js';

export const requireAdmin = async (req, res, next) => {
  try {
    let token = null;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.aws_sbg_admin_token) {
      token = req.cookies.aws_sbg_admin_token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. No administrator token provided.'
      });
    }

    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE
    });

    if (decoded.type !== 'admin_session') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token scope. Please sign in again.'
      });
    }

    const admin = await Admin.findById(decoded.id).select('-password');

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session. Admin account not found.'
      });
    }

    if (admin.isLocked()) {
      return res.status(423).json({
        success: false,
        message: 'Account temporarily locked. Please sign in after cooldown.'
      });
    }

    if ((decoded.tokenVersion ?? 0) !== (admin.tokenVersion ?? 0)) {
      return res.status(401).json({
        success: false,
        message: 'Session has been revoked or expired. Please sign in again.'
      });
    }

    req.admin = admin;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication session. Please sign in again.'
    });
  }
};
