import { registrationService } from '../services/registrationService.js';
import { qrAttendanceService } from '../services/qrAttendanceService.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { Event } from '../models/Event.js';
import { logActivity } from '../services/activityLogger.js';
import { responseCache } from '../utils/responseCache.js';
import { sendTabularExport } from '../utils/exportHelper.js';

const GMAIL_REGEX = /^[a-z0-9._%+-]+@gmail\.com$/i;
const ROLL_NUMBER_REGEX = /^\d{13}$/;

const normalizeGmail = (value = '') => String(value ?? '').trim().toLowerCase();
const normalizeRollNumber = (value = '') => String(value ?? '').replace(/\D/g, '').trim();

const VALID_REGISTRATION_STATUSES = new Set([
  'PENDING_MEETUP_CONFIRMATION',
  'PENDING_ADMIN_APPROVAL',
  'PARTICIPANT_CONFIRMED',
  'REJECTED',
  'CANCELLED'
]);

const sanitizeAdminRegistration = (doc) => {
  const obj = doc?.toObject ? doc.toObject() : { ...doc };
  delete obj.continuationTokenHash;
  delete obj.attendanceTokenHash;
  delete obj.attendanceQrDataUrl;
  return obj;
};

const isEventRegistrationClosed = (eventDoc) => {
  if (!eventDoc) return false;
  return (
    eventDoc.registrationOpen === false ||
    eventDoc.isRegistrationOpen === false ||
    eventDoc.registrationClosed === true ||
    String(eventDoc.registrationStatus || '').toLowerCase() === 'closed' ||
    String(eventDoc.registrationMode || '').toUpperCase() === 'CLOSED'
  );
};

export const registrationController = {
  /**
   * STEP 1: Preliminary Registration (Standard or Extended Academic Details)
   * Returns continuationToken & Meetup URL
   */
  async initiate(req, res) {
    try {
      const { id: eventId } = req.params;
      const { participantName, email, phone, rollNumber, department, branch, year, section } = req.body;

      const cleanName = String(participantName ?? '').trim();
      const cleanEmail = normalizeGmail(email);
      const cleanPhone = String(phone ?? '').replace(/\D/g, '').trim();
      const cleanRollNumber = normalizeRollNumber(rollNumber);
      const cleanDepartment = String(department ?? '').trim();
      const cleanBranch = String(branch ?? '').trim();
      const cleanYear = String(year ?? '').trim();
      const cleanSection = String(section ?? '').trim().toUpperCase();

      if (!cleanName) {
        return res.status(400).json({
          success: false,
          message: 'Full name is required.'
        });
      }

      if (!GMAIL_REGEX.test(cleanEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Please use a valid @gmail.com email address.'
        });
      }

      if (!/^\d{10}$/.test(cleanPhone)) {
        return res.status(400).json({
          success: false,
          message: 'Phone number must be a valid 10-digit number.'
        });
      }

      if (!ROLL_NUMBER_REGEX.test(cleanRollNumber)) {
        return res.status(400).json({
          success: false,
          message: 'College roll number must be exactly 13 digits.'
        });
      }

      if (cleanSection && !/^[A-Z]$/.test(cleanSection)) {
        return res.status(400).json({
          success: false,
          message: 'Section must be a single letter (A-Z).'
        });
      }

      const eventDoc = await Event.findById(eventId).lean();
      if (!eventDoc) {
        return res.status(404).json({
          success: false,
          message: 'Event not found.'
        });
      }

      if (isEventRegistrationClosed(eventDoc)) {
        return res.status(403).json({
          success: false,
          code: 'REGISTRATION_CLOSED',
          message: 'Registrations for this event are currently closed.'
        });
      }

      // Event-scoped pairing / deduplication guard (both email & rollNumber must match)
      const [existingByEmail, existingByRoll] = await Promise.all([
        EventRegistration.findOne({ eventId, email: cleanEmail }).lean(),
        EventRegistration.findOne({ eventId, rollNumber: cleanRollNumber }).lean()
      ]);

      if (existingByEmail && existingByRoll && String(existingByEmail._id) !== String(existingByRoll._id)) {
        return res.status(409).json({
          success: false,
          code: 'IDENTITY_PAIR_CONFLICT',
          identityMatched: true,
          registrationStatus: existingByEmail.registrationStatus,
          message: 'This @gmail.com address and roll number belong to different registrations for this event.'
        });
      }

      if (existingByEmail && existingByEmail.rollNumber !== cleanRollNumber) {
        return res.status(409).json({
          success: false,
          code: 'EMAIL_ROLL_MISMATCH',
          identityMatched: true,
          registrationStatus: existingByEmail.registrationStatus,
          message: 'This @gmail.com address is already paired with a different roll number for this event.'
        });
      }

      if (existingByRoll && existingByRoll.email !== cleanEmail) {
        return res.status(409).json({
          success: false,
          code: 'ROLL_EMAIL_MISMATCH',
          identityMatched: true,
          registrationStatus: existingByRoll.registrationStatus,
          message: 'This roll number is already paired with a different @gmail.com address for this event.'
        });
      }

      const result = await registrationService.initiateRegistration({
        eventId,
        participantName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        rollNumber: cleanRollNumber,
        department: cleanDepartment,
        branch: cleanBranch,
        year: cleanYear,
        section: cleanSection
      });

      await logActivity({
        action: 'REGISTRATION_INITIATE',
        details: {
          eventId,
          participantName: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          department: cleanDepartment,
          branch: cleanBranch,
          year: cleanYear,
          section: cleanSection
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });

      return res.status(201).json({
        success: true,
        message: 'Step 1 complete. Proceed to AWS Meetup registration.',
        ...result
      });
    } catch (error) {
      if (error?.code === 11000) {
        return res.status(409).json({
          success: false,
          code: 'DUPLICATE_REGISTRATION',
          registrationStatus: error.registrationStatus || null,
          identityMatched: true,
          message: 'A registration with this @gmail.com address or roll number already exists for this event.'
        });
      }
      return res.status(error.statusCode || 400).json({
        success: false,
        code: error.code || null,
        registrationStatus: error.registrationStatus || null,
        identityMatched: Boolean(error.identityMatched),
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

      if (registrationId) {
        const existingReg = await EventRegistration.findById(registrationId).lean();
        if (existingReg?.eventId) {
          const eventDoc = await Event.findById(existingReg.eventId).lean();
          if (isEventRegistrationClosed(eventDoc) && existingReg.registrationStatus !== 'PARTICIPANT_CONFIRMED') {
            return res.status(403).json({
              success: false,
              code: 'REGISTRATION_CLOSED',
              message: 'Registrations are closed. New confirmations are not being accepted.'
            });
          }
        }
      }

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
          email: result.registration.email,
          registrationStatus: result.registration.registrationStatus
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });

      responseCache.invalidateByPrefix('stats:', 'home:', 'events:');

      const isPendingApproval = result.registration.registrationStatus === 'PENDING_ADMIN_APPROVAL';

      return res.status(200).json({
        success: true,
        pendingApproval: isPendingApproval,
        message: isPendingApproval
          ? 'Your registration has been submitted and is currently pending approval.'
          : "You're all set! Your registration has been submitted successfully.",
        registration: {
          _id: result.registration._id,
          eventId: result.registration.eventId?._id || result.registration.eventId,
          participantName: result.registration.participantName,
          email: result.registration.email,
          phone: result.registration.phone || '',
          rollNumber: result.registration.rollNumber,
          department: result.registration.department || '',
          branch: result.registration.branch || '',
          year: result.registration.year || '',
          section: result.registration.section || '',
          registrationStatus: result.registration.registrationStatus,
          confirmedAt: result.registration.confirmedAt
        },
        pass: result.pass
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({
        success: false,
        code: error.code || null,
        registrationStatus: error.registrationStatus || null,
        identityMatched: Boolean(error.identityMatched),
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
        .populate('eventId', 'title eventDate venue registrationMode');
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
        email: email ? normalizeGmail(email) : undefined,
        rollNumber: rollNumber ? normalizeRollNumber(rollNumber) : undefined,
        registrationId,
        continuationToken
      });

      return res.status(200).json({
        success: true,
        registrationStatus: pass?.registrationStatus || 'PARTICIPANT_CONFIRMED',
        pass
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({
        success: false,
        registrationStatus: error.registrationStatus || null,
        message: error.message
      });
    }
  },

  /**
   * Public: Safely sync registration approval status & retrieve QR pass if confirmed
   */
  async syncParticipantStatus(req, res) {
    try {
      const eventId = req.params.id || req.body.eventId;
      const { email, rollNumber, registrationId, continuationToken } = req.body;

      const statusData = await qrAttendanceService.getParticipantRegistrationStatus({
        eventId,
        email: email ? normalizeGmail(email) : undefined,
        rollNumber: rollNumber ? normalizeRollNumber(rollNumber) : undefined,
        registrationId,
        continuationToken
      });

      return res.status(200).json({
        success: true,
        ...statusData
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({
        success: false,
        registrationStatus: error.registrationStatus || null,
        message: error.message
      });
    }
  },

  /**
   * Admin: List registrations with filtering and search
   */
  async adminListRegistrations(req, res) {
    try {
      const { eventId, search, status, page = 1, limit = 500 } = req.query;
      const query = {};

      if (eventId && eventId !== 'all') query.eventId = eventId;
      if (status && status !== 'ALL' && status !== 'all') query.registrationStatus = status;

      if (search && search.trim() !== '') {
        const regex = new RegExp(search.trim(), 'i');
        query.$or = [
          { participantName: regex },
          { email: regex },
          { phone: regex },
          { rollNumber: regex },
          { department: regex },
          { branch: regex }
        ];
      }

      const pageNum = Math.max(parseInt(page, 10) || 1, 1);
      const limitNum = Math.min(Math.max(parseInt(limit, 10) || 500, 1), 1000);
      const skip = (pageNum - 1) * limitNum;

      const [registrations, total] = await Promise.all([
        EventRegistration.find(query)
          .select('-continuationTokenHash -attendanceTokenHash -attendanceQrDataUrl')
          .populate('eventId', 'title eventDate venue registrationMode')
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
   * Admin: Export registrations to CSV or Excel (.xlsx via ?format=xlsx)
   */
  async adminExportCSV(req, res) {
    try {
      const { eventId } = req.query;
      const query = eventId && eventId !== 'all' ? { eventId } : {};

      const registrations = await EventRegistration.find(query)
        .populate('eventId', 'title eventDate')
        .sort({ createdAt: -1 })
        .lean();

      return await sendTabularExport(req, res, {
        baseFilename: 'event_registrations_export',
        sheetName: 'Registrations',
        headers: [
          'Participant Name',
          'Email',
          'Roll Number',
          'Phone',
          'Course',
          'Branch',
          'Year',
          'Section',
          'Event',
          'Status',
          'Registration Timestamp',
          'Confirmation Timestamp'
        ],
        rows: registrations.map((r) => [
          r.participantName ?? '',
          r.email ?? '',
          r.rollNumber ?? '',
          r.phone ?? '',
          r.department ?? '',
          r.branch ?? '',
          r.year ?? '',
          r.section ?? '',
          r.eventId?.title ?? '',
          r.registrationStatus ?? '',
          r.createdAt ? new Date(r.createdAt).toISOString() : '',
          r.confirmedAt ? new Date(r.confirmedAt).toISOString() : ''
        ]),
        textCols: [2, 3]
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Approve registration application & issue unique QR pass
   */
  async adminApprove(req, res) {
    try {
      const { id } = req.params;
      const reg = await registrationService.approveRegistration({
        registrationId: id,
        adminId: req.admin._id
      });

      await logActivity({
        action: 'REGISTRATION_APPROVED',
        details: {
          registrationId: reg._id,
          participantName: reg.participantName,
          email: reg.email,
          rollNumber: reg.rollNumber
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });

      responseCache.invalidateByPrefix('stats:', 'home:', 'events:');

      return res.status(200).json({
        success: true,
        message: `Application approved and unique QR pass issued for ${reg.participantName}.`,
        registration: sanitizeAdminRegistration(reg),
        passIssued: true
      });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Reject registration application
   */
  async adminReject(req, res) {
    try {
      const { id } = req.params;
      const reg = await registrationService.rejectRegistration({
        registrationId: id,
        adminId: req.admin._id
      });

      await logActivity({
        action: 'REGISTRATION_REJECTED',
        details: {
          registrationId: reg._id,
          participantName: reg.participantName,
          email: reg.email,
          rollNumber: reg.rollNumber
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });

      responseCache.invalidateByPrefix('stats:', 'home:', 'events:');

      return res.status(200).json({
        success: true,
        message: `Registration application rejected for ${reg.participantName}.`,
        registration: sanitizeAdminRegistration(reg)
      });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Update registration status manually
   */
  async adminUpdateStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!VALID_REGISTRATION_STATUSES.has(status)) {
        return res.status(400).json({ success: false, message: 'Invalid registration status.' });
      }

      if (status === 'PARTICIPANT_CONFIRMED') {
        const reg = await registrationService.approveRegistration({
          registrationId: id,
          adminId: req.admin._id
        });
        responseCache.invalidateByPrefix('stats:', 'home:', 'events:');
        return res.status(200).json({
          success: true,
          message: 'Registration confirmed and QR pass active.',
          registration: sanitizeAdminRegistration(reg)
        });
      }

      if (status === 'REJECTED') {
        const reg = await registrationService.rejectRegistration({
          registrationId: id,
          adminId: req.admin._id
        });
        responseCache.invalidateByPrefix('stats:', 'home:', 'events:');
        return res.status(200).json({
          success: true,
          message: 'Registration rejected.',
          registration: sanitizeAdminRegistration(reg)
        });
      }

      const reg = await EventRegistration.findByIdAndUpdate(
        id,
        {
          $set: {
            registrationStatus: status,
            ...(status === 'CANCELLED' ? { qrTokenRevoked: true, reviewedAt: new Date(), reviewedBy: req.admin._id } : {})
          }
        },
        { new: true, runValidators: true }
      ).populate('eventId', 'title eventDate venue registrationMode');

      if (!reg) return res.status(404).json({ success: false, message: 'Registration not found' });

      const eventObjId = reg.eventId?._id || reg.eventId;
      const totalCount = await EventRegistration.countDocuments({
        eventId: eventObjId,
        registrationStatus: 'PARTICIPANT_CONFIRMED'
      });
      await Event.findByIdAndUpdate(eventObjId, { registrationCount: totalCount });

      await logActivity({
        action: 'REGISTRATION_STATUS_UPDATED',
        details: {
          registrationId: reg._id,
          participantName: reg.participantName,
          email: reg.email,
          status
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        performedBy: req.admin._id
      });

      responseCache.invalidateByPrefix('stats:', 'home:', 'events:');

      return res.status(200).json({
        success: true,
        message: 'Status updated',
        registration: sanitizeAdminRegistration(reg)
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};