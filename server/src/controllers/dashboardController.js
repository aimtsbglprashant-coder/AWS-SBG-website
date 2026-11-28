import { Event } from '../models/Event.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { Attendance } from '../models/Attendance.js';
import { Certificate } from '../models/Certificate.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { ActivityLog } from '../models/ActivityLog.js';

export const dashboardController = {
  /**
   * Real database-derived statistics for Admin CMS
   */
  async getStats(req, res) {
    try {
      const now = new Date();

      const [
        totalEvents,
        upcomingEvents,
        completedEvents,
        totalRegistrations,
        pendingMeetupConfirmations,
        participantConfirmations,
        totalAttendance,
        totalCertificates,
        certDownloadResult,
        unreadMessages
      ] = await Promise.all([
        Event.countDocuments(),
        Event.countDocuments({ eventDate: { $gte: now }, publicationStatus: 'published' }),
        Event.countDocuments({ eventDate: { $lt: now } }),
        EventRegistration.countDocuments(),
        EventRegistration.countDocuments({ registrationStatus: 'PENDING_MEETUP_CONFIRMATION' }),
        EventRegistration.countDocuments({ registrationStatus: 'PARTICIPANT_CONFIRMED' }),
        Attendance.countDocuments(),
        Certificate.countDocuments(),
        Certificate.aggregate([
          { $group: { _id: null, totalDownloads: { $sum: '$downloadCount' } } }
        ]),
        ContactMessage.countDocuments({ isRead: false, isArchived: false })
      ]);

      const totalCertificateDownloads = certDownloadResult.length > 0 ? certDownloadResult[0].totalDownloads : 0;

      return res.status(200).json({
        success: true,
        stats: {
          totalEvents,
          upcomingEvents,
          completedEvents,
          totalRegistrations,
          pendingMeetupConfirmations,
          participantConfirmations,
          totalAttendance,
          totalCertificates,
          totalCertificateDownloads,
          unreadMessages
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Public stats endpoint for Homepage dynamic counter
   */
  async getPublicStats(req, res) {
    try {
      const [
        totalEvents,
        totalRegistrations,
        totalCertificates,
        totalAttendance
      ] = await Promise.all([
        Event.countDocuments({ publicationStatus: 'published' }),
        EventRegistration.countDocuments({ registrationStatus: 'PARTICIPANT_CONFIRMED' }),
        Certificate.countDocuments(),
        Attendance.countDocuments()
      ]);

      return res.status(200).json({
        success: true,
        stats: {
          totalEvents,
          totalRegistrations,
          totalCertificates,
          totalAttendance
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Recent Activity Log for Admin CMS
   */
  async getRecentActivity(req, res) {
    try {
      const logs = await ActivityLog.find()
        .populate('performedBy', 'name email role')
        .sort({ createdAt: -1 })
        .limit(15)
        .lean();

      return res.status(200).json({ success: true, logs });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};
