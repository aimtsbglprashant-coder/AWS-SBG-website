import { refreshmentService } from '../services/refreshmentService.js';

function mapStatusCode(code, ok) {
  if (ok) return 200;
  if (code === 'ALREADY_RECEIVED') return 409;
  if (code === 'NOT_FOUND') return 404;
  return 400;
}

export const refreshmentController = {
  async verify(req, res) {
    try {
      const result = await refreshmentService.verifyPass(req.body || {});
      const status = result.statusCode === 'NOT_FOUND' ? 404 : 200;
      return res.status(status).json({
        success: result.eligible,
        ...result
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        statusCode: 'VERIFICATION_FAILED',
        message: 'VERIFICATION FAILED – RETRY',
        error: err.message
      });
    }
  },

  async confirm(req, res) {
    try {
      const adminId = req.admin?._id || req.user?._id || null;
      const result = await refreshmentService.confirmIssue(req.body || {}, adminId);
      const httpStatus = mapStatusCode(result.statusCode, result.ok);
      return res.status(httpStatus).json({
        success: result.ok,
        ...result
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        statusCode: 'VERIFICATION_FAILED',
        message: 'VERIFICATION FAILED – RETRY',
        error: err.message
      });
    }
  },

  async summary(req, res) {
    try {
      const data = await refreshmentService.getSummary(req.query?.eventId);
      return res.json({ success: true, data });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  },

  async history(req, res) {
    try {
      const rows = await refreshmentService.getHistory(req.query?.eventId);
      return res.json({ success: true, data: rows });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  },

  async override(req, res) {
    try {
      const adminId = req.admin?._id || req.user?._id || null;
      const updated = await refreshmentService.overrideStatus(req.body || {}, adminId);
      if (!updated) {
        return res.status(404).json({ success: false, message: 'Refreshment record not found.' });
      }
      return res.json({ success: true, data: updated });
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
  }
};
