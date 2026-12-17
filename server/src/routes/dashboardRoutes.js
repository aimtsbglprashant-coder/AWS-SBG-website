import { Router } from 'express';
import { dashboardController } from '../controllers/dashboardController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/public-stats', dashboardController.getPublicStats);
router.get('/home', dashboardController.getHomeBootstrap);
router.get('/stats', requireAdmin, dashboardController.getStats);
router.get('/recent-activity', requireAdmin, dashboardController.getRecentActivity);

export default router;
