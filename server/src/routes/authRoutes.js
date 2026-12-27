import { Router } from 'express';
import { authController } from '../controllers/authController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import {
  adminIpCapLimiter,
  adminLoginLimiter
} from '../middleware/rateLimiter.js';

const router = Router();

// Order: device-scoped 423 lock check -> high-threshold rotating-device IP guard -> password-first login + atomic slot cap (409)
router.post(
  '/login',
  adminLoginLimiter,
  adminIpCapLimiter,
  authController.login
);
router.post('/logout', requireAdmin, authController.logout);
router.get('/me', requireAdmin, authController.getMe);
router.post('/change-password', requireAdmin, authController.changePassword);

export default router;