import { Router } from 'express';
import { eventController } from '../controllers/eventController.js';
import { registrationController } from '../controllers/registrationController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { registrationLimiter, lookupLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Public event routes
router.get('/', eventController.getEvents);
router.get('/:slug', eventController.getEventBySlug);

// Public 2-step registration workflow & participant QR pass
router.post('/:id/register', registrationLimiter, registrationController.initiate);
router.post('/:id/register/confirm', registrationLimiter, registrationController.confirm);
router.post('/registration/confirm', registrationLimiter, registrationController.confirm);
router.get('/registration/status', registrationController.getStatus);
router.post('/:id/registration/status', lookupLimiter, registrationController.syncParticipantStatus);
router.post('/:id/registration/pass', lookupLimiter, registrationController.getPass);

// Admin event routes
router.get('/admin/all', requireAdmin, eventController.adminListEvents);
router.post('/admin', requireAdmin, eventController.createEvent);
router.post('/admin/create', requireAdmin, eventController.createEvent);
router.put('/admin/:id', requireAdmin, eventController.updateEvent);
router.patch('/admin/:id/registration-status', requireAdmin, eventController.toggleRegistrationStatus);
router.delete('/admin/:id', requireAdmin, eventController.deleteEvent);
router.post('/admin/:id/qr', requireAdmin, eventController.regenerateQR);

// Admin registration routes
router.get('/admin/registrations', requireAdmin, registrationController.adminListRegistrations);
router.get('/admin/registrations/export', requireAdmin, registrationController.adminExportCSV);
router.post('/admin/registrations/:id/approve', requireAdmin, registrationController.adminApprove);
router.post('/admin/registrations/:id/reject', requireAdmin, registrationController.adminReject);
router.patch('/admin/registrations/:id/status', requireAdmin, registrationController.adminUpdateStatus);

export default router;