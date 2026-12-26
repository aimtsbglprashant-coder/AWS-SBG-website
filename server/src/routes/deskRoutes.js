import { Router } from 'express';
import { deskController } from '../controllers/deskController.js';
import { requireDesk } from '../middleware/deskAuth.js';
import {
  deskCapacityLimiter,
  deskIpCapLimiter,
  deskLoginLimiter
} from '../middleware/rateLimiter.js';

const router = Router();

// Public desk sign-in (brute-force checks before capacity notice)
router.post(
  '/login',
  deskIpCapLimiter,
  deskLoginLimiter,
  deskCapacityLimiter,
  deskController.login
);

// Everything below requires a valid isolated desk session token
router.use(requireDesk);

router.post('/logout', deskController.logout);
router.get('/me', deskController.getMe);
router.get('/events', deskController.listEvents);

// Attendance scanning & PII-free overview
router.post('/attendance/scan', deskController.scanAttendance);
router.get('/attendance/overview', deskController.getAttendanceOverview);

// Refreshment verification, atomic issue confirmation, summary & history
router.post('/refreshment/verify', deskController.verifyRefreshment);
router.post('/refreshment/confirm', deskController.confirmRefreshment);
router.get('/refreshment/summary', deskController.getRefreshmentSummary);
router.get('/refreshment/history', deskController.getRefreshmentHistory);

export default router;
