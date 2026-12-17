import { Router } from 'express';
import { uploadController } from '../controllers/uploadController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// Admin-only Cloudinary signed upload authorization
router.post('/cloudinary/signature', requireAdmin, uploadController.getCloudinarySignature);

export default router;
