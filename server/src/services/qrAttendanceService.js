import QRCode from 'qrcode';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { Event } from '../models/Event.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { Attendance } from '../models/Attendance.js';
import {
  normalizeEmail,
  normalizeRollNumber,
  isValidEmail
} from '../validators/index.js';

const PASS_TOKEN_PREFIX = 'sbg_pass_';

const hashPassToken = (rawToken) =>
  crypto.createHash('sha256').update(String(rawToken).trim()).digest('hex');

const extractPassToken = (rawInput) => {
  if (!rawInput || typeof rawInput !== 'string') return '';
  const trimmed = rawInput.trim();
  if (trimmed.startsWith(PASS_TOKEN_PREFIX)) return trimmed;

  // Support URL query parameter (?passToken=...) or JSON payload ({ token }) if scanned
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const url = new URL(trimmed);
      return (url.searchParams.get('passToken') || url.searchParams.get('token') || '').trim();
    }
    if (trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed);
      return String(parsed.passToken || parsed.token || '').trim();
    }
  } catch {
    return trimmed;
  }

  return trimmed;
};

export const qrAttendanceService = {
  hashPassToken,

  /**
   * Generate QR Code data URL for an event (shared check-in poster QR)
   */
  async generateEventQR(event, clientBaseUrl) {
    const base = clientBaseUrl || process.env.CLIENT_URL || 'http://localhost:5174';
    // Format: /attendance/verify?eventId=...&token=...
    const verificationUrl = `${base}/attendance/verify?eventId=${event._id}&token=${event.qrSecretToken}`;
    
    const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 320,
      color: {
        dark: '#17131F',
        light: '#FFFFFF'
      }
    });

    event.qrCodeDataUrl = qrDataUrl;
    await event.save();
    return { verificationUrl, qrDataUrl };
  },

  /**
   * Format public participant QR pass without exposing internal token hashes
   */
  formatParticipantPass(registration, eventObj = null, attendanceRecord = null) {
    const ev = eventObj || registration.eventId || {};
    const attendedAt = attendanceRecord?.attendedAt || registration.checkedInAt || null;
    const attendanceStatus = attendanceRecord || registration.attendanceStatus === 'PRESENT' ? 'PRESENT' : 'ABSENT';

    return {
      registrationId: registration._id,
      eventId: ev._id || registration.eventId,
      eventName: ev.title || '',
      eventDate: ev.eventDate || null,
      startTime: ev.startTime || '',
      venue: ev.venue || '',
      participantName: registration.participantName,
      rollNumber: registration.rollNumber,
      email: registration.email,
      registrationStatus: registration.registrationStatus,
      attendanceStatus,
      attendedAt,
      qrCodeDataUrl: registration.attendanceQrDataUrl || '',
      qrTokenIssuedAt: registration.qrTokenIssuedAt || null
    };
  },

  /**
   * Generate a fresh unique opaque token hash and QR code PNG data URL
   */
  async createPassTokenArtifact() {
    const rawToken = `${PASS_TOKEN_PREFIX}${crypto.randomBytes(32).toString('hex')}`;
    const tokenHash = hashPassToken(rawToken);
    const qrDataUrl = await QRCode.toDataURL(rawToken, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 320,
      color: {
        dark: '#11151D',
        light: '#FFFFFF'
      }
    });

    return {
      tokenHash,
      qrDataUrl,
      qrTokenIssuedAt: new Date()
    };
  },

  /**
   * Generate unique per-registration opaque QR pass (idempotent)
   */
  async ensureRegistrationPass(registration) {
    if (!registration) {
      throw new Error('Registration record is required.');
    }
    if (registration.registrationStatus !== 'PARTICIPANT_CONFIRMED') {
      throw new Error('Registration must be confirmed before generating an attendance pass.');
    }
    if (registration.qrTokenRevoked) {
      throw new Error('This registration QR pass has been revoked.');
    }

    if (registration.attendanceTokenHash && registration.attendanceQrDataUrl) {
      if (typeof registration.isModified === 'function' && registration.isModified()) {
        await registration.save();
      }
      return registration;
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const { tokenHash, qrDataUrl, qrTokenIssuedAt } = await this.createPassTokenArtifact();
      registration.attendanceTokenHash = tokenHash;
      registration.attendanceQrDataUrl = qrDataUrl;
      registration.qrTokenIssuedAt = qrTokenIssuedAt;
      registration.qrTokenRevoked = false;
      try {
        await registration.save();
        return registration;
      } catch (err) {
        if (err?.code === 11000 && err?.keyPattern?.attendanceTokenHash && attempt < 2) {
          continue;
        }
        throw err;
      }
    }

    return registration;
  },

  /**
   * Locate a participant registration using either continuation session or email + roll number
   */
  async _findRegistrationForLookup({ eventId, email, rollNumber, registrationId, continuationToken }) {
    let registration = null;

    if (registrationId && continuationToken) {
      if (!mongoose.Types.ObjectId.isValid(registrationId)) {
        throw new Error('Invalid registration ID.');
      }
      const contHash = hashPassToken(continuationToken);
      registration = await EventRegistration.findOne({
        _id: registrationId,
        continuationTokenHash: contHash
      }).populate('eventId', 'title eventDate startTime venue registrationMode');
    } else if (eventId && email && rollNumber) {
      if (!mongoose.Types.ObjectId.isValid(eventId)) {
        throw new Error('Invalid event ID.');
      }
      if (!isValidEmail(email)) {
        throw new Error('Please enter a valid email address.');
      }
      registration = await EventRegistration.findOne({
        eventId,
        normalizedEmail: normalizeEmail(email),
        normalizedRollNumber: normalizeRollNumber(rollNumber)
      }).populate('eventId', 'title eventDate startTime venue registrationMode');
    } else {
      throw new Error('Please provide your registered email and roll number.');
    }

    if (!registration) {
      const err = new Error('No matching registration found for this event.');
      err.statusCode = 404;
      throw err;
    }

    return registration;
  },

  async _resolveConfirmedPass(registration) {
    await this.ensureRegistrationPass(registration);

    const resolvedEventId = registration.eventId?._id || registration.eventId;
    const attendance = await Attendance.findOne({
      eventId: resolvedEventId,
      $or: [
        { registrationId: registration._id },
        {
          normalizedEmail: registration.normalizedEmail,
          normalizedRollNumber: registration.normalizedRollNumber
        }
      ]
    }).lean();

    if (attendance && registration.attendanceStatus !== 'PRESENT') {
      registration.attendanceStatus = 'PRESENT';
      registration.checkedInAt = attendance.attendedAt;
      await registration.save();
    }

    return this.formatParticipantPass(registration, registration.eventId, attendance);
  },

  /**
   * Retrieve or generate existing QR pass for a confirmed participant (returns 403 if pending/rejected)
   */
  async getParticipantPass(lookup) {
    const registration = await this._findRegistrationForLookup(lookup);

    if (registration.registrationStatus !== 'PARTICIPANT_CONFIRMED') {
      let msg = 'Meetup registration confirmation is still pending for this account.';
      if (registration.registrationStatus === 'PENDING_ADMIN_APPROVAL') {
        msg = 'Your registration has been submitted and is currently pending admin approval. Your QR pass will appear once approved.';
      } else if (registration.registrationStatus === 'REJECTED') {
        msg = 'Your registration application for this event was declined.';
      } else if (registration.registrationStatus === 'CANCELLED') {
        msg = 'This event registration has been cancelled.';
      }
      const err = new Error(msg);
      err.statusCode = 403;
      err.registrationStatus = registration.registrationStatus;
      throw err;
    }

    return this._resolveConfirmedPass(registration);
  },

  /**
   * Safe live registration status sync for Student Dashboard (returns current status and pass if confirmed)
   */
  async getParticipantRegistrationStatus(lookup) {
    const registration = await this._findRegistrationForLookup(lookup);
    let pass = null;

    if (registration.registrationStatus === 'PARTICIPANT_CONFIRMED' && !registration.qrTokenRevoked) {
      pass = await this._resolveConfirmedPass(registration);
    }

    return {
      registrationId: registration._id,
      eventId: registration.eventId?._id || registration.eventId,
      participantName: registration.participantName,
      email: registration.email,
      rollNumber: registration.rollNumber,
      department: registration.department || '',
      branch: registration.branch || '',
      year: registration.year || '',
      section: registration.section || '',
      registrationStatus: registration.registrationStatus,
      confirmedAt: registration.confirmedAt || null,
      reviewedAt: registration.reviewedAt || null,
      qrTokenIssuedAt: registration.qrTokenIssuedAt || null,
      pass
    };
  },

  /**
   * Admin Scanner: Verify per-participant QR token & mark attendance atomically
   */
  async verifyParticipantPassScan({ eventId, qrToken, admin, ipAddress, userAgent }) {
    if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
      return {
        statusCode: 400,
        success: false,
        code: 'INVALID_EVENT',
        message: 'A valid target event must be selected.'
      };
    }

    const extractedToken = extractPassToken(qrToken);
    if (!extractedToken) {
      return {
        statusCode: 400,
        success: false,
        code: 'INVALID_QR',
        message: 'Invalid or Unrecognized QR Code'
      };
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return {
        statusCode: 404,
        success: false,
        code: 'EVENT_NOT_FOUND',
        message: 'Selected event not found.'
      };
    }

    const tokenHash = hashPassToken(extractedToken);
    const registration = await EventRegistration.findOne({ attendanceTokenHash: tokenHash })
      .populate('eventId', 'title eventDate venue');

    if (!registration) {
      return {
        statusCode: 404,
        success: false,
        code: 'INVALID_QR',
        message: 'Invalid or Unrecognized QR Code'
      };
    }

    const passEventId = String(registration.eventId?._id || registration.eventId);
    if (passEventId !== String(event._id)) {
      return {
        statusCode: 400,
        success: false,
        code: 'WRONG_EVENT',
        message: `Wrong event: This pass belongs to "${registration.eventId?.title || 'another event'}".`,
        participant: {
          participantName: registration.participantName,
          rollNumber: registration.rollNumber,
          eventName: registration.eventId?.title || 'Other Event'
        }
      };
    }

    if (registration.registrationStatus !== 'PARTICIPANT_CONFIRMED') {
      return {
        statusCode: 403,
        success: false,
        code: 'NOT_ELIGIBLE',
        message: 'Participant registration is not confirmed for this event.'
      };
    }

    if (registration.qrTokenRevoked) {
      return {
        statusCode: 403,
        success: false,
        code: 'TOKEN_REVOKED',
        message: 'This QR pass has been revoked.'
      };
    }

    const existing = await Attendance.findOne({
      eventId: event._id,
      $or: [
        { registrationId: registration._id },
        {
          normalizedEmail: registration.normalizedEmail,
          normalizedRollNumber: registration.normalizedRollNumber
        }
      ]
    });

    if (existing) {
      if (registration.attendanceStatus !== 'PRESENT') {
        registration.attendanceStatus = 'PRESENT';
        registration.checkedInAt = existing.attendedAt;
        await registration.save();
      }
      return {
        statusCode: 409,
        success: false,
        duplicate: true,
        code: 'ALREADY_ATTENDED',
        message: 'Attendance has already been recorded for this participant.',
        participant: {
          participantName: existing.participantName,
          rollNumber: existing.rollNumber,
          email: existing.email,
          eventName: event.title,
          attendedAt: existing.attendedAt,
          verifiedVia: existing.verifiedVia
        }
      };
    }

    let attendance;
    try {
      attendance = await Attendance.create({
        eventId: event._id,
        registrationId: registration._id,
        participantName: registration.participantName,
        email: registration.email,
        normalizedEmail: registration.normalizedEmail,
        rollNumber: registration.rollNumber,
        normalizedRollNumber: registration.normalizedRollNumber,
        verifiedVia: 'QR_SCAN',
        markedByAdminId: admin?._id || null,
        markedByAdminEmail: admin?.email || '',
        ipAddress: ipAddress || '',
        userAgent: userAgent || '',
        attendedAt: new Date()
      });
    } catch (err) {
      // Handle race-condition simultaneous duplicate scan atomically via Mongo unique index
      if (err.code === 11000) {
        const dupRecord = await Attendance.findOne({
          eventId: event._id,
          $or: [
            { registrationId: registration._id },
            {
              normalizedEmail: registration.normalizedEmail,
              normalizedRollNumber: registration.normalizedRollNumber
            }
          ]
        });
        return {
          statusCode: 409,
          success: false,
          duplicate: true,
          code: 'ALREADY_ATTENDED',
          message: 'Attendance has already been recorded for this participant.',
          participant: {
            participantName: dupRecord?.participantName || registration.participantName,
            rollNumber: dupRecord?.rollNumber || registration.rollNumber,
            email: dupRecord?.email || registration.email,
            eventName: event.title,
            attendedAt: dupRecord?.attendedAt || new Date(),
            verifiedVia: dupRecord?.verifiedVia || 'QR_SCAN'
          }
        };
      }
      throw err;
    }

    registration.attendanceStatus = 'PRESENT';
    registration.checkedInAt = attendance.attendedAt;
    await registration.save();

    const totalCount = await Attendance.countDocuments({ eventId: event._id });
    await Event.findByIdAndUpdate(event._id, { attendanceCount: totalCount });

    return {
      statusCode: 200,
      success: true,
      code: 'ATTENDANCE_MARKED',
      message: 'Attendance Marked Successfully',
      participant: {
        participantName: attendance.participantName,
        rollNumber: attendance.rollNumber,
        email: attendance.email,
        eventName: event.title,
        attendedAt: attendance.attendedAt,
        verifiedVia: attendance.verifiedVia
      }
    };
  },

  /**
   * Public: Verify shared event QR token and mark attendance
   */
  async verifyAndRecordAttendance({ eventId, token, participantName, email, rollNumber, ipAddress, userAgent }) {
    if (!eventId || !token || !participantName || !email || !rollNumber) {
      throw new Error('All fields are mandatory for attendance recording.');
    }

    if (!isValidEmail(email)) {
      throw new Error('A valid email address is required.');
    }

    const event = await Event.findById(eventId);
    if (!event) {
      throw new Error('Event not found.');
    }

    // Security check: Validate event QR token
    if (event.qrSecretToken !== token) {
      throw new Error('Invalid or expired attendance QR security token.');
    }

    const normEmail = normalizeEmail(email);
    const normRoll = normalizeRollNumber(rollNumber);

    // Prevent duplicate attendance
    const existing = await Attendance.findOne({
      eventId: event._id,
      normalizedEmail: normEmail,
      normalizedRollNumber: normRoll
    });

    if (existing) {
      throw new Error(`Attendance has already been recorded for ${normEmail} (${normRoll}) at this event.`);
    }

    const attendance = await Attendance.create({
      eventId: event._id,
      participantName: participantName.trim(),
      email: email.trim(),
      normalizedEmail: normEmail,
      rollNumber: rollNumber.trim(),
      normalizedRollNumber: normRoll,
      verifiedVia: 'QR_SCAN',
      ipAddress: ipAddress || '',
      userAgent: userAgent || '',
      attendedAt: new Date()
    });

    // Update attendance count
    const totalCount = await Attendance.countDocuments({ eventId: event._id });
    await Event.findByIdAndUpdate(event._id, { attendanceCount: totalCount });

    return {
      attendance,
      event: {
        id: event._id,
        title: event.title,
        eventDate: event.eventDate,
        venue: event.venue
      }
    };
  }
};
