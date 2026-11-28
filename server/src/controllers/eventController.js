import { Event } from '../models/Event.js';
import { qrAttendanceService } from '../services/qrAttendanceService.js';
import { logActivity } from '../services/activityLogger.js';

export const eventController = {
  /**
   * Public: List events (differentiates upcoming and past!)
   */
  async getEvents(req, res) {
    try {
      const { search, mode, type } = req.query;
      const query = { publicationStatus: 'published' };

      if (search && search.trim() !== '') {
        const regex = new RegExp(search.trim(), 'i');
        query.$or = [{ title: regex }, { description: regex }, { speakerName: regex }, { venue: regex }];
      }

      if (mode && mode !== 'ALL') {
        query.eventMode = mode;
      }

      const events = await Event.find(query).sort({ eventDate: -1 });

      const now = new Date();
      // Partition into upcoming and completed
      const upcoming = [];
      const past = [];

      for (const evt of events) {
        const evtTime = new Date(evt.eventDate);
        if (evtTime >= now) {
          upcoming.push(evt);
        } else {
          past.push(evt);
        }
      }

      return res.status(200).json({
        success: true,
        count: events.length,
        events,
        upcoming,
        past
      });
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
      );

      if (!event) {
        return res.status(404).json({ success: false, message: 'Event not found.' });
      }

      if (event.publicationStatus === 'draft' && !req.admin) {
        return res.status(404).json({ success: false, message: 'Event is currently not public.' });
      }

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
      const events = await Event.find().sort({ eventDate: -1 });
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
        eventMode,
        venue,
        coverImage,
        speakerName,
        speakerDesignation,
        speakerImage,
        topics,
        learningOutcomes,
        meetupRegistrationUrl,
        registrationStatus,
        publicationStatus
      } = req.body;

      if (!title || !description || !eventDate) {
        return res.status(400).json({
          success: false,
          message: 'Title, description, and event date are required.'
        });
      }

      const event = await Event.create({
        title: title.trim(),
        description: description.trim(),
        eventDate: new Date(eventDate),
        startTime: startTime || '11:00 AM',
        endTime: endTime || '01:00 PM',
        eventMode: eventMode || 'Online',
        venue: venue || 'Google Meet',
        coverImage: coverImage || '',
        speakerName: speakerName || '',
        speakerDesignation: speakerDesignation || '',
        speakerImage: speakerImage || '',
        topics: Array.isArray(topics) ? topics : (topics ? topics.split(',').map(t => t.trim()) : []),
        learningOutcomes: Array.isArray(learningOutcomes) ? learningOutcomes : (learningOutcomes ? learningOutcomes.split(',').map(l => l.trim()) : []),
        meetupRegistrationUrl: meetupRegistrationUrl || '',
        registrationStatus: registrationStatus || 'open',
        publicationStatus: publicationStatus || 'published',
        createdBy: req.admin._id
      });

      // Generate QR Code data URL for attendance
      await qrAttendanceService.generateEventQR(event);

      await logActivity({
        action: 'EVENT_CREATE',
        details: { eventId: event._id, title: event.title },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });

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
      if (updates.startTime) event.startTime = updates.startTime;
      if (updates.endTime) event.endTime = updates.endTime;
      if (updates.eventMode) event.eventMode = updates.eventMode;
      if (updates.venue) event.venue = updates.venue;
      if (updates.coverImage !== undefined) event.coverImage = updates.coverImage;
      if (updates.speakerName !== undefined) event.speakerName = updates.speakerName;
      if (updates.speakerDesignation !== undefined) event.speakerDesignation = updates.speakerDesignation;
      if (updates.speakerImage !== undefined) event.speakerImage = updates.speakerImage;
      if (updates.topics) {
        event.topics = Array.isArray(updates.topics) ? updates.topics : updates.topics.split(',').map(t => t.trim());
      }
      if (updates.learningOutcomes) {
        event.learningOutcomes = Array.isArray(updates.learningOutcomes) ? updates.learningOutcomes : updates.learningOutcomes.split(',').map(l => l.trim());
      }
      if (updates.meetupRegistrationUrl !== undefined) event.meetupRegistrationUrl = updates.meetupRegistrationUrl;
      if (updates.registrationStatus) event.registrationStatus = updates.registrationStatus;
      if (updates.publicationStatus) event.publicationStatus = updates.publicationStatus;
      event.updatedAt = new Date();

      await event.save();

      // Ensure QR Code exists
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

      return res.status(200).json({ success: true, message: 'Event updated successfully.', event });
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

      // Clean up GridFS certificates for this event
      const { Certificate } = await import('../models/Certificate.js');
      const { storageService } = await import('../services/storageService.js');
      const certs = await Certificate.find({ eventId: id });
      for (const c of certs) {
        await storageService.deleteFile(c.gridFsFileId);
      }
      await Certificate.deleteMany({ eventId: id });

      // Clean up registrations & attendance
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
      return res.status(200).json({ success: true, message: 'QR Code generated', result });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};
