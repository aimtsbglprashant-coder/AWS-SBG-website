import { Router } from 'express';
import { achievementController } from '../controllers/achievementController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', achievementController.getAchievements);

// Admin CRUD
router.get('/admin/list', requireAdmin, achievementController.adminListAchievements);
router.post('/admin', requireAdmin, achievementController.createAchievement);
router.put('/admin/:id', requireAdmin, achievementController.updateAchievement);
router.delete('/admin/:id', requireAdmin, achievementController.deleteAchievement);

export default router;
