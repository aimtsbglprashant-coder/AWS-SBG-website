import mongoose from 'mongoose';
import { formatParticipantName } from '../utils/formatters.js';

const certificateSchema = new mongoose.Schema({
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
    default: null,
    trim: true,
  },
  normalizedRollNumber: {
    type: String,
    default: null,
    uppercase: true,
    trim: true,
    index: true,
  },
  certificateType: {
    type: String,
    default: 'Certificate of Participation',
    trim: true,
  },
  credentialUrl: {
    type: String,
    default: null,
    trim: true,
  },
  s3Key: {
    type: String,
    required: [true, 'S3 object key or credential URL is required'],
  },
  originalFileName: {
    type: String,
    required: true,
  },
  fileSize: {
    type: Number,
    default: 0,
  },
  mimeType: {
    type: String,
    default: 'application/pdf',
  },
  issueDate: {
    type: Date,
    default: Date.now,
  },
  downloadCount: {
    type: Number,
    default: 0,
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
});

certificateSchema.index({ eventId: 1, s3Key: 1 }, { unique: true });
certificateSchema.index(
  { eventId: 1, normalizedRollNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { normalizedRollNumber: { $type: 'string' } },
  }
);

certificateSchema.pre('validate', function (next) {
  if (this.participantName) {
    this.participantName = formatParticipantName(this.participantName);
  }
  if (this.email) {
    this.normalizedEmail = this.email.trim().toLowerCase();
  }
  if (this.rollNumber && String(this.rollNumber).trim() !== '') {
    this.rollNumber = String(this.rollNumber).trim();
    this.normalizedRollNumber = this.rollNumber.toUpperCase();
  } else {
    this.rollNumber = null;
    this.normalizedRollNumber = null;
  }
  next();
});

export const Certificate = mongoose.model('Certificate', certificateSchema);
