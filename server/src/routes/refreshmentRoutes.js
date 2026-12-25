import express from 'express';
import { refreshmentController } from '../controllers/refreshmentController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(requireAdmin);

router.post('/verify', refreshmentController.verify);
router.post('/confirm', refreshmentController.confirm);
router.get('/summary', refreshmentController.summary);
router.get('/history', refreshmentController.history);
router.post('/override', refreshmentController.override);

export default router;
