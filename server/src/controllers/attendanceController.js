import { qrAttendanceService } from '../services/qrAttendanceService.js';
import { Attendance } from '../models/Attendance.js';
import { Event } from '../models/Event.js';
import { logActivity } from '../services/activityLogger.js';

export const attendanceController = {
  /**
   * Public: Verify and record attendance via scanned QR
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
   * Admin: List attendance records
   */
  async adminListAttendance(req, res) {
    try {
      const { eventId, search, page = 1, limit = 50 } = req.query;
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
      const { eventId, participantName, email, rollNumber } = req.body;

      if (!eventId || !participantName || !email || !rollNumber) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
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

      const attendance = await Attendance.create({
        eventId,
        participantName: participantName.trim(),
        email: email.trim(),
        normalizedEmail: normEmail,
        rollNumber: rollNumber.trim(),
        normalizedRollNumber: normRoll,
        verifiedVia: 'ADMIN_MANUAL',
        attendedAt: new Date()
      });

      const count = await Attendance.countDocuments({ eventId });
      await Event.findByIdAndUpdate(eventId, { attendanceCount: count });

      await logActivity({
        action: 'ATTENDANCE_MANUAL_MARKED',
        details: { eventId, participantName, email, rollNumber },
        performedBy: req.admin._id
      });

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
   * Admin: Export attendance to CSV
   */
  async adminExportCSV(req, res) {
    try {
      const { eventId } = req.query;
      const query = eventId ? { eventId } : {};

      const records = await Attendance.find(query)
        .populate('eventId', 'title eventDate')
        .sort({ attendedAt: -1 })
        .lean();

      let csv = 'Participant Name,Email,Roll Number,Event,Verification Method,Timestamp\n';
      for (const a of records) {
        const row = [
          `"${(a.participantName || '').replace(/"/g, '""')}"`,
          `"${(a.email || '').replace(/"/g, '""')}"`,
          `"${(a.rollNumber || '').replace(/"/g, '""')}"`,
          `"${(a.eventId?.title || '').replace(/"/g, '""')}"`,
          a.verifiedVia || 'QR_SCAN',
          a.attendedAt ? new Date(a.attendedAt).toISOString() : ''
        ];
        csv += row.join(',') + '\n';
      }

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="event_attendance_export.csv"');
      return res.send(csv);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};
