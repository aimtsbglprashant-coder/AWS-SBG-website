import { Router } from 'express';
import { authController } from '../controllers/authController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import {
  adminCapacityLimiter,
  adminIpCapLimiter,
  adminLoginLimiter
} from '../middleware/rateLimiter.js';

const router = Router();

router.post(
  '/login',
  adminCapacityLimiter,
  adminIpCapLimiter,
  adminLoginLimiter,
  authController.login
);
router.post('/logout', requireAdmin, authController.logout);
router.get('/me', requireAdmin, authController.getMe);
router.post('/change-password', requireAdmin, authController.changePassword);

export default router;