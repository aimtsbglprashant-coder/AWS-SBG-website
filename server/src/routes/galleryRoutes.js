import { Router } from 'express';
import { galleryController } from '../controllers/galleryController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', galleryController.getGallery);
router.get('/:id/images', galleryController.getAlbumImages);

// Admin CRUD (supports both plural RESTful paths and legacy singular aliases)
router.get('/admin/albums', requireAdmin, galleryController.adminListAlbums);
router.post('/admin/albums', requireAdmin, galleryController.createAlbum);
router.post('/admin/album', requireAdmin, galleryController.createAlbum);
router.put('/admin/albums/:id', requireAdmin, galleryController.updateAlbum);
router.patch('/admin/albums/:id', requireAdmin, galleryController.updateAlbum);
router.put('/admin/album/:id', requireAdmin, galleryController.updateAlbum);
router.post('/admin/albums/:albumId/images/bulk', requireAdmin, galleryController.addImagesBulk);
router.post('/admin/albums/:albumId/images', requireAdmin, galleryController.addImage);
router.post('/admin/image', requireAdmin, galleryController.addImage);
router.delete('/admin/images/:id', requireAdmin, galleryController.deleteImage);
router.delete('/admin/image/:id', requireAdmin, galleryController.deleteImage);
router.delete('/admin/albums/:id', requireAdmin, galleryController.deleteAlbum);
router.delete('/admin/album/:id', requireAdmin, galleryController.deleteAlbum);

export default router;
