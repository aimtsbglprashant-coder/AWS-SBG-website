import { Router } from 'express';
import { certificateController } from '../controllers/certificateController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { lookupLimiter, downloadLimiter } from '../middleware/rateLimiter.js';
import { singlePdfUpload, bulkUploadMiddleware, replacePdfUpload } from '../middleware/uploadMiddleware.js';

const router = Router();

// Public participant retrieval
router.post('/lookup', lookupLimiter, certificateController.lookup);
router.get('/:id/preview', downloadLimiter, certificateController.preview);
router.get('/:id/download', downloadLimiter, certificateController.download);

// Admin Certifications / CertifyHub
router.get('/admin/list', requireAdmin, certificateController.adminListCertificates);
router.post('/admin/upload-single', requireAdmin, singlePdfUpload, certificateController.adminSingleUpload);
router.post('/admin/upload-bulk', requireAdmin, bulkUploadMiddleware, certificateController.adminBulkUpload);
router.put('/admin/:id/replace', requireAdmin, replacePdfUpload, certificateController.adminReplaceCertificate);
router.delete('/admin/:id', requireAdmin, certificateController.adminDeleteCertificate);
router.get('/admin/export', requireAdmin, certificateController.adminExportCSV);

export default router;
