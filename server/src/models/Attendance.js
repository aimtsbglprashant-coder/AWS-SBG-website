import mongoose from 'mongoose';

/**
 * Attendance Model with QR Code verification and duplicate prevention
 */
const attendanceSchema = new mongoose.Schema({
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
  verifiedVia: {
    type: String,
    enum: ['QR_SCAN', 'ADMIN_MANUAL'],
    default: 'QR_SCAN',
  },
  ipAddress: {
    type: String,
    default: '',
  },
  userAgent: {
    type: String,
    default: '',
  },
  attendedAt: {
    type: Date,
    default: Date.now,
    index: true,
  }
});

// Compound unique index: guarantees no duplicate attendance per event
attendanceSchema.index(
  { eventId: 1, normalizedEmail: 1, normalizedRollNumber: 1 },
  { unique: true }
);

attendanceSchema.pre('validate', function (next) {
  if (this.email) {
    this.normalizedEmail = this.email.trim().toLowerCase();
  }
  if (this.rollNumber) {
    this.normalizedRollNumber = this.rollNumber.trim().toUpperCase();
  }
  next();
});

export const Attendance = mongoose.model('Attendance', attendanceSchema);
