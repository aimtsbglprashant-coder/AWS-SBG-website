import { Router } from 'express';
import { galleryController } from '../controllers/galleryController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', galleryController.getGallery);
router.get('/:id/images', galleryController.getAlbumImages);

// Admin CRUD
router.get('/admin/albums', requireAdmin, galleryController.adminListAlbums);
router.post('/admin/album', requireAdmin, galleryController.createAlbum);
router.post('/admin/image', requireAdmin, galleryController.addImage);
router.delete('/admin/image/:id', requireAdmin, galleryController.deleteImage);
router.delete('/admin/album/:id', requireAdmin, galleryController.deleteAlbum);

export default router;
