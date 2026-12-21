import crypto from 'crypto';
import { EventRegistration } from '../models/EventRegistration.js';
import { Attendance } from '../models/Attendance.js';
import { Refreshment } from '../models/Refreshment.js';
import { Admin } from '../models/Admin.js';

function extractToken(rawInput = '') {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.searchParams.get('token') || trimmed;
  } catch {
    return trimmed;
  }
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function resolveRegistrationFromInput({ qrToken, qrData, registrationId, eventId }) {
  const rawToken = extractToken(qrToken || qrData || '');
  let registration = null;

  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    registration = await EventRegistration.findOne({ attendanceTokenHash: tokenHash }).populate(
      'eventId',
      'title slug eventDate'
    );
    if (!registration) {
      return { errorCode: 'INVALID_QR', message: 'Invalid or unrecognized QR code.' };
    }
  } else if (registrationId) {
    registration = await EventRegistration.findById(registrationId).populate(
      'eventId',
      'title slug eventDate'
    );
  }

  if (!registration) {
    return { errorCode: 'NOT_FOUND', message: 'Registration not found.' };
  }

  if (eventId && String(registration.eventId?._id || registration.eventId) !== String(eventId)) {
    return { errorCode: 'INVALID_QR', message: 'QR belongs to a different event.' };
  }

  return { registration };
}

async function checkAttendancePresent(registration) {
  if (registration.attendanceStatus === 'PRESENT') return true;
  const att = await Attendance.findOne({
    $or: [
      { registrationId: registration._id },
      {
        eventId: registration.eventId?._id || registration.eventId,
        normalizedEmail: registration.normalizedEmail,
        normalizedRollNumber: registration.normalizedRollNumber
      }
    ]
  }).lean();
  return Boolean(att);
}

export const refreshmentService = {
  async verifyPass(payload) {
    const resolved = await resolveRegistrationFromInput(payload);
    if (resolved.errorCode) {
      return { eligible: false, statusCode: resolved.errorCode, message: resolved.message };
    }

    const { registration } = resolved;
    const regEventId = registration.eventId?._id || registration.eventId;

    let refreshment = await Refreshment.findOne({ registrationId: registration._id });
    if (!refreshment) {
      refreshment = await Refreshment.create({
        eventId: regEventId,
        registrationId: registration._id,
        refreshmentStatus: 'PENDING'
      });
    }

    const isApproved = registration.registrationStatus === 'PARTICIPANT_CONFIRMED';
    const isPresent = await checkAttendancePresent(registration);
    const isReceived = refreshment.refreshmentStatus === 'RECEIVED';

    let eligibility = 'ELIGIBLE';
    let message = 'ELIGIBLE – Allow Distribution';

    if (!isApproved) {
      eligibility = 'NOT_APPROVED';
      message = 'NOT APPROVED';
    } else if (!isPresent) {
      eligibility = 'ATTENDANCE_REQUIRED';
      message = 'NOT ELIGIBLE – ATTENDANCE REQUIRED';
    } else if (isReceived) {
      eligibility = 'ALREADY_RECEIVED';
      message = 'ALREADY RECEIVED – DUPLICATE REQUEST BLOCKED';
    }

    return {
      eligible: eligibility === 'ELIGIBLE',
      statusCode: eligibility,
      message,
      participant: {
        registrationId: registration._id,
        eventId: regEventId,
        eventTitle: registration.eventId?.title || '',
        participantName: registration.participantName || registration.fullName || '',
        rollNumber: registration.rollNumber || '',
        email: registration.email || '',
        approvalStatus: registration.registrationStatus,
        attendanceStatus: isPresent ? 'PRESENT' : 'ABSENT',
        refreshmentStatus: refreshment.refreshmentStatus,
        receivedAt: refreshment.receivedAt,
        verifiedBy: refreshment.verifiedBy,
        duplicateAttempts: refreshment.duplicateAttempts
      }
    };
  },

  async confirmIssue(payload, adminId) {
    const resolved = await resolveRegistrationFromInput(payload);
    if (resolved.errorCode) {
      return { ok: false, statusCode: resolved.errorCode, message: resolved.message };
    }

    const { registration } = resolved;
    const regEventId = registration.eventId?._id || registration.eventId;

    if (registration.registrationStatus !== 'PARTICIPANT_CONFIRMED') {
      return { ok: false, statusCode: 'NOT_APPROVED', message: 'NOT APPROVED' };
    }

    const isPresent = await checkAttendancePresent(registration);
    if (!isPresent) {
      return {
        ok: false,
        statusCode: 'ATTENDANCE_REQUIRED',
        message: 'NOT ELIGIBLE – ATTENDANCE REQUIRED'
      };
    }

    await Refreshment.updateOne(
      { registrationId: registration._id },
      { $setOnInsert: { eventId: regEventId, refreshmentStatus: 'PENDING' } },
      { upsert: true }
    );

    const now = new Date();
    const updated = await Refreshment.findOneAndUpdate(
      { registrationId: registration._id, refreshmentStatus: 'PENDING' },
      {
        $set: {
          refreshmentStatus: 'RECEIVED',
          receivedAt: now,
          verifiedBy: adminId
        },
        $push: {
          auditLogs: {
            action: 'ISSUED',
            adminId,
            reason: 'Confirmed at refreshment counter',
            at: now
          }
        }
      },
      { new: true }
    );

    if (!updated) {
      const blocked = await Refreshment.findOneAndUpdate(
        { registrationId: registration._id },
        {
          $inc: { duplicateAttempts: 1 },
          $push: {
            auditLogs: {
              action: 'DUPLICATE_BLOCKED',
              adminId,
              reason: 'Duplicate refreshment scan blocked',
              at: now
            }
          }
        },
        { new: true }
      );

      return {
        ok: false,
        statusCode: 'ALREADY_RECEIVED',
        message: 'REFRESHMENT ALREADY RECEIVED – DUPLICATE REQUEST BLOCKED.',
        refreshment: blocked
      };
    }

    return {
      ok: true,
      statusCode: 'RECEIVED',
      message: 'REFRESHMENT SUCCESSFULLY ISSUED',
      participant: {
        registrationId: registration._id,
        participantName: registration.participantName || registration.fullName || '',
        rollNumber: registration.rollNumber || '',
        refreshmentStatus: updated.refreshmentStatus,
        receivedAt: updated.receivedAt,
        verifiedBy: updated.verifiedBy
      }
    };
  },

  async getSummary(eventId) {
    const regFilter = eventId
      ? { eventId, registrationStatus: 'PARTICIPANT_CONFIRMED' }
      : { registrationStatus: 'PARTICIPANT_CONFIRMED' };

    const [approvedRegs, attendanceCount, refreshments] = await Promise.all([
      EventRegistration.find(regFilter).select('_id attendanceStatus').lean(),
      Attendance.countDocuments(eventId ? { eventId } : {}),
      Refreshment.find(eventId ? { eventId } : {}).lean()
    ]);

    const approvedCount = approvedRegs.length;
    const attendedCount = Math.max(
      approvedRegs.filter((r) => r.attendanceStatus === 'PRESENT').length,
      attendanceCount
    );
    const receivedCount = refreshments.filter((r) => r.refreshmentStatus === 'RECEIVED').length;
    const duplicateAttempts = refreshments.reduce((sum, r) => sum + (r.duplicateAttempts || 0), 0);

    const eligibleCount = attendedCount > 0 ? attendedCount : approvedCount;
    const pendingCount = Math.max(eligibleCount - receivedCount, 0);

    return {
      approvedCount,
      attendedCount,
      eligibleCount,
      distributedCount: receivedCount,
      pendingCount,
      duplicateAttempts
    };
  },

  async getHistory(eventId) {
    const filter = eventId
      ? { eventId, refreshmentStatus: 'RECEIVED' }
      : { refreshmentStatus: 'RECEIVED' };

    const rows = await Refreshment.find(filter)
      .sort({ receivedAt: -1 })
      .limit(200)
      .populate('registrationId', 'participantName fullName rollNumber email')
      .lean();

    const adminIds = [
      ...new Set(
        rows
          .map((r) => r.verifiedBy)
          .filter(Boolean)
          .map((id) => String(id))
      )
    ];

    const admins = adminIds.length
      ? await Admin.find({ _id: { $in: adminIds } }).select('name fullName email').lean()
      : [];

    const adminMap = new Map(
      admins.map((a) => [String(a._id), a.name || a.fullName || a.email || 'Admin'])
    );

    return rows.map((r) => ({
      id: r._id,
      registrationId: r.registrationId?._id || r.registrationId,
      participantName: r.registrationId?.participantName || r.registrationId?.fullName || 'Unknown',
      rollNumber: r.registrationId?.rollNumber || '',
      status: r.refreshmentStatus,
      receivedAt: r.receivedAt,
      verifiedBy: r.verifiedBy ? adminMap.get(String(r.verifiedBy)) || String(r.verifiedBy) : '',
      duplicateAttempts: r.duplicateAttempts || 0
    }));
  },

  async overrideStatus({ registrationId, status, reason }, adminId) {
    if (!['PENDING', 'RECEIVED'].includes(status)) {
      throw new Error('Invalid refreshment status.');
    }
    if (!String(reason || '').trim()) {
      throw new Error('Override reason is required.');
    }

    const now = new Date();
    const updated = await Refreshment.findOneAndUpdate(
      { registrationId },
      {
        $set: {
          refreshmentStatus: status,
          receivedAt: status === 'RECEIVED' ? now : null,
          verifiedBy: status === 'RECEIVED' ? adminId : null
        },
        $push: {
          auditLogs: { action: 'ADMIN_OVERRIDE', adminId, reason: reason.trim(), at: now }
        }
      },
      { new: true }
    );
    return updated;
  }
};