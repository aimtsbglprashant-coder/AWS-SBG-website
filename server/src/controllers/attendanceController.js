import mongoose from 'mongoose';
import { qrAttendanceService } from '../services/qrAttendanceService.js';
import { Attendance } from '../models/Attendance.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { Event } from '../models/Event.js';
import { logActivity } from '../services/activityLogger.js';
import { responseCache } from '../utils/responseCache.js';

const escapeCsvCell = (value) => {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
};

export const attendanceController = {
  /**
   * Public: Verify and record attendance via scanned shared event QR
   */
  async verifyQR(req, res) {
    try {
      const { eventId, token, participantName, email, rollNumber } = req.body;

      const result = await qrAttendanceService.verifyAndRecordAttendance({
        eventId,
        token,
        participantName,
        email,
        rollNumber,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });

      await logActivity({
        action: 'ATTENDANCE_QR_VERIFIED',
        details: { eventId, participantName, email, rollNumber },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });

      responseCache.invalidateByPrefix('stats:', 'home:', 'events:');

      return res.status(200).json({
        success: true,
        message: `Attendance verified successfully for ${result.attendance.participantName}!`,
        attendance: result.attendance,
        event: result.event
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }
  },

  /**
   * Admin: Verify participant QR pass via camera scanner and mark attendance
   */
  async adminScanPass(req, res) {
    try {
      const { eventId, qrToken } = req.body;

      const result = await qrAttendanceService.verifyParticipantPassScan({
        eventId,
        qrToken,
        admin: req.admin,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });

      if (result.success) {
        responseCache.invalidateByPrefix('stats:', 'home:', 'events:');
        await logActivity({
          action: 'ATTENDANCE_PASS_SCANNED',
          details: {
            eventId,
            participantName: result.participant?.participantName,
            rollNumber: result.participant?.rollNumber
          },
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
          performedBy: req.admin._id
        });
      }

      return res.status(result.statusCode || 200).json({
        success: result.success,
        duplicate: Boolean(result.duplicate),
        code: result.code,
        message: result.message,
        participant: result.participant || null
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Failed to process QR pass verification.'
      });
    }
  },

  /**
   * Admin: Combined attendance overview with stats, search, filter, sort, and pagination
   */
  async adminGetOverview(req, res) {
    try {
      const {
        eventId,
        search = '',
        status = 'ALL',
        sort = 'checkin_desc',
        page = 1,
        limit = 50
      } = req.query;

      if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
        return res.status(400).json({ success: false, message: 'A valid event ID is required.' });
      }

      const event = await Event.findById(eventId).select('title eventDate venue').lean();
      if (!event) {
        return res.status(404).json({ success: false, message: 'Event not found.' });
      }

      const [registrations, attendances] = await Promise.all([
        EventRegistration.find({
          eventId,
          registrationStatus: 'PARTICIPANT_CONFIRMED'
        })
          .select('-continuationTokenHash -attendanceTokenHash -attendanceQrDataUrl')
          .lean(),
        Attendance.find({ eventId }).lean()
      ]);

      const attendanceByKey = new Map();
      const matchedAttendanceIds = new Set();

      for (const att of attendances) {
        if (att.registrationId) {
          attendanceByKey.set(`reg:${att.registrationId}`, att);
        }
        attendanceByKey.set(`id:${att.normalizedEmail}|${att.normalizedRollNumber}`, att);
      }

      const combined = [];

      for (const reg of registrations) {
        const matched =
          attendanceByKey.get(`reg:${reg._id}`) ||
          attendanceByKey.get(`id:${reg.normalizedEmail}|${reg.normalizedRollNumber}`) ||
          null;

        if (matched) matchedAttendanceIds.add(String(matched._id));

        combined.push({
          _id: matched?._id || reg._id,
          registrationId: reg._id,
          eventId,
          eventName: event.title,
          participantName: reg.participantName,
          rollNumber: reg.rollNumber,
          email: reg.email,
          registrationStatus: reg.registrationStatus,
          attendanceStatus: matched ? 'PRESENT' : 'ABSENT',
          verifiedVia: matched?.verifiedVia || null,
          attendedAt: matched?.attendedAt || null,
          confirmedAt: reg.confirmedAt || reg.createdAt
        });
      }

      // Include walk-in / manual attendees without an EventRegistration document
      for (const att of attendances) {
        if (!matchedAttendanceIds.has(String(att._id))) {
          combined.push({
            _id: att._id,
            registrationId: att.registrationId || null,
            eventId,
            eventName: event.title,
            participantName: att.participantName,
            rollNumber: att.rollNumber,
            email: att.email,
            registrationStatus: 'WALK_IN',
            attendanceStatus: 'PRESENT',
            verifiedVia: att.verifiedVia || 'ADMIN_MANUAL',
            attendedAt: att.attendedAt,
            confirmedAt: att.attendedAt
          });
        }
      }

      const totalRegistered = registrations.length;
      const confirmedAttended = combined.filter(
        (r) => r.registrationStatus === 'PARTICIPANT_CONFIRMED' && r.attendanceStatus === 'PRESENT'
      ).length;
      const totalAttended = attendances.length;
      const totalAbsent = Math.max(0, totalRegistered - confirmedAttended);
      const attendancePercentage =
        totalRegistered > 0 ? Math.min(100, Math.round((confirmedAttended / totalRegistered) * 100)) : 0;

      let filtered = combined;
      if (status && status !== 'ALL') {
        filtered = filtered.filter((r) => r.attendanceStatus === status.toUpperCase());
      }

      const searchTerm = search.trim().toLowerCase();
      if (searchTerm) {
        filtered = filtered.filter(
          (r) =>
            (r.participantName || '').toLowerCase().includes(searchTerm) ||
            (r.rollNumber || '').toLowerCase().includes(searchTerm) ||
            (r.email || '').toLowerCase().includes(searchTerm)
        );
      }

      filtered.sort((a, b) => {
        if (sort === 'name_asc') {
          return (a.participantName || '').localeCompare(b.participantName || '');
        }
        if (sort === 'checkin_asc') {
          if (!a.attendedAt && !b.attendedAt) return 0;
          if (!a.attendedAt) return 1;
          if (!b.attendedAt) return -1;
          return new Date(a.attendedAt) - new Date(b.attendedAt);
        }
        // Default: checkin_desc (present newest first, then absent by name)
        if (!a.attendedAt && !b.attendedAt) {
          return (a.participantName || '').localeCompare(b.participantName || '');
        }
        if (!a.attendedAt) return 1;
        if (!b.attendedAt) return -1;
        return new Date(b.attendedAt) - new Date(a.attendedAt);
      });

      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
      const totalFiltered = filtered.length;
      const start = (pageNum - 1) * limitNum;
      const paginated = filtered.slice(start, start + limitNum);

      return res.status(200).json({
        success: true,
        event,
        stats: {
          totalRegistered,
          totalAttended,
          totalAbsent,
          attendancePercentage
        },
        records: paginated,
        pagination: {
          total: totalFiltered,
          page: pageNum,
          pages: Math.max(1, Math.ceil(totalFiltered / limitNum)),
          limit: limitNum
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: List attendance records (supports query eventId or param eventId)
   */
  async adminListAttendance(req, res) {
    try {
      const eventId = req.params.eventId || req.query.eventId;
      const { search, page = 1, limit = 50 } = req.query;
      const query = {};

      if (eventId) query.eventId = eventId;
      if (search && search.trim() !== '') {
        const regex = new RegExp(search.trim(), 'i');
        query.$or = [{ participantName: regex }, { email: regex }, { rollNumber: regex }];
      }

      const pageNum = parseInt(page, 10);
      const limitNum = parseInt(limit, 10);
      const skip = (pageNum - 1) * limitNum;

      const [attendanceRecords, total] = await Promise.all([
        Attendance.find(query)
          .populate('eventId', 'title eventDate venue')
          .sort({ attendedAt: -1 })
          .skip(skip)
          .limit(limitNum)
          .lean(),
        Attendance.countDocuments(query)
      ]);

      return res.status(200).json({
        success: true,
        attendanceRecords,
        attendance: attendanceRecords,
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
   * Admin: Manually mark attendance
   */
  async adminManualMark(req, res) {
    try {
      const eventId = req.params.eventId || req.body.eventId;
      const { participantName, email, rollNumber } = req.body;

      if (!eventId || !participantName || !email || !rollNumber) {
        return res.status(400).json({ success: false, message: 'Event ID, name, email, and roll number are required.' });
      }

      const normEmail = email.trim().toLowerCase();
      const normRoll = rollNumber.trim().toUpperCase();

      const existing = await Attendance.findOne({
        eventId,
        normalizedEmail: normEmail,
        normalizedRollNumber: normRoll
      });

      if (existing) {
        return res.status(400).json({
          success: false,
          message: `Attendance is already recorded for ${normEmail} (${normRoll}).`
        });
      }

      const matchingReg = await EventRegistration.findOne({
        eventId,
        normalizedEmail: normEmail,
        normalizedRollNumber: normRoll,
        registrationStatus: 'PARTICIPANT_CONFIRMED'
      });

      const attendance = await Attendance.create({
        eventId,
        registrationId: matchingReg?._id || undefined,
        participantName: participantName.trim(),
        email: email.trim(),
        normalizedEmail: normEmail,
        rollNumber: rollNumber.trim(),
        normalizedRollNumber: normRoll,
        verifiedVia: 'ADMIN_MANUAL',
        markedByAdminId: req.admin?._id || null,
        markedByAdminEmail: req.admin?.email || '',
        attendedAt: new Date()
      });

      if (matchingReg) {
        matchingReg.attendanceStatus = 'PRESENT';
        matchingReg.checkedInAt = attendance.attendedAt;
        await matchingReg.save();
      }

      const count = await Attendance.countDocuments({ eventId });
      await Event.findByIdAndUpdate(eventId, { attendanceCount: count });

      await logActivity({
        action: 'ATTENDANCE_MANUAL_MARKED',
        details: { eventId, participantName, email, rollNumber },
        performedBy: req.admin._id
      });

      responseCache.invalidateByPrefix('stats:', 'home:', 'events:');

      return res.status(201).json({
        success: true,
        message: 'Attendance recorded successfully.',
        attendance
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Export combined participant attendance roster to CSV (formula-injection safe)
   */
  async adminExportCSV(req, res) {
    try {
      const { eventId } = req.query;
      const query = eventId ? { eventId } : {};

      const [registrations, attendances] = await Promise.all([
        EventRegistration.find({
          ...query,
          registrationStatus: 'PARTICIPANT_CONFIRMED'
        })
          .select('-continuationTokenHash -attendanceTokenHash -attendanceQrDataUrl')
          .populate('eventId', 'title eventDate')
          .sort({ confirmedAt: -1 })
          .lean(),
        Attendance.find(query)
          .populate('eventId', 'title eventDate')
          .sort({ attendedAt: -1 })
          .lean()
      ]);

      const attendanceMap = new Map();
      const matchedAttIds = new Set();
      for (const a of attendances) {
        if (a.registrationId) attendanceMap.set(`reg:${a.registrationId}`, a);
        const evKey = a.eventId?._id || a.eventId;
        attendanceMap.set(`id:${evKey}|${a.normalizedEmail}|${a.normalizedRollNumber}`, a);
      }

      const rows = [];
      for (const reg of registrations) {
        const evId = reg.eventId?._id || reg.eventId;
        const matched =
          attendanceMap.get(`reg:${reg._id}`) ||
          attendanceMap.get(`id:${evId}|${reg.normalizedEmail}|${reg.normalizedRollNumber}`) ||
          null;
        if (matched) matchedAttIds.add(String(matched._id));

        rows.push({
          participantName: reg.participantName,
          rollNumber: reg.rollNumber,
          email: reg.email,
          eventName: reg.eventId?.title || '',
          registrationStatus: reg.registrationStatus,
          attendanceStatus: matched ? 'PRESENT' : 'ABSENT',
          verifiedVia: matched?.verifiedVia || '',
          attendedAt: matched?.attendedAt ? new Date(matched.attendedAt).toISOString() : ''
        });
      }

      for (const a of attendances) {
        if (!matchedAttIds.has(String(a._id))) {
          rows.push({
            participantName: a.participantName,
            rollNumber: a.rollNumber,
            email: a.email,
            eventName: a.eventId?.title || '',
            registrationStatus: 'WALK_IN',
            attendanceStatus: 'PRESENT',
            verifiedVia: a.verifiedVia || 'QR_SCAN',
            attendedAt: a.attendedAt ? new Date(a.attendedAt).toISOString() : ''
          });
        }
      }

      let csv = 'Participant Name,Roll Number,Email,Event Name,Registration Status,Attendance Status,Verification Method,Check-In Timestamp\n';
      for (const r of rows) {
        const line = [
          escapeCsvCell(r.participantName),
          escapeCsvCell(r.rollNumber),
          escapeCsvCell(r.email),
          escapeCsvCell(r.eventName),
          escapeCsvCell(r.registrationStatus),
          escapeCsvCell(r.attendanceStatus),
          escapeCsvCell(r.verifiedVia),
          escapeCsvCell(r.attendedAt)
        ];
        csv += line.join(',') + '\n';
      }

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="event_attendance_export.csv"');
      return res.send(csv);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};
