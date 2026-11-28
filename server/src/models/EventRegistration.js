import mongoose from 'mongoose';

/**
 * Event Registration Model supporting Two-Step External AWS Meetup Workflow
 */
const eventRegistrationSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: [true, 'Event ID is required'],
    index: true,
  },
  participantName: {
    type: String,
    required: [true, 'Participant name is required'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
  },
  normalizedEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true,
  },
  rollNumber: {
    type: String,
    required: [true, 'Roll number is required'],
    trim: true,
  },
  normalizedRollNumber: {
    type: String,
    required: true,
    uppercase: true,
    trim: true,
    index: true,
  },
  registrationStatus: {
    type: String,
    enum: ['PENDING_MEETUP_CONFIRMATION', 'PARTICIPANT_CONFIRMED', 'CANCELLED'],
    default: 'PENDING_MEETUP_CONFIRMATION',
    index: true,
  },
  continuationTokenHash: {
    type: String,
    required: true,
    index: true,
  },
  continuationExpiresAt: {
    type: Date,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  confirmedAt: {
    type: Date,
    default: null,
  }
});

// Compound unique index: prevents duplicate registrations for the same event
eventRegistrationSchema.index(
  { eventId: 1, normalizedEmail: 1, normalizedRollNumber: 1 },
  { unique: true }
);

eventRegistrationSchema.pre('validate', function (next) {
  if (this.email) {
    this.normalizedEmail = this.email.trim().toLowerCase();
  }
  if (this.rollNumber) {
    this.normalizedRollNumber = this.rollNumber.trim().toUpperCase();
  }
  next();
});

export const EventRegistration = mongoose.model('EventRegistration', eventRegistrationSchema);
