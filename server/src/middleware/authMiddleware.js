import jwt from 'jsonwebtoken';
import { Admin } from '../models/Admin.js';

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

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'aws_sbg_aimt_super_secret_jwt_key_2026_modern_secure');
    const admin = await Admin.findById(decoded.id).select('-password');

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session. Admin account not found.'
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
