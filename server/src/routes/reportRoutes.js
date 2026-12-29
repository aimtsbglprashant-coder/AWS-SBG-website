import { Router } from 'express';
import multer from 'multer';
import { reportController } from '../controllers/reportController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { MAX_REPORT_FILE_BYTES } from '../services/eventReportService.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_REPORT_FILE_BYTES }
});

const handleAttachmentUpload = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'File exceeds maximum allowed size of 15 MB.'
        });
      }
      return res.status(400).json({ success: false, message: err.message });
    }
    return next();
  });
};

// All Event Report endpoints require authenticated admin / permitted lead session
router.use(requireAdmin);

router.get('/dashboard', reportController.getDashboard);
router.get('/team-defaults', reportController.getDefaultTeam);
router.get('/branding', reportController.getBranding);
router.put('/branding', reportController.updateBranding);
router.post('/branding/logo', handleAttachmentUpload, reportController.uploadBrandingLogo);
router.get('/branding/logo/:fileId', reportController.streamBrandingLogo);
router.delete('/branding/logo', reportController.removeBrandingLogo);
router.post('/extract-proposal-pdf', handleAttachmentUpload, reportController.extractProposalDetails);
router.get('/prefill/:eventId', reportController.getEventPrefill);

router.get('/', reportController.listReports);
router.post('/', reportController.createReport);
router.get('/:id', reportController.getReport);
router.put('/:id', reportController.updateReport);
router.patch('/:id/autosave', reportController.autosaveReport);
router.post('/:id/approve', reportController.approveReport);
router.post('/:id/duplicate', reportController.duplicateReport);
router.delete('/:id', reportController.deleteReport);

router.post('/:id/ai-draft', reportController.generateAiSection);
router.post('/:id/proposal/generate', reportController.generateProposal);
router.post('/:id/proposal/approve', reportController.approveProposal);

router.post('/:id/attachments', handleAttachmentUpload, reportController.uploadAttachment);
router.get('/:id/attachments/:fileId/preview-image', reportController.streamAttachmentPreviewImage);
router.get('/:id/attachments/:fileId', reportController.streamAttachment);

router.post('/:id/pdf', reportController.generatePdf);
router.get('/:id/pdf', reportController.downloadPdf);
router.get('/:id/pdf/:version', reportController.downloadPdf);

export default router;
