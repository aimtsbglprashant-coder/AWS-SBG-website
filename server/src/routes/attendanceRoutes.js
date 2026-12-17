import { Router } from 'express';
import { attendanceController } from '../controllers/attendanceController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { attendanceLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Public QR scan verification
router.post('/verify', attendanceLimiter, attendanceController.verifyQR);

// Admin attendance management
router.post('/admin/scan', requireAdmin, attendanceController.adminScanPass);
router.get('/admin/overview', requireAdmin, attendanceController.adminGetOverview);
router.get('/admin/list', requireAdmin, attendanceController.adminListAttendance);
router.post('/admin/manual', requireAdmin, attendanceController.adminManualMark);
router.get('/admin/export', requireAdmin, attendanceController.adminExportCSV);
router.get('/admin/:eventId', requireAdmin, attendanceController.adminListAttendance);
router.post('/admin/:eventId/manual-mark', requireAdmin, attendanceController.adminManualMark);

export default router;
