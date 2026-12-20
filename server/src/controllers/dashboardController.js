import { Event } from '../models/Event.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { Attendance } from '../models/Attendance.js';
import { Certificate } from '../models/Certificate.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { TeamMember } from '../models/TeamMember.js';
import { sortInstitutionalLeadership } from './teamController.js';
import { GalleryAlbum } from '../models/Gallery.js';
import { responseCache } from '../utils/responseCache.js';
import {
  getIstDayBoundaries,
  partitionEventsByLifecycle
} from '../utils/eventLifecycle.js';

export const dashboardController = {
  /**
   * Real database-derived statistics for Admin CMS
   */
  async getStats(req, res) {
    try {
      const now = new Date();
      const {
        startOfTodayUtc,
        startOfTomorrowUtc,
        isAtOrPastFinishCutoff
      } = getIstDayBoundaries(now);
      const completedCutoffUtc = isAtOrPastFinishCutoff ? startOfTomorrowUtc : startOfTodayUtc;

      const [
        totalEvents,
        liveEvents,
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
        isAtOrPastFinishCutoff
          ? Promise.resolve(0)
          : Event.countDocuments({
              eventDate: { $gte: startOfTodayUtc, $lt: startOfTomorrowUtc },
              publicationStatus: 'published'
            }),
        Event.countDocuments({ eventDate: { $gte: startOfTomorrowUtc }, publicationStatus: 'published' }),
        Event.countDocuments({ eventDate: { $lt: completedCutoffUtc } }),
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
          liveEvents,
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
      const cached = responseCache.get('stats:public');
      if (cached) {
        res.setHeader('Cache-Control', 'public, max-age=20, stale-while-revalidate=40');
        return res.status(200).json(cached);
      }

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

      const payload = {
        success: true,
        stats: {
          totalEvents,
          totalRegistrations,
          totalCertificates,
          totalAttendance
        }
      };

      responseCache.set('stats:public', payload, 20000);
      res.setHeader('Cache-Control', 'public, max-age=20, stale-while-revalidate=40');
      return res.status(200).json(payload);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Coalesced Homepage bootstrap payload: replaces 4 parallel mount requests with 1 cached call
   */
  async getHomeBootstrap(req, res) {
    try {
      const cached = responseCache.get('home:bootstrap');
      if (cached) {
        res.setHeader('Cache-Control', 'public, max-age=20, stale-while-revalidate=40');
        return res.status(200).json(cached);
      }

      const now = new Date();
      const [
        totalEvents,
        totalRegistrations,
        totalCertificates,
        totalAttendance,
        events,
        rawTeam,
        galleryAlbums
      ] = await Promise.all([
        Event.countDocuments({ publicationStatus: 'published' }),
        EventRegistration.countDocuments({ registrationStatus: 'PARTICIPANT_CONFIRMED' }),
        Certificate.countDocuments(),
        Attendance.countDocuments(),
        Event.find({ publicationStatus: 'published' })
          .select('title slug description eventDate startTime endTime eventMode venue coverImage speakerName topics meetupRegistrationUrl registrationStatus')
          .sort({ eventDate: -1 })
          .lean(),
        TeamMember.find({
          isPublished: true,
          $or: [
            { category: 'institutional' },
            { designation: { $in: ['Faculty Advisor', 'Deputy HOD – CSE Department', 'HOD – CSE Department'] } }
          ]
        })
          .select('name designation department biography profileImage linkedIn displayOrder')
          .sort({ displayOrder: 1 })
          .lean(),
        GalleryAlbum.find({ isPublished: true })
          .select('title description coverImage category createdAt')
          .sort({ createdAt: -1 })
          .limit(3)
          .lean()
      ]);

      const team = sortInstitutionalLeadership(rawTeam);

      const { live, upcoming, past: allPast } = partitionEventsByLifecycle(events, now);
      live.sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
      upcoming.sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
      const past = allPast.slice(0, 4);

      const payload = {
        success: true,
        stats: {
          totalEvents,
          totalRegistrations,
          totalCertificates,
          totalAttendance
        },
        live,
        upcoming,
        past,
        team,
        galleryAlbums
      };

      const { msUntilNextTransition } = getIstDayBoundaries(now);
      const cacheTtlMs = Math.min(20000, msUntilNextTransition);
      const maxAgeSec = Math.max(1, Math.floor(cacheTtlMs / 1000));
      responseCache.set('home:bootstrap', payload, cacheTtlMs);
      res.setHeader('Cache-Control', `public, max-age=${maxAgeSec}, stale-while-revalidate=${maxAgeSec}`);
      return res.status(200).json(payload);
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
