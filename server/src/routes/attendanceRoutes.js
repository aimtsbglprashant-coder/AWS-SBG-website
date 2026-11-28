import { Router } from 'express';
import { attendanceController } from '../controllers/attendanceController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { attendanceLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Public QR scan verification
router.post('/verify', attendanceLimiter, attendanceController.verifyQR);

// Admin attendance management
router.get('/admin/list', requireAdmin, attendanceController.adminListAttendance);
router.post('/admin/manual', requireAdmin, attendanceController.adminManualMark);
router.get('/admin/export', requireAdmin, attendanceController.adminExportCSV);

export default router;
