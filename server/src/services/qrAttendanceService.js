import QRCode from 'qrcode';
import crypto from 'crypto';
import { Event } from '../models/Event.js';
import { Attendance } from '../models/Attendance.js';
import {
  normalizeEmail,
  normalizeRollNumber,
  isValidEmail
} from '../validators/index.js';

export const qrAttendanceService = {
  /**
   * Generate QR Code data URL for an event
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
   * Verify QR token and mark attendance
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
