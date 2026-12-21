import mongoose from 'mongoose';

const eventRegistrationSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event ID is required'],
      index: true
    },
    participantName: {
      type: String,
      required: [true, 'Participant name is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true
    },
    normalizedEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    rollNumber: {
      type: String,
      required: [true, 'Roll number is required'],
      trim: true
    },
    normalizedRollNumber: {
      type: String,
      required: true,
      uppercase: true,
      trim: true
    },
    department: {
      type: String,
      trim: true,
      default: ''
    },
    branch: {
      type: String,
      trim: true,
      default: ''
    },
    year: {
      type: String,
      trim: true,
      default: ''
    },
    section: {
      type: String,
      trim: true,
      uppercase: true,
      default: ''
    },
    registrationStatus: {
      type: String,
      enum: [
        'PENDING_MEETUP_CONFIRMATION',
        'PENDING_ADMIN_APPROVAL',
        'PARTICIPANT_CONFIRMED',
        'REJECTED',
        'CANCELLED'
      ],
      default: 'PENDING_MEETUP_CONFIRMATION',
      index: true
    },
    continuationTokenHash: {
      type: String,
      default: ''
    },
    continuationExpiresAt: {
      type: Date,
      default: null
    },
    confirmedAt: {
      type: Date,
      default: null
    },
    reviewedAt: {
      type: Date,
      default: null
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null
    },
    qrTokenRevoked: {
      type: Boolean,
      default: false
    },
    attendanceTokenHash: {
      type: String,
      default: null
    },
    attendanceQrDataUrl: {
      type: String,
      default: ''
    },
    qrTokenIssuedAt: {
      type: Date,
      default: null
    },
    attendanceStatus: {
      type: String,
      enum: ['ABSENT', 'PRESENT'],
      default: 'ABSENT'
    },
    attendanceMarkedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

eventRegistrationSchema.pre('validate', function (next) {
  if (this.email) {
    this.normalizedEmail = String(this.email).trim().toLowerCase();
  }
  if (this.rollNumber) {
    this.normalizedRollNumber = String(this.rollNumber).trim().toUpperCase();
  }
  if (this.phone) {
    this.phone = String(this.phone).replace(/\D/g, '').trim();
  }
  if (this.section) {
    this.section = String(this.section).trim().toUpperCase();
  }
  next();
});

eventRegistrationSchema.index(
  { eventId: 1, normalizedEmail: 1 },
  { unique: true }
);
eventRegistrationSchema.index(
  { eventId: 1, normalizedRollNumber: 1 },
  { unique: true }
);
eventRegistrationSchema.index(
  { attendanceTokenHash: 1 },
  {
    unique: true,
    partialFilterExpression: { attendanceTokenHash: { $type: 'string' } }
  }
);

export const EventRegistration = mongoose.model('EventRegistration', eventRegistrationSchema);
