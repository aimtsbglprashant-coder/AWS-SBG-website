import { registrationService } from '../services/registrationService.js';
import { qrAttendanceService } from '../services/qrAttendanceService.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { Event } from '../models/Event.js';
import { logActivity } from '../services/activityLogger.js';
import { responseCache } from '../utils/responseCache.js';

export const registrationController = {
  /**
   * STEP 1: Preliminary Registration (Name, Email, Roll Number)
   * Returns continuationToken & Meetup URL
   */
  async initiate(req, res) {
    try {
      const { id: eventId } = req.params;
      const { participantName, email, rollNumber } = req.body;

      const result = await registrationService.initiateRegistration({
        eventId,
        participantName,
        email,
        rollNumber
      });

      await logActivity({
        action: 'REGISTRATION_INITIATE',
        details: { eventId, participantName, email },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });

      return res.status(201).json({
        success: true,
        message: 'Step 1 complete. Proceed to AWS Meetup registration.',
        ...result
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }
  },

  /**
   * STEP 4: Confirm Registration with Meetup Self-Declaration Checkbox
   */
  async confirm(req, res) {
    try {
      const { registrationId, continuationToken, meetupConfirmed } = req.body;

      const result = await registrationService.confirmRegistration({
        registrationId,
        continuationToken,
        meetupConfirmed
      });

      await logActivity({
        action: 'REGISTRATION_CONFIRM',
        details: {
          registrationId,
          participantName: result.registration.participantName,
          email: result.registration.email
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });

      responseCache.invalidateByPrefix('stats:', 'home:', 'events:');

      return res.status(200).json({
        success: true,
        message: "You're all set! Your registration has been submitted successfully.",
        registration: {
          _id: result.registration._id,
          eventId: result.registration.eventId?._id || result.registration.eventId,
          participantName: result.registration.participantName,
          email: result.registration.email,
          rollNumber: result.registration.rollNumber,
          registrationStatus: result.registration.registrationStatus,
          confirmedAt: result.registration.confirmedAt
        },
        pass: result.pass
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }
  },

  /**
   * Check status of a pending continuation session
   */
  async getStatus(req, res) {
    try {
      const { registrationId } = req.query;
      if (!registrationId) return res.status(400).json({ success: false, message: 'Registration ID required' });

      const registration = await EventRegistration.findById(registrationId)
        .select('-continuationTokenHash -attendanceTokenHash -attendanceQrDataUrl')
        .populate('eventId', 'title eventDate venue');
      if (!registration) return res.status(404).json({ success: false, message: 'Registration not found' });

      return res.status(200).json({
        success: true,
        status: registration.registrationStatus,
        registration
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Public: Retrieve or generate participant's QR pass for a confirmed registration
   */
  async getPass(req, res) {
    try {
      const eventId = req.params.id || req.body.eventId;
      const { email, rollNumber, registrationId, continuationToken } = req.body;

      const pass = await qrAttendanceService.getParticipantPass({
        eventId,
        email,
        rollNumber,
        registrationId,
        continuationToken
      });

      return res.status(200).json({
        success: true,
        pass
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({
        success: false,
        message: error.message
      });
    }
  },

  /**
   * Admin: List registrations with filtering and search
   */
  async adminListRegistrations(req, res) {
    try {
      const { eventId, search, status, page = 1, limit = 50 } = req.query;
      const query = {};

      if (eventId) query.eventId = eventId;
      if (status && status !== 'ALL') query.registrationStatus = status;

      if (search && search.trim() !== '') {
        const regex = new RegExp(search.trim(), 'i');
        query.$or = [{ participantName: regex }, { email: regex }, { rollNumber: regex }];
      }

      const pageNum = parseInt(page, 10);
      const limitNum = parseInt(limit, 10);
      const skip = (pageNum - 1) * limitNum;

      const [registrations, total] = await Promise.all([
        EventRegistration.find(query)
          .select('-continuationTokenHash -attendanceTokenHash -attendanceQrDataUrl')
          .populate('eventId', 'title eventDate venue')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum)
          .lean(),
        EventRegistration.countDocuments(query)
      ]);

      return res.status(200).json({
        success: true,
        registrations,
        pagination: {
          total,
          page: pageNum,
          pages: Math.ceil(total / limitNum),
          limit: limitNum
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Export registrations to CSV
   */
  async adminExportCSV(req, res) {
    try {
      const { eventId } = req.query;
      const query = eventId ? { eventId } : {};

      const registrations = await EventRegistration.find(query)
        .populate('eventId', 'title eventDate')
        .sort({ createdAt: -1 })
        .lean();

      let csv = 'Participant Name,Email,Roll Number,Event,Status,Registration Timestamp,Confirmation Timestamp\n';
      for (const r of registrations) {
        const row = [
          `"${(r.participantName || '').replace(/"/g, '""')}"`,
          `"${(r.email || '').replace(/"/g, '""')}"`,
          `"${(r.rollNumber || '').replace(/"/g, '""')}"`,
          `"${(r.eventId?.title || '').replace(/"/g, '""')}"`,
          r.registrationStatus,
          r.createdAt ? new Date(r.createdAt).toISOString() : '',
          r.confirmedAt ? new Date(r.confirmedAt).toISOString() : ''
        ];
        csv += row.join(',') + '\n';
      }

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="event_registrations_export.csv"');
      return res.send(csv);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Update registration status manually
   */
  async adminUpdateStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const reg = await EventRegistration.findById(id);
      if (!reg) return res.status(404).json({ success: false, message: 'Registration not found' });

      reg.registrationStatus = status;
      if (status === 'PARTICIPANT_CONFIRMED' && !reg.confirmedAt) {
        reg.confirmedAt = new Date();
      }
      await reg.save();

      responseCache.invalidateByPrefix('stats:', 'home:', 'events:');

      return res.status(200).json({ success: true, message: 'Status updated', registration: reg });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};
