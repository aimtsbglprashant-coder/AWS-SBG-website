import crypto from 'crypto';
import mongoose from 'mongoose';
import { Event } from '../models/Event.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { qrAttendanceService } from './qrAttendanceService.js';
import {
  normalizeEmail,
  normalizeRollNumber,
  isValidEmail
} from '../validators/index.js';

export const registrationService = {
  /**
   * STEP 1: Preliminary Registration
   * Collects standard (Option A) or extended academic (Option B) participant details,
   * then generates unpredictable continuation token (client keeps token, server keeps SHA-256 hash)
   */
  async initiateRegistration({
    eventId,
    participantName,
    email,
    phone = '',
    rollNumber,
    department = '',
    branch = '',
    year = '',
    section = ''
  }) {
    const cleanName = String(participantName || '').trim();
    const cleanEmail = String(email || '').trim();
    const cleanPhone = String(phone || '').replace(/\D/g, '').trim();
    const cleanRoll = String(rollNumber || '').replace(/\D/g, '').trim();

    if (!eventId || !cleanName || !cleanEmail || !cleanRoll) {
      throw new Error('Full Name, Email, and College Roll Number are mandatory.');
    }

    if (!isValidEmail(cleanEmail)) {
      throw new Error('Invalid email address format.');
    }

    if (!/^\d{10}$/.test(cleanPhone)) {
      throw new Error('Phone number must be a valid 10-digit number.');
    }

    if (!/^\d{13}$/.test(cleanRoll)) {
      throw new Error('College roll number must be exactly 13 digits.');
    }

    const event = await Event.findById(eventId);
    if (!event) {
      throw new Error('Selected event does not exist.');
    }

    if (event.registrationStatus === 'closed') {
      throw new Error('Registration for this event is currently closed.');
    }

    const isApprovalRequired = event.registrationMode === 'approval_required';
    const cleanDept = String(department || '').trim();
    const cleanBranch = String(branch || '').trim();
    const cleanYear = String(year || '').trim();
    const cleanSection = String(section || '').trim().toUpperCase();

    if (isApprovalRequired && (!cleanDept || !cleanBranch || !cleanYear || !cleanSection)) {
      throw new Error(
        'Course, Branch, Year, and Section are required for events subject to admin approval.'
      );
    }

    if (cleanSection && !/^[A-Z]$/.test(cleanSection)) {
      throw new Error('Section must be a single letter (A-Z).');
    }

    const normEmail = normalizeEmail(cleanEmail);
    const normRoll = normalizeRollNumber(cleanRoll);

    // Check for existing registration by email OR roll number (matches Atlas unique indexes)
    const existing = await EventRegistration.findOne({
      eventId: event._id,
      $or: [
        { normalizedEmail: normEmail },
        { normalizedRollNumber: normRoll }
      ]
    });

    if (existing) {
      const identityMatched =
        existing.normalizedEmail === normEmail &&
        existing.normalizedRollNumber === normRoll;

      const buildConflictError = (message, code) => {
        const err = new Error(message);
        err.statusCode = 400;
        err.code = code;
        err.registrationStatus = existing.registrationStatus;
        err.identityMatched = identityMatched;
        return err;
      };

      if (existing.registrationStatus === 'PARTICIPANT_CONFIRMED') {
        throw buildConflictError(
          identityMatched
            ? 'You have already registered and been confirmed for this event.'
            : 'A confirmed registration with this email or roll number already exists for this event.',
          'ALREADY_CONFIRMED'
        );
      }
      if (existing.registrationStatus === 'PENDING_ADMIN_APPROVAL') {
        throw buildConflictError(
          identityMatched
            ? 'Your registration has already been submitted and is pending admin approval.'
            : 'An application with this email or roll number is already pending admin approval for this event.',
          'ALREADY_PENDING_APPROVAL'
        );
      }
      if (existing.registrationStatus === 'REJECTED') {
        throw buildConflictError(
          'Your registration application for this event was declined.',
          'ALREADY_REJECTED'
        );
      }
      if (existing.registrationStatus === 'CANCELLED') {
        throw buildConflictError(
          'A previous registration with this email or roll number was cancelled. Contact organizers to restore it.',
          'REGISTRATION_CANCELLED'
        );
      }
      if (!identityMatched) {
        throw buildConflictError(
          'An ongoing registration already uses this email or roll number. Enter the matching pair to continue.',
          'IDENTITY_MISMATCH'
        );
      }

      // If still pending Meetup confirmation, refresh details & continuation session
      const continuationToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(continuationToken).digest('hex');
      existing.participantName = cleanName;
      if (cleanPhone) existing.phone = cleanPhone;
      if (cleanDept) existing.department = cleanDept;
      if (cleanBranch) existing.branch = cleanBranch;
      if (cleanYear) existing.year = cleanYear;
      if (cleanSection) existing.section = cleanSection;
      existing.continuationTokenHash = tokenHash;
      existing.continuationExpiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry
      await existing.save();

      return {
        registrationId: existing._id,
        continuationToken,
        registrationMode: event.registrationMode || 'open',
        meetupUrl: event.meetupRegistrationUrl || 'https://www.meetup.com/aws-student-builder-group-aimt/',
        event: {
          id: event._id,
          title: event.title,
          eventDate: event.eventDate,
          venue: event.venue,
          registrationMode: event.registrationMode || 'open'
        }
      };
    }

    // Generate continuation token & hash
    const continuationToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(continuationToken).digest('hex');

    const registration = await EventRegistration.create({
      eventId: event._id,
      participantName: cleanName,
      email: cleanEmail,
      normalizedEmail: normEmail,
      phone: cleanPhone,
      rollNumber: cleanRoll,
      normalizedRollNumber: normRoll,
      department: cleanDept,
      branch: cleanBranch,
      year: cleanYear,
      section: cleanSection,
      registrationStatus: 'PENDING_MEETUP_CONFIRMATION',
      continuationTokenHash: tokenHash,
      continuationExpiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1 hour expiry
    });

    return {
      registrationId: registration._id,
      continuationToken,
      registrationMode: event.registrationMode || 'open',
      meetupUrl: event.meetupRegistrationUrl || 'https://www.meetup.com/aws-student-builder-group-aimt/',
      event: {
        id: event._id,
        title: event.title,
        eventDate: event.eventDate,
        venue: event.venue,
        registrationMode: event.registrationMode || 'open'
      }
    };
  },

  /**
   * STEP 4: Confirm Registration with Meetup Self-Declaration Checkbox
   */
  async confirmRegistration({ registrationId, continuationToken, meetupConfirmed }) {
    if (!registrationId || !continuationToken) {
      throw new Error('Registration session details are required.');
    }

    if (!meetupConfirmed) {
      throw new Error('You must confirm that you completed registration on the AWS Meetup event page.');
    }

    const registration = await EventRegistration.findById(registrationId).populate(
      'eventId',
      'title eventDate startTime venue registrationMode'
    );
    if (!registration) {
      throw new Error('Pending registration session not found.');
    }

    // Verify continuation token
    const tokenHash = crypto.createHash('sha256').update(continuationToken).digest('hex');
    if (registration.continuationTokenHash !== tokenHash) {
      throw new Error('Security Error: Invalid or tampered continuation token.');
    }

    // Check if already confirmed (idempotent pass return without regenerating token)
    if (registration.registrationStatus === 'PARTICIPANT_CONFIRMED') {
      await qrAttendanceService.ensureRegistrationPass(registration);
      return {
        alreadyConfirmed: true,
        pendingApproval: false,
        registration,
        pass: qrAttendanceService.formatParticipantPass(registration, registration.eventId)
      };
    }

    if (registration.registrationStatus === 'PENDING_ADMIN_APPROVAL') {
      return {
        alreadyPendingApproval: true,
        pendingApproval: true,
        registration,
        pass: null
      };
    }

    if (registration.registrationStatus === 'REJECTED') {
      throw new Error('This registration application was declined by the organizers.');
    }

    // Check expiry only for unconfirmed pending registrations
    if (new Date() > registration.continuationExpiresAt) {
      throw new Error('Registration session has expired. Please initiate registration again.');
    }

    const isApprovalRequired = registration.eventId?.registrationMode === 'approval_required';

    if (isApprovalRequired) {
      registration.registrationStatus = 'PENDING_ADMIN_APPROVAL';
      registration.confirmedAt = new Date();
      await registration.save();

      return {
        success: true,
        pendingApproval: true,
        registration,
        pass: null
      };
    }

    registration.registrationStatus = 'PARTICIPANT_CONFIRMED';
    registration.confirmedAt = new Date();
    await qrAttendanceService.ensureRegistrationPass(registration);

    // Increment event registration count
    const totalCount = await EventRegistration.countDocuments({
      eventId: registration.eventId._id,
      registrationStatus: 'PARTICIPANT_CONFIRMED'
    });
    await Event.findByIdAndUpdate(registration.eventId._id, { registrationCount: totalCount });

    return {
      success: true,
      pendingApproval: false,
      registration,
      pass: qrAttendanceService.formatParticipantPass(registration, registration.eventId)
    };
  },

  /**
   * Admin: Approve a registration atomically and automatically issue a unique QR attendance pass
   */
  async approveRegistration({ registrationId, adminId }) {
    if (!registrationId || !mongoose.Types.ObjectId.isValid(registrationId)) {
      const err = new Error('Invalid registration ID.');
      err.statusCode = 400;
      throw err;
    }

    const existing = await EventRegistration.findById(registrationId);
    if (!existing) {
      const err = new Error('Registration not found');
      err.statusCode = 404;
      throw err;
    }

    const hasExistingPass = Boolean(existing.attendanceTokenHash && existing.attendanceQrDataUrl);
    const now = new Date();
    let updated = null;

    if (hasExistingPass) {
      updated = await EventRegistration.findByIdAndUpdate(
        registrationId,
        {
          $set: {
            registrationStatus: 'PARTICIPANT_CONFIRMED',
            confirmedAt: existing.confirmedAt || now,
            reviewedAt: now,
            reviewedBy: adminId || null,
            qrTokenRevoked: false
          }
        },
        { new: true, runValidators: true }
      ).populate('eventId', 'title eventDate startTime venue registrationMode');
    } else {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const artifact = await qrAttendanceService.createPassTokenArtifact();
        try {
          updated = await EventRegistration.findByIdAndUpdate(
            registrationId,
            {
              $set: {
                registrationStatus: 'PARTICIPANT_CONFIRMED',
                confirmedAt: existing.confirmedAt || now,
                reviewedAt: now,
                reviewedBy: adminId || null,
                qrTokenRevoked: false,
                attendanceTokenHash: artifact.tokenHash,
                attendanceQrDataUrl: artifact.qrDataUrl,
                qrTokenIssuedAt: artifact.qrTokenIssuedAt
              }
            },
            { new: true, runValidators: true }
          ).populate('eventId', 'title eventDate startTime venue registrationMode');
          break;
        } catch (err) {
          if (err?.code === 11000 && err?.keyPattern?.attendanceTokenHash && attempt < 2) {
            continue;
          }
          throw err;
        }
      }
    }

    if (!updated || updated.registrationStatus !== 'PARTICIPANT_CONFIRMED') {
      throw new Error('Failed to persist registration approval in database.');
    }

    const eventObjId = updated.eventId?._id || updated.eventId;
    const totalCount = await EventRegistration.countDocuments({
      eventId: eventObjId,
      registrationStatus: 'PARTICIPANT_CONFIRMED'
    });
    await Event.findByIdAndUpdate(eventObjId, { registrationCount: totalCount });

    return updated;
  },

  /**
   * Admin: Reject a registration application atomically and revoke any pass eligibility
   */
  async rejectRegistration({ registrationId, adminId }) {
    if (!registrationId || !mongoose.Types.ObjectId.isValid(registrationId)) {
      const err = new Error('Invalid registration ID.');
      err.statusCode = 400;
      throw err;
    }

    const updated = await EventRegistration.findByIdAndUpdate(
      registrationId,
      {
        $set: {
          registrationStatus: 'REJECTED',
          reviewedAt: new Date(),
          reviewedBy: adminId || null,
          qrTokenRevoked: true
        }
      },
      { new: true, runValidators: true }
    ).populate('eventId', 'title eventDate startTime venue registrationMode');

    if (!updated) {
      const err = new Error('Registration not found');
      err.statusCode = 404;
      throw err;
    }

    const eventObjId = updated.eventId?._id || updated.eventId;
    const totalCount = await EventRegistration.countDocuments({
      eventId: eventObjId,
      registrationStatus: 'PARTICIPANT_CONFIRMED'
    });
    await Event.findByIdAndUpdate(eventObjId, { registrationCount: totalCount });

    return updated;
  }
};
