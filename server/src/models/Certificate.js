import mongoose from 'mongoose';

/**
 * Certificate Model for Integrated CertifyHub module
 */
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
  certificateType: {
    type: String,
    default: 'Participation',
    trim: true,
  },
  gridFsFileId: {
    type: mongoose.Schema.Types.ObjectId,
    required: false,
  },
  credentialUrl: {
    type: String,
    default: '',
    trim: true,
  },
  s3Key: {
    type: String,
    default: '',
    trim: true,
  },
  cachedPdfUrl: {
    type: String,
    default: '',
    trim: true,
  },
  originalFileName: {
    type: String,
    required: true,
  },
  fileSize: {
    type: Number,
    required: true,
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
  }
});

// Compound unique index: guarantees participant isolation while allowing different certificate types per event
certificateSchema.index(
  { eventId: 1, normalizedEmail: 1, normalizedRollNumber: 1, certificateType: 1 },
  { unique: true }
);

certificateSchema.pre('validate', function (next) {
  if (this.email) {
    this.normalizedEmail = this.email.trim().toLowerCase();
  }
  if (this.rollNumber) {
    this.normalizedRollNumber = this.rollNumber.trim().toUpperCase();
  }
  next();
});

export const Certificate = mongoose.model('Certificate', certificateSchema);