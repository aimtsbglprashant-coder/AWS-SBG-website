import crypto from 'crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { DeskAccount } from '../models/DeskAccount.js';
import { Event } from '../models/Event.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { Attendance } from '../models/Attendance.js';
import { qrAttendanceService } from '../services/qrAttendanceService.js';
import { refreshmentService } from '../services/refreshmentService.js';
import { logActivity } from '../services/activityLogger.js';
import { responseCache } from '../utils/responseCache.js';
import {
  issueDeskSessionToken,
  setDeskAuthCookie,
  clearDeskAuthCookie,
  DESK_JWT_EXPIRES_IN
} from '../middleware/deskAuth.js';
import {
  getClientIp,
  getDeviceLockKey,
  getDeviceLockState,
  recordFailedLoginAttempt,
  clearDeviceLockState,
  buildLockResponse,
  registerPortalSession,
  removePortalSession
} from '../middleware/rateLimiter.js';

const PASS_TOKEN_PREFIX = 'sbg_pass_';
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6Q4V0gJ0e4c8P0R6S2tF8jL3Y5X9e1a';
const DESK_SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const DESK_SESSION_COOKIE = 'aws_sbg_desk_sid';

const isSessionSlotFull = (registrationResult) => {
  if (registrationResult === false) return true;
  if (registrationResult && typeof registrationResult === 'object') {
    if (registrationResult.allowed === false || registrationResult.registered === false) {
      return true;
    }
  }
  return false;
};

const getBaseCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/'
});

const extractDeskSessionId = (req) => {
  const fromCookie = req.cookies?.[DESK_SESSION_COOKIE];
  if (typeof fromCookie === 'string' && fromCookie.trim()) return fromCookie.trim();
  const fromHeader = req.headers?.['x-desk-session-id'];
  if (typeof fromHeader === 'string' && fromHeader.trim()) return fromHeader.trim();
  const fromBody = req.body?.sessionId;
  if (typeof fromBody === 'string' && fromBody.trim()) return fromBody.trim();
  return null;
};

const setDeskSessionCookie = (res, sessionId) => {
  res.cookie(DESK_SESSION_COOKIE, sessionId, {
    ...getBaseCookieOptions(),
    maxAge: DESK_SESSION_TTL_MS
  });
};

const clearDeskSessionCookie = (res) => {
  res.clearCookie(DESK_SESSION_COOKIE, getBaseCookieOptions());
};

const extractPassToken = (rawInput) => {
  if (!rawInput || typeof rawInput !== 'string') return '';
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith(PASS_TOKEN_PREFIX)) return trimmed;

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

const hasEventScope = (desk) =>
  Array.isArray(desk?.allowedEventIds) && desk.allowedEventIds.length > 0;

const isEventAllowed = (desk, eventId) => {
  if (!hasEventScope(desk)) return true;
  if (!eventId) return false;
  return desk.allowedEventIds.some((id) => String(id) === String(eventId));
};

const sanitizeDeskUser = (desk) => ({
  id: desk._id,
  name: desk.name,
  email: desk.email,
  role: desk.role,
  allowedEventIds: Array.isArray(desk.allowedEventIds)
    ? desk.allowedEventIds.map((id) => String(id))
    : [],
  lastLoginAt: desk.lastLoginAt || null
});

const sanitizeAttendanceParticipant = (participant) => {
  if (!participant) return null;
  return {
    participantName: participant.participantName || '',
    eventName: participant.eventName || '',
    attendedAt: participant.attendedAt || null,
    verifiedVia: participant.verifiedVia || null
  };
};

const sanitizeRefreshmentParticipant = (participant) => {
  if (!participant) return null;
  return {
    registrationId: participant.registrationId || null,
    eventId: participant.eventId || null,
    eventTitle: participant.eventTitle || '',
    participantName: participant.participantName || '',
    approvalStatus: participant.approvalStatus || '',
    attendanceStatus: participant.attendanceStatus || '',
    refreshmentStatus: participant.refreshmentStatus || '',
    receivedAt: participant.receivedAt || null
  };
};

const safeLogDeskActivity = async (action, details, req) => {
  try {
    await logActivity({
      action,
      details: {
        deskAccountId: req.desk?._id ? String(req.desk._id) : null,
        deskEmail: req.desk?.email || '',
        deskName: req.desk?.name || '',
        ...details
      },
      ipAddress: getClientIp(req),
      userAgent: req.get('User-Agent')
    });
  } catch (err) {
    console.warn(`[DeskActivity] Failed to log ${action}:`, err?.message || err);
  }
};

export const deskController = {
  async login(req, res) {
    let claimedSessionId = null;

    try {
      const { email, password } = req.body || {};
      if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
        return res.status(400).json({
          success: false,
          message: 'Valid desk email and password are required.'
        });
      }

      const normalizedEmail = email.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid desk email address.'
        });
      }

      const nowMs = Date.now();
      const deviceLockKey = getDeviceLockKey(req);
      const deviceLock = await getDeviceLockState('desk', deviceLockKey, nowMs);

      if (deviceLock.lockUntilMs > nowMs) {
        const lockPayload = buildLockResponse(deviceLock.lockUntilMs, nowMs, 'Scan Desk');
        res.setHeader('Retry-After', String(lockPayload.retryAfterSeconds));
        return res.status(423).json(lockPayload);
      }

      const desk = await DeskAccount.findOne({ email: normalizedEmail });
      const isMatch = desk
        ? await desk.comparePassword(password)
        : await bcrypt.compare(password, DUMMY_BCRYPT_HASH).then(() => false);

      if (!desk || !isMatch) {
        const updatedLock = await recordFailedLoginAttempt('desk', req, nowMs);

        if (desk) {
          await safeLogDeskActivity(
            'DESK_LOGIN_FAILED',
            {
              deskAccountId: String(desk._id),
              deskEmail: desk.email,
              deskName: desk.name,
              deviceLockKey: updatedLock.deviceLockKey,
              failedAttempts: updatedLock.attempts,
              locked: updatedLock.lockUntilMs > nowMs
            },
            req
          );
        }

        if (updatedLock.lockUntilMs > nowMs) {
          const lockPayload = buildLockResponse(updatedLock.lockUntilMs, nowMs, 'Scan Desk');
          res.setHeader('Retry-After', String(lockPayload.retryAfterSeconds));
          return res.status(423).json(lockPayload);
        }

        return res.status(401).json({
          success: false,
          message: 'Invalid desk credentials. Access denied.'
        });
      }

      // Valid password clears this device's wrong-password counter even if disabled or slots are full
      await clearDeviceLockState('desk', deviceLockKey);

      if (!desk.isActive) {
        return res.status(403).json({
          success: false,
          message: 'This desk account is currently disabled.'
        });
      }

      // Atomic fixed-slot allocation (supports shared email up to max 15; no cooldown/lock on full)
      const sessionId = crypto.randomUUID();
      const sessionRegistration = await registerPortalSession('desk', sessionId, DESK_SESSION_TTL_MS);
      if (isSessionSlotFull(sessionRegistration)) {
        return res.status(409).json({
          success: false,
          code: 'MAX_SESSIONS_REACHED',
          message: 'Portal capacity is currently full. Try again after an active session ends.'
        });
      }

      claimedSessionId = sessionId;

      desk.lastLoginAt = new Date();
      desk.lastLoginIp = getClientIp(req);
      await desk.save();

      const token = issueDeskSessionToken(desk);
      setDeskAuthCookie(res, token);
      setDeskSessionCookie(res, sessionId);

      req.desk = desk;
      void safeLogDeskActivity('DESK_LOGIN', { deviceLockKey }, req);

      return res.status(200).json({
        success: true,
        message: 'Desk authentication successful.',
        token,
        sessionId,
        expiresIn: DESK_JWT_EXPIRES_IN,
        desk: sanitizeDeskUser(desk)
      });
    } catch (error) {
      if (claimedSessionId) {
        await removePortalSession('desk', claimedSessionId);
      }
      console.error('[Desk Login] Error:', error);
      return res.status(500).json({
        success: false,
        message: 'Authentication error occurred.'
      });
    }
  },

  async logout(req, res) {
    try {
      // Release only this device's exact slot immediately (do not bump tokenVersion so shared-email operators stay logged in)
      const sessionId = extractDeskSessionId(req);
      if (sessionId) {
        await removePortalSession('desk', sessionId);
      }

      if (req.desk) {
        await safeLogDeskActivity('DESK_LOGOUT', {}, req);
      }

      clearDeskAuthCookie(res);
      clearDeskSessionCookie(res);
      return res.status(200).json({
        success: true,
        message: 'Signed out from scan desk.'
      });
    } catch {
      clearDeskAuthCookie(res);
      clearDeskSessionCookie(res);
      return res.status(500).json({
        success: false,
        message: 'Logout failed.'
      });
    }
  },

  async getMe(req, res) {
    return res.status(200).json({
      success: true,
      desk: sanitizeDeskUser(req.desk)
    });
  },

  async listEvents(req, res) {
    try {
      const filter = hasEventScope(req.desk)
        ? { _id: { $in: req.desk.allowedEventIds } }
        : {};

      const events = await Event.find(filter)
        .select('title eventDate startTime endTime venue eventMode publicationStatus')
        .sort({ eventDate: -1 })
        .lean();

      return res.status(200).json({
        success: true,
        events
      });
    } catch {
      return res.status(500).json({
        success: false,
        message: 'Failed to load events.'
      });
    }
  },

  async scanAttendance(req, res) {
    try {
      const { eventId, qrToken } = req.body || {};

      if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_EVENT',
          message: 'A valid event must be selected.'
        });
      }

      if (!isEventAllowed(req.desk, eventId)) {
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_EVENT',
          message: 'You are not assigned to scan passes for this event.'
        });
      }

      const normalizedToken = extractPassToken(qrToken);
      const result = await qrAttendanceService.verifyParticipantPassScan({
        eventId,
        qrToken: normalizedToken,
        admin: { _id: null, email: req.desk.email },
        ipAddress: getClientIp(req),
        userAgent: req.get('User-Agent')
      });

      const safeParticipant = sanitizeAttendanceParticipant(result.participant);

      if (result.success) {
        responseCache.invalidateByPrefix('stats:', 'home:', 'events:');
        await safeLogDeskActivity(
          'DESK_ATTENDANCE_SCANNED',
          {
            eventId: String(eventId),
            participantName: safeParticipant?.participantName || ''
          },
          req
        );
      }

      return res.status(result.statusCode || 200).json({
        success: result.success,
        duplicate: Boolean(result.duplicate),
        code: result.code,
        message: result.message,
        participant: safeParticipant
      });
    } catch {
      return res.status(500).json({
        success: false,
        message: 'Failed to process attendance QR verification.'
      });
    }
  },

  async getAttendanceOverview(req, res) {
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
        return res.status(400).json({
          success: false,
          message: 'A valid event ID is required.'
        });
      }

      if (!isEventAllowed(req.desk, eventId)) {
        return res.status(403).json({
          success: false,
          message: 'You are not assigned to view attendance for this event.'
        });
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
          .select('participantName normalizedEmail normalizedRollNumber registrationStatus confirmedAt createdAt')
          .lean(),
        Attendance.find({ eventId })
          .select('registrationId participantName normalizedEmail normalizedRollNumber verifiedVia attendedAt')
          .lean()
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
          registrationStatus: reg.registrationStatus,
          attendanceStatus: matched ? 'PRESENT' : 'ABSENT',
          verifiedVia: matched?.verifiedVia || null,
          attendedAt: matched?.attendedAt || null,
          confirmedAt: reg.confirmedAt || reg.createdAt
        });
      }

      for (const att of attendances) {
        if (!matchedAttendanceIds.has(String(att._id))) {
          combined.push({
            _id: att._id,
            registrationId: att.registrationId || null,
            eventId,
            eventName: event.title,
            participantName: att.participantName,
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
        totalRegistered > 0
          ? Math.min(100, Math.round((confirmedAttended / totalRegistered) * 100))
          : 0;

      let filtered = combined;
      if (status && status !== 'ALL') {
        filtered = filtered.filter((r) => r.attendanceStatus === String(status).toUpperCase());
      }

      // Privacy boundary: search strictly against participantName only
      const searchTerm = String(search || '').trim().toLowerCase();
      if (searchTerm) {
        filtered = filtered.filter((r) =>
          (r.participantName || '').toLowerCase().includes(searchTerm)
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
        if (!a.attendedAt && !b.attendedAt) {
          return (a.participantName || '').localeCompare(b.participantName || '');
        }
        if (!a.attendedAt) return 1;
        if (!b.attendedAt) return -1;
        return new Date(a.attendedAt) - new Date(b.attendedAt);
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
    } catch {
      return res.status(500).json({
        success: false,
        message: 'Failed to load attendance overview.'
      });
    }
  },

  async verifyRefreshment(req, res) {
    try {
      const { qrToken, qrData, eventId } = req.body || {};

      if (eventId && !mongoose.Types.ObjectId.isValid(eventId)) {
        return res.status(400).json({
          eligible: false,
          statusCode: 'INVALID_EVENT',
          message: 'A valid event ID is required.'
        });
      }

      if (hasEventScope(req.desk) && !eventId) {
        return res.status(400).json({
          eligible: false,
          statusCode: 'EVENT_REQUIRED',
          message: 'Please select your assigned event before scanning.'
        });
      }

      if (eventId && !isEventAllowed(req.desk, eventId)) {
        return res.status(403).json({
          eligible: false,
          statusCode: 'FORBIDDEN_EVENT',
          message: 'You are not assigned to verify refreshments for this event.'
        });
      }

      const normalizedToken = extractPassToken(qrToken || qrData || '');
      if (!normalizedToken) {
        return res.status(400).json({
          eligible: false,
          statusCode: 'INVALID_QR',
          message: 'Invalid or unrecognized QR code.'
        });
      }

      const result = await refreshmentService.verifyPass({
        qrToken: normalizedToken,
        eventId: eventId || undefined
      });

      if (result.participant?.eventId && !isEventAllowed(req.desk, result.participant.eventId)) {
        return res.status(403).json({
          eligible: false,
          statusCode: 'FORBIDDEN_EVENT',
          message: 'This pass belongs to an event outside your assigned desk scope.'
        });
      }

      const httpStatus =
        result.statusCode === 'INVALID_QR'
          ? 400
          : result.statusCode === 'NOT_FOUND'
            ? 404
            : 200;

      return res.status(httpStatus).json({
        eligible: Boolean(result.eligible),
        statusCode: result.statusCode,
        message: result.message,
        participant: sanitizeRefreshmentParticipant(result.participant)
      });
    } catch {
      return res.status(500).json({
        eligible: false,
        statusCode: 'VERIFICATION_ERROR',
        message: 'Failed to verify refreshment pass.'
      });
    }
  },

  async confirmRefreshment(req, res) {
    try {
      const { registrationId, qrToken, qrData, eventId } = req.body || {};

      if (eventId && !mongoose.Types.ObjectId.isValid(eventId)) {
        return res.status(400).json({
          ok: false,
          statusCode: 'INVALID_EVENT',
          message: 'A valid event ID is required.'
        });
      }

      if (hasEventScope(req.desk) && !eventId) {
        return res.status(400).json({
          ok: false,
          statusCode: 'EVENT_REQUIRED',
          message: 'Please select your assigned event before confirming distribution.'
        });
      }

      if (eventId && !isEventAllowed(req.desk, eventId)) {
        return res.status(403).json({
          ok: false,
          statusCode: 'FORBIDDEN_EVENT',
          message: 'You are not assigned to issue refreshments for this event.'
        });
      }

      const normalizedToken = extractPassToken(qrToken || qrData || '');
      if (!normalizedToken && (!registrationId || !mongoose.Types.ObjectId.isValid(registrationId))) {
        return res.status(400).json({
          ok: false,
          statusCode: 'INVALID_REQUEST',
          message: 'A valid registration pass or QR token is required.'
        });
      }

      const result = await refreshmentService.confirmIssue(
        {
          registrationId: registrationId || undefined,
          qrToken: normalizedToken || undefined,
          eventId: eventId || undefined
        },
        req.desk._id
      );

      if (result.ok) {
        await safeLogDeskActivity(
          'DESK_REFRESHMENT_ISSUED',
          {
            eventId: eventId ? String(eventId) : '',
            registrationId: String(result.participant?.registrationId || registrationId || ''),
            participantName: result.participant?.participantName || ''
          },
          req
        );
      } else if (result.statusCode === 'ALREADY_RECEIVED') {
        await safeLogDeskActivity(
          'DESK_REFRESHMENT_DUPLICATE_BLOCKED',
          {
            eventId: eventId ? String(eventId) : '',
            registrationId: String(registrationId || '')
          },
          req
        );
      }

      const httpStatus = result.ok
        ? 200
        : result.statusCode === 'ALREADY_RECEIVED'
          ? 409
          : result.statusCode === 'NOT_APPROVED' || result.statusCode === 'ATTENDANCE_REQUIRED'
            ? 403
            : result.statusCode === 'NOT_FOUND'
              ? 404
              : 400;

      // Never return result.refreshment (contains internal auditLogs) to desk clients
      return res.status(httpStatus).json({
        ok: Boolean(result.ok),
        eligible: false,
        statusCode: result.statusCode,
        message: result.message,
        participant: sanitizeRefreshmentParticipant(result.participant)
      });
    } catch {
      return res.status(500).json({
        ok: false,
        statusCode: 'CONFIRM_ERROR',
        message: 'Failed to confirm refreshment distribution.'
      });
    }
  },

  async getRefreshmentSummary(req, res) {
    try {
      const { eventId } = req.query;
      if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
        return res.status(400).json({
          success: false,
          message: 'A valid event ID is required.'
        });
      }

      if (!isEventAllowed(req.desk, eventId)) {
        return res.status(403).json({
          success: false,
          message: 'You are not assigned to view refreshments for this event.'
        });
      }

      const summary = await refreshmentService.getSummary(eventId);
      return res.status(200).json({
        success: true,
        data: summary
      });
    } catch {
      return res.status(500).json({
        success: false,
        message: 'Failed to load refreshment summary.'
      });
    }
  },

  async getRefreshmentHistory(req, res) {
    try {
      const { eventId } = req.query;
      if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
        return res.status(400).json({
          success: false,
          message: 'A valid event ID is required.'
        });
      }

      if (!isEventAllowed(req.desk, eventId)) {
        return res.status(403).json({
          success: false,
          message: 'You are not assigned to view refreshments for this event.'
        });
      }

      const rows = await refreshmentService.getHistory(eventId);

      // Resolve desk operator ObjectIds to display names and mask any admin emails/identities
      const possibleDeskIds = [
        ...new Set(
          rows
            .map((r) => String(r.verifiedBy || '').trim())
            .filter((val) => mongoose.Types.ObjectId.isValid(val))
        )
      ];

      const deskDocs = possibleDeskIds.length
        ? await DeskAccount.find({ _id: { $in: possibleDeskIds } }).select('name').lean()
        : [];
      const deskNameMap = new Map(deskDocs.map((d) => [String(d._id), d.name]));

      const sanitizedRows = rows.map((r) => {
        const rawVerifier = String(r.verifiedBy || '').trim();
        let verifierLabel = '-';
        if (deskNameMap.has(rawVerifier)) {
          verifierLabel = deskNameMap.get(rawVerifier);
        } else if (rawVerifier) {
          verifierLabel = 'Admin';
        }

        return {
          id: r.id,
          registrationId: r.registrationId,
          participantName: r.participantName,
          status: r.status,
          receivedAt: r.receivedAt,
          verifiedBy: verifierLabel,
          duplicateAttempts: r.duplicateAttempts || 0
        };
      });

      return res.status(200).json({
        success: true,
        data: sanitizedRows
      });
    } catch {
      return res.status(500).json({
        success: false,
        message: 'Failed to load refreshment history.'
      });
    }
  }
};