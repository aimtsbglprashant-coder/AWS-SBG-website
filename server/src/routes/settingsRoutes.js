import { Router } from 'express';
import { settingsController } from '../controllers/settingsController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', settingsController.getSettings);
router.put('/admin', requireAdmin, settingsController.updateSettings);

export default router;
