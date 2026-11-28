import { ActivityLog } from '../models/ActivityLog.js';

export const logActivity = async ({ action, details = {}, ipAddress = '', userAgent = '', performedBy = null }) => {
  try {
    const sanitized = { ...details };
    delete sanitized.password;
    delete sanitized.token;
    delete sanitized.continuationToken;
    delete sanitized.jwt;

    await ActivityLog.create({
      action,
      details: sanitized,
      ipAddress,
      userAgent,
      performedBy
    });
  } catch (err) {
    console.error(`[ActivityLog] Failed to log activity ${action}:`, err.message);
  }
};
