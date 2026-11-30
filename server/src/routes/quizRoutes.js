import { Router } from 'express';
import { quizController } from '../controllers/quizController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { quizPdfUpload } from '../middleware/uploadMiddleware.js';

const router = Router();

// ==========================================
// PUBLIC ROUTES
// ==========================================

// List published quizzes & community stats
router.get('/', quizController.getPublicQuizzes);

// Get specific public quiz details
router.get('/details/:idOrSlug', quizController.getPublicQuizDetails);

// Register student & begin attempt (one attempt per student per quiz)
router.post('/:quizId/start', quizController.registerAndStartAttempt);

// Resume / check active attempt state
router.get('/attempt/:attemptId', quizController.getAttempt);

// Save individual question answer in progress
router.post('/attempt/:attemptId/answer', quizController.saveAttemptAnswer);

// Submit quiz attempt & evaluate server-side
router.post('/attempt/:attemptId/submit', quizController.submitAttempt);

// Get attempt result scorecard
router.get('/attempt/:attemptId/result', quizController.getAttemptResult);

// Get live quiz leaderboard
router.get('/:quizId/leaderboard', quizController.getLeaderboard);

// ==========================================
// ADMIN CMS ROUTES
// ==========================================

// Overview list of all quizzes
router.get('/admin/all', requireAdmin, quizController.getAdminQuizzes);

// Create new quiz draft
router.post('/admin/create', requireAdmin, quizController.createQuiz);

// Get admin quiz by ID (including questions and answers)
router.get('/admin/:id', requireAdmin, quizController.getAdminQuizById);

// Update quiz metadata/settings
router.put('/admin/:id', requireAdmin, quizController.updateQuiz);

// Delete quiz and cascade cleanup
router.delete('/admin/:id', requireAdmin, quizController.deleteQuiz);

// Publish quiz (make live)
router.patch('/admin/:id/publish', requireAdmin, quizController.publishQuiz);

// Close quiz
router.patch('/admin/:id/close', requireAdmin, quizController.closeQuiz);

// Question Management
router.post('/admin/:id/questions', requireAdmin, quizController.addQuestion);
router.put('/admin/:id/questions/:questionId', requireAdmin, quizController.updateQuestion);
router.delete('/admin/:id/questions/:questionId', requireAdmin, quizController.deleteQuestion);

// PDF Upload & Extraction
router.post('/admin/:id/pdf-upload', requireAdmin, quizPdfUpload, quizController.uploadPdfAndExtract);
router.post('/admin/pdf-upload', requireAdmin, quizPdfUpload, quizController.uploadPdfAndExtract);

// Draft Questions Staging
router.get('/admin/:id/drafts', requireAdmin, quizController.getDraftQuestions);
router.get('/admin/drafts/all', requireAdmin, quizController.getDraftQuestions);
router.post('/admin/:id/approve-drafts', requireAdmin, quizController.approveDraftQuestions);

// Participant Management & CSV Export
router.get('/admin/:id/participants', requireAdmin, quizController.getQuizParticipants);
router.get('/admin/:id/export', requireAdmin, quizController.exportLeaderboardCsv);

export default router;
