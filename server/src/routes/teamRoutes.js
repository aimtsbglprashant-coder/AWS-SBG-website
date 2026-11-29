import { Router } from 'express';
import { teamController } from '../controllers/teamController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// Public routes
router.get('/', teamController.getTeam);
router.get('/student-teams', teamController.getStudentTeams);

// Admin CRUD
router.get('/admin/list', requireAdmin, teamController.adminListTeam);
router.post('/admin', requireAdmin, teamController.createTeamMember);
router.put('/admin/:id', requireAdmin, teamController.updateTeamMember);
router.delete('/admin/:id', requireAdmin, teamController.deleteTeamMember);

export default router;
