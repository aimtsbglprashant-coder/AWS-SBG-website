import crypto from 'crypto';

// Process-ephemeral CSPRNG fallback for non-production environments if JWT_SECRET is omitted
const ephemeralDevSecret = crypto.randomBytes(48).toString('hex');

export const JWT_ISSUER = 'aws-sbg-aimt-api';
export const JWT_AUDIENCE = 'aws-sbg-admin';
export const JWT_ALGORITHM = 'HS256';
export const ADMIN_JWT_EXPIRES_IN = process.env.ADMIN_JWT_EXPIRES_IN || '8h';
export const ADMIN_COOKIE_MAX_AGE_MS = 8 * 60 * 60 * 1000;

export const getJwtSecret = () => {
  const configured = (process.env.JWT_SECRET || '').trim();
  if (configured) {
    if (process.env.NODE_ENV === 'production' && configured.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters in production.');
    }
    return configured;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production.');
  }

  return ephemeralDevSecret;
};
