import crypto from 'crypto';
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
   * Generates unpredictable continuation token (client keeps token, server keeps SHA-256 hash)
   */
  async initiateRegistration({ eventId, participantName, email, rollNumber }) {
    if (!eventId || !participantName || !email || !rollNumber) {
      throw new Error('Full Name, Email, and College Roll Number are mandatory.');
    }

    if (!isValidEmail(email)) {
      throw new Error('Invalid email address format.');
    }

    const event = await Event.findById(eventId);
    if (!event) {
      throw new Error('Selected event does not exist.');
    }

    if (event.registrationStatus === 'closed') {
      throw new Error('Registration for this event is currently closed.');
    }

    const normEmail = normalizeEmail(email);
    const normRoll = normalizeRollNumber(rollNumber);

    // Check for existing registration
    const existing = await EventRegistration.findOne({
      eventId: event._id,
      normalizedEmail: normEmail,
      normalizedRollNumber: normRoll
    });

    if (existing) {
      if (existing.registrationStatus === 'PARTICIPANT_CONFIRMED') {
        throw new Error(`You have already registered for this event.`);
      }
      // If already pending, refresh continuation session
      const continuationToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(continuationToken).digest('hex');
      existing.continuationTokenHash = tokenHash;
      existing.continuationExpiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry
      await existing.save();

      return {
        registrationId: existing._id,
        continuationToken,
        meetupUrl: event.meetupRegistrationUrl || 'https://www.meetup.com/aws-student-builder-group-aimt/',
        event: {
          id: event._id,
          title: event.title,
          eventDate: event.eventDate,
          venue: event.venue
        }
      };
    }

    // Generate continuation token & hash
    const continuationToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(continuationToken).digest('hex');

    const registration = await EventRegistration.create({
      eventId: event._id,
      participantName: participantName.trim(),
      email: email.trim(),
      normalizedEmail: normEmail,
      rollNumber: rollNumber.trim(),
      normalizedRollNumber: normRoll,
      registrationStatus: 'PENDING_MEETUP_CONFIRMATION',
      continuationTokenHash: tokenHash,
      continuationExpiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1 hour expiry
    });

    return {
      registrationId: registration._id,
      continuationToken,
      meetupUrl: event.meetupRegistrationUrl || 'https://www.meetup.com/aws-student-builder-group-aimt/',
      event: {
        id: event._id,
        title: event.title,
        eventDate: event.eventDate,
        venue: event.venue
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

    const registration = await EventRegistration.findById(registrationId).populate('eventId', 'title eventDate startTime venue');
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
        registration,
        pass: qrAttendanceService.formatParticipantPass(registration, registration.eventId)
      };
    }

    // Check expiry only for unconfirmed pending registrations
    if (new Date() > registration.continuationExpiresAt) {
      throw new Error('Registration session has expired. Please initiate registration again.');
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
      registration,
      pass: qrAttendanceService.formatParticipantPass(registration, registration.eventId)
    };
  }
};
