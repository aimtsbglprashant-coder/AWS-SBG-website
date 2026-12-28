import { Router } from 'express';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { ragChatController, ragSyncController } from '../controllers/ragController.js';

const router = Router();
router.post('/chat', ragChatController);
router.post('/sync', requireAdmin, ragSyncController);
export default router;
