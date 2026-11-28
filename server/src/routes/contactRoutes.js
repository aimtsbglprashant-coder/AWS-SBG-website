import { Router } from 'express';
import { contactController } from '../controllers/contactController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', contactController.submitMessage);

// Admin
router.get('/admin/list', requireAdmin, contactController.adminListMessages);
router.patch('/admin/:id/read', requireAdmin, contactController.adminToggleRead);
router.patch('/admin/:id/archive', requireAdmin, contactController.adminArchive);
router.delete('/admin/:id', requireAdmin, contactController.adminDelete);
router.get('/admin/export', requireAdmin, contactController.adminExportCSV);

export default router;
