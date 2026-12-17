import { cloudinaryService } from '../services/cloudinaryService.js';
import { logActivity } from '../services/activityLogger.js';

export const uploadController = {
  /**
   * Admin: Generate signed Cloudinary upload parameters (never exposes API secret)
   */
  async getCloudinarySignature(req, res) {
    try {
      const { folderKey, folder, mimeType, fileSize, filename } = req.body || {};

      const payload = cloudinaryService.generateSignedUploadPayload({
        folderKey,
        folder,
        mimeType,
        fileSize,
        filename
      });

      await logActivity({
        action: 'CLOUDINARY_SIGN_UPLOAD',
        details: {
          folder: payload.folder,
          mimeType,
          fileSize: Number(fileSize)
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });

      return res.status(200).json({
        success: true,
        ...payload
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({
        success: false,
        message: error.message || 'Failed to authorize image upload.'
      });
    }
  }
};
