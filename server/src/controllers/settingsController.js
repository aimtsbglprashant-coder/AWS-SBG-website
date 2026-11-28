import { WebsiteSettings } from '../models/WebsiteSettings.js';
import { logActivity } from '../services/activityLogger.js';

export const settingsController = {
  /**
   * Public: Get website settings
   */
  async getSettings(req, res) {
    try {
      let settings = await WebsiteSettings.findOne();
      if (!settings) {
        settings = await WebsiteSettings.create({});
      }
      return res.status(200).json({ success: true, settings });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Update website settings
   */
  async updateSettings(req, res) {
    try {
      let settings = await WebsiteSettings.findOne();
      if (!settings) {
        settings = await WebsiteSettings.create(req.body);
      } else {
        Object.assign(settings, req.body);
        settings.updatedAt = new Date();
        await settings.save();
      }

      await logActivity({
        action: 'SETTINGS_UPDATE',
        details: { updatedBy: req.admin?.email },
        performedBy: req.admin?._id
      });

      return res.status(200).json({ success: true, message: 'Settings updated successfully', settings });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};
