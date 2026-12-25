import jwt from 'jsonwebtoken';
import { DeskAccount } from '../models/DeskAccount.js';
import { getJwtSecret, JWT_ISSUER, JWT_ALGORITHM } from '../config/jwt.js';

export const DESK_AUDIENCE = 'aws-sbg-desk';
export const DESK_TOKEN_TYPE = 'desk_session';
export const DESK_COOKIE_NAME = 'aws_sbg_desk_token';
export const DESK_JWT_EXPIRES_IN = process.env.DESK_JWT_EXPIRES_IN || '12h';
export const DESK_COOKIE_MAX_AGE_MS = 12 * 60 * 60 * 1000;

export const issueDeskSessionToken = (desk) =>
  jwt.sign(
    {
      id: String(desk._id),
      email: desk.email,
      role: desk.role,
      tokenVersion: desk.tokenVersion || 0,
      type: DESK_TOKEN_TYPE
    },
    getJwtSecret(),
    {
      expiresIn: DESK_JWT_EXPIRES_IN,
      algorithm: JWT_ALGORITHM,
      issuer: JWT_ISSUER,
      audience: DESK_AUDIENCE
    }
  );

export const setDeskAuthCookie = (res, token) => {
  const isProduction = process.env.NODE_ENV === 'production';
  res.cookie(DESK_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: DESK_COOKIE_MAX_AGE_MS
  });
};

export const clearDeskAuthCookie = (res) => {
  const isProduction = process.env.NODE_ENV === 'production';
  res.clearCookie(DESK_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax'
  });
};

const extractToken = (req) => {
  const authHeader = req.get('Authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  return req.cookies?.[DESK_COOKIE_NAME] || '';
};

export const requireDesk = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Desk authentication required.'
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret(), {
        algorithms: [JWT_ALGORITHM],
        issuer: JWT_ISSUER,
        audience: DESK_AUDIENCE
      });
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired desk session. Please sign in again.'
      });
    }

    if (
      !decoded ||
      decoded.type !== DESK_TOKEN_TYPE ||
      decoded.role !== 'desk_operator' ||
      !decoded.id
    ) {
      return res.status(401).json({
        success: false,
        message: 'Invalid desk session credentials.'
      });
    }

    const desk = await DeskAccount.findById(decoded.id).select('-password');
    if (!desk) {
      return res.status(401).json({
        success: false,
        message: 'Desk account not found.'
      });
    }

    if (!desk.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This desk account has been deactivated.'
      });
    }

    if ((desk.tokenVersion || 0) !== (decoded.tokenVersion ?? 0)) {
      return res.status(401).json({
        success: false,
        message: 'Desk session has been revoked. Please sign in again.'
      });
    }

    req.desk = desk;
    next();
  } catch (error) {
    console.error('[DeskAuth] Verification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to validate desk session.'
    });
  }
};
