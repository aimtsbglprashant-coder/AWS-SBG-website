import { Event } from '../models/Event.js';
import { qrAttendanceService } from '../services/qrAttendanceService.js';
import { logActivity } from '../services/activityLogger.js';
import { responseCache } from '../utils/responseCache.js';
import {
import { scheduleRagSync } from '../services/ragAutoSync.js';
  classifyEventLifecycle,
  getIstDayBoundaries,
  partitionEventsByLifecycle
} from '../utils/eventLifecycle.js';

// Exclude heavy base64 speakerImage & qrCodeDataUrl blobs from public list responses
const PUBLIC_EVENT_LIST_SELECT =
  'title slug description eventDate startTime endTime eventMode venue coverImage innerPosterImage speakerName speakerDesignation speakers topics learningOutcomes meetupRegistrationUrl registrationStatus registrationMode publicationStatus qrSecretToken certificateCount attendanceCount registrationCount createdAt';

const invalidateEventCaches = () => {
  responseCache.invalidateByPrefix('events:', 'home:', 'stats:');
};

const normalizeSpeakersPayload = ({
  speakers,
  speaker,
  speakerName,
  speakerDesignation,
  speakerImage
}) => {
  const rawList = Array.isArray(speakers)
    ? speakers
    : speaker && (speaker.name || speaker.title || speaker.designation || speaker.bio || speaker.avatarUrl || speaker.photoUrl)
      ? [
          {
            name: speaker.name || '',
            designation: speaker.designation || speaker.title || '',
            organization: speaker.organization || speaker.company || '',
            bio: speaker.bio || '',
            photoUrl: speaker.photoUrl || speaker.avatarUrl || '',
            profileUrl: speaker.profileUrl || speaker.linkedinUrl || ''
          }
        ]
      : [];

  const cleaned = rawList
    .map((item) => {
      const photoUrl = String(item?.photoUrl ?? item?.avatarUrl ?? '').trim();
      const safePhoto =
        photoUrl.startsWith('data:') && photoUrl.length > 32768 ? '' : photoUrl;
      return {
        name: String(item?.name ?? '').trim(),
        designation: String(item?.designation ?? item?.title ?? '').trim(),
        organization: String(item?.organization ?? item?.company ?? '').trim(),
        bio: String(item?.bio ?? '').trim(),
        photoUrl: safePhoto,
        profileUrl: String(item?.profileUrl ?? item?.linkedinUrl ?? '').trim()
      };
    })
    .filter(
      (item) =>
        item.name ||
        item.designation ||
        item.organization ||
        item.bio ||
        item.photoUrl ||
        item.profileUrl
    );

  const primary = cleaned[0] || {};
  const resolvedName =
    speakerName !== undefined ? String(speakerName).trim() : primary.name || '';
  const resolvedDesignation =
    speakerDesignation !== undefined
      ? String(speakerDesignation).trim()
      : primary.designation || '';
  const rawImage =
    speakerImage !== undefined ? String(speakerImage).trim() : primary.photoUrl || '';
  const resolvedImage =
    rawImage.startsWith('data:') && rawImage.length > 32768 ? '' : rawImage;

  return {
    speakers: cleaned,
    speakerName: resolvedName,
    speakerDesignation: resolvedDesignation,
    speakerImage: resolvedImage
  };
};

export const eventController = {
  /**
   * Public: List events (differentiates upcoming and past!)
   */
  async getEvents(req, res) {
    try {
      const { search, mode } = req.query;
      const isDefaultQuery = (!search || !search.trim()) && (!mode || mode === 'ALL');

      if (isDefaultQuery) {
        const cached = responseCache.get('events:public:all');
        if (cached) {
          res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
          return res.status(200).json(cached);
        }
      }

      const query = { publicationStatus: 'published' };

      if (search && search.trim() !== '') {
        const regex = new RegExp(search.trim(), 'i');
        query.$or = [
          { title: regex },
          { description: regex },
          { speakerName: regex },
          { 'speakers.name': regex },
          { 'speakers.organization': regex },
          { venue: regex }
        ];
      }

      if (mode && mode !== 'ALL') {
        query.eventMode = mode;
      }

      const events = await Event.find(query)
        .select(PUBLIC_EVENT_LIST_SELECT)
        .sort({ eventDate: -1 })
        .lean();

      const now = new Date();
      const { live, upcoming, past } = partitionEventsByLifecycle(events, now);
      live.sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
      upcoming.sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));

      const payload = {
        success: true,
        count: events.length,
        events,
        live,
        upcoming,
        past
      };

      if (isDefaultQuery) {
        const { msUntilNextTransition } = getIstDayBoundaries(now);
        const cacheTtlMs = Math.min(30000, msUntilNextTransition);
        const maxAgeSec = Math.max(1, Math.floor(cacheTtlMs / 1000));
        responseCache.set('events:public:all', payload, cacheTtlMs);
        res.setHeader('Cache-Control', `public, max-age=${maxAgeSec}, stale-while-revalidate=${maxAgeSec}`);
      }

      return res.status(200).json(payload);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Public: Get Event by Slug or ID
   */
  async getEventBySlug(req, res) {
    try {
      const { slug } = req.params;
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(slug);

      const event = await Event.findOne(
        isObjectId ? { _id: slug } : { slug: slug.toLowerCase() }
      )
        .select('-qrCodeDataUrl -__v')
        .lean();

      if (!event) {
        return res.status(404).json({ success: false, message: 'Event not found.' });
      }

      if (event.publicationStatus === 'draft' && !req.admin) {
        return res.status(404).json({ success: false, message: 'Event is currently not public.' });
      }

      if (event.speakerImage && event.speakerImage.startsWith('data:') && event.speakerImage.length > 32768) {
        event.speakerImage = '';
      }
      if (Array.isArray(event.speakers)) {
        event.speakers = event.speakers.map((s) =>
          s?.photoUrl && s.photoUrl.startsWith('data:') && s.photoUrl.length > 32768
            ? { ...s, photoUrl: '' }
            : s
        );
      }

      event.lifecycleStatus = classifyEventLifecycle(event.eventDate);

      res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
      return res.status(200).json({ success: true, event });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: List all events (including drafts)
   */
  async adminListEvents(req, res) {
    try {
      const events = await Event.find().select('-speakerImage').sort({ eventDate: -1 }).lean();
      return res.status(200).json({ success: true, count: events.length, events });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Create Event
   */
  async createEvent(req, res) {
    try {
      const {
        title,
        description,
        eventDate,
        startTime,
        endTime,
        time,
        eventMode,
        mode,
        venue,
        coverImage,
        innerPosterImage,
        bannerUrl,
        speakerName,
        speakerDesignation,
        speakerImage,
        speaker,
        speakers,
        topics,
        learningOutcomes,
        meetupRegistrationUrl,
        meetupUrl,
        registrationStatus,
        registrationMode,
        publicationStatus
      } = req.body;

      if (!title || !description || !eventDate) {
        return res.status(400).json({
          success: false,
          message: 'Title, description, and event date are required.'
        });
      }

      const normalizedSpeakers = normalizeSpeakersPayload({
        speakers,
        speaker,
        speakerName,
        speakerDesignation,
        speakerImage
      });

      const normalizedRegStatus =
        String(registrationStatus || 'open').toLowerCase() === 'closed' ? 'closed' : 'open';

      const event = await Event.create({
        title: title.trim(),
        description: description.trim(),
        eventDate: new Date(eventDate),
        startTime: startTime || time || '11:00 AM',
        endTime: endTime || '01:00 PM',
        eventMode: eventMode || mode || 'Online',
        venue: venue || 'Google Meet',
        coverImage: coverImage || bannerUrl || '',
        innerPosterImage: innerPosterImage || '',
        speakerName: normalizedSpeakers.speakerName,
        speakerDesignation: normalizedSpeakers.speakerDesignation,
        speakerImage: normalizedSpeakers.speakerImage,
        speakers: normalizedSpeakers.speakers,
        topics: Array.isArray(topics) ? topics : (topics ? topics.split(',').map(t => t.trim()) : []),
        learningOutcomes: Array.isArray(learningOutcomes) ? learningOutcomes : (learningOutcomes ? learningOutcomes.split(',').map(l => l.trim()) : []),
        meetupRegistrationUrl: meetupRegistrationUrl || meetupUrl || '',
        registrationStatus: normalizedRegStatus,
        registrationMode: registrationMode === 'approval_required' ? 'approval_required' : 'open',
        publicationStatus: publicationStatus || 'published',
        createdBy: req.admin._id
      });

      await qrAttendanceService.generateEventQR(event);

      await logActivity({
        action: 'EVENT_CREATE',
        details: { eventId: event._id, title: event.title },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });

      invalidateEventCaches();

      return res.status(201).json({
        success: true,
        message: 'Event created successfully with QR attendance token.',
        event
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Update Event
   */
  async updateEvent(req, res) {
    try {
      const { id } = req.params;
      const event = await Event.findById(id);
      if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

      const updates = req.body;
      if (updates.title) event.title = updates.title.trim();
      if (updates.description) event.description = updates.description.trim();
      if (updates.eventDate) event.eventDate = new Date(updates.eventDate);
      if (updates.startTime !== undefined) event.startTime = updates.startTime;
      else if (updates.time !== undefined) event.startTime = updates.time;
      if (updates.endTime !== undefined) event.endTime = updates.endTime;
      if (updates.eventMode !== undefined) event.eventMode = updates.eventMode;
      else if (updates.mode !== undefined) event.eventMode = updates.mode;
      if (updates.venue !== undefined) event.venue = updates.venue;
      if (updates.coverImage !== undefined) event.coverImage = updates.coverImage;
      else if (updates.bannerUrl !== undefined) event.coverImage = updates.bannerUrl;
      if (updates.innerPosterImage !== undefined) event.innerPosterImage = updates.innerPosterImage;

      const hasSpeakerUpdate =
        updates.speakers !== undefined ||
        updates.speaker !== undefined ||
        updates.speakerName !== undefined ||
        updates.speakerDesignation !== undefined ||
        updates.speakerImage !== undefined;

      if (hasSpeakerUpdate) {
        const normalizedSpeakers = normalizeSpeakersPayload({
          speakers: updates.speakers !== undefined ? updates.speakers : event.speakers,
          speaker: updates.speaker,
          speakerName: updates.speakerName,
          speakerDesignation: updates.speakerDesignation,
          speakerImage: updates.speakerImage
        });
        event.speakers = normalizedSpeakers.speakers;
        event.speakerName = normalizedSpeakers.speakerName;
        event.speakerDesignation = normalizedSpeakers.speakerDesignation;
        event.speakerImage = normalizedSpeakers.speakerImage;
      }

      if (updates.topics) {
        event.topics = Array.isArray(updates.topics) ? updates.topics : updates.topics.split(',').map(t => t.trim());
      }
      if (updates.learningOutcomes) {
        event.learningOutcomes = Array.isArray(updates.learningOutcomes) ? updates.learningOutcomes : updates.learningOutcomes.split(',').map(l => l.trim());
      }
      if (updates.meetupRegistrationUrl !== undefined) event.meetupRegistrationUrl = updates.meetupRegistrationUrl;
      else if (updates.meetupUrl !== undefined) event.meetupRegistrationUrl = updates.meetupUrl;
      if (updates.registrationStatus) {
        const nextStatus = String(updates.registrationStatus).toLowerCase();
        if (nextStatus === 'open' || nextStatus === 'closed') {
          event.registrationStatus = nextStatus;
        }
      }
      if (updates.registrationMode === 'open' || updates.registrationMode === 'approval_required') {
        event.registrationMode = updates.registrationMode;
      }
      if (updates.publicationStatus) event.publicationStatus = updates.publicationStatus;
      event.updatedAt = new Date();

      await event.save();

      if (!event.qrCodeDataUrl) {
        await qrAttendanceService.generateEventQR(event);
      }

      await logActivity({
        action: 'EVENT_UPDATE',
        details: { eventId: event._id, title: event.title },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });

      invalidateEventCaches();

      return res.status(200).json({ success: true, message: 'Event updated successfully.', event });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Toggle Event Registration Status (open / closed)
   */
  async toggleRegistrationStatus(req, res) {
    try {
      const { id } = req.params;
      const event = await Event.findById(id);
      if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

      const requested = String(req.body?.registrationStatus ?? '').toLowerCase();
      const nextStatus =
        requested === 'open' || requested === 'closed'
          ? requested
          : event.registrationStatus === 'closed'
            ? 'open'
            : 'closed';

      event.registrationStatus = nextStatus;
      event.updatedAt = new Date();
      await event.save();

      await logActivity({
        action: 'EVENT_REGISTRATION_TOGGLED',
        details: { eventId: event._id, title: event.title, registrationStatus: nextStatus },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });

      invalidateEventCaches();

      return res.status(200).json({
        success: true,
        message: `Event registrations ${nextStatus === 'closed' ? 'closed' : 'opened'}.`,
        registrationStatus: nextStatus,
        event
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Delete Event
   */
  async deleteEvent(req, res) {
    try {
      const { id } = req.params;
      const event = await Event.findById(id);
      if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

      const { Certificate } = await import('../models/Certificate.js');
      const { storageService } = await import('../services/storageService.js');
      const certs = await Certificate.find({ eventId: id });
      for (const c of certs) {
        await storageService.deleteFile(c.gridFsFileId);
      }
      await Certificate.deleteMany({ eventId: id });

      const { EventRegistration } = await import('../models/EventRegistration.js');
      const { Attendance } = await import('../models/Attendance.js');
      await EventRegistration.deleteMany({ eventId: id });
      await Attendance.deleteMany({ eventId: id });

      await Event.findByIdAndDelete(id);

      await logActivity({
        action: 'EVENT_DELETE',
        details: { eventId: id, title: event.title },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });

      invalidateEventCaches();

      return res.status(200).json({ success: true, message: `Event "${event.title}" and its records deleted.` });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Generate or regenerate event QR code
   */
  async regenerateQR(req, res) {
    try {
      const { id } = req.params;
      const event = await Event.findById(id);
      if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

      const result = await qrAttendanceService.generateEventQR(event);
      invalidateEventCaches();
      return res.status(200).json({ success: true, message: 'QR Code generated', result });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};
