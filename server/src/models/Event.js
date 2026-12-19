import mongoose from 'mongoose';
import slugify from 'slugify';
import crypto from 'crypto';

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Event title is required'],
    trim: true,
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true,
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Event description is required'],
    trim: true,
  },
  eventDate: {
    type: Date,
    required: [true, 'Event date is required'],
  },
  startTime: {
    type: String,
    default: '11:00 AM',
  },
  endTime: {
    type: String,
    default: '01:00 PM',
  },
  eventMode: {
    type: String,
    enum: ['Online', 'Offline', 'Hybrid'],
    default: 'Online',
  },
  venue: {
    type: String,
    default: 'Google Meet',
    trim: true,
  },
  coverImage: {
    type: String,
    default: '',
  },
  innerPosterImage: {
    type: String,
    default: '',
  },
  speakerName: {
    type: String,
    default: '',
    trim: true,
  },
  speakerDesignation: {
    type: String,
    default: '',
    trim: true,
  },
  speakerImage: {
    type: String,
    default: '',
  },
  topics: {
    type: [String],
    default: [],
  },
  learningOutcomes: {
    type: [String],
    default: [],
  },
  meetupRegistrationUrl: {
    type: String,
    default: '',
    trim: true,
  },
  registrationStatus: {
    type: String,
    enum: ['open', 'closed'],
    default: 'open',
  },
  registrationMode: {
    type: String,
    enum: ['open', 'approval_required'],
    default: 'open',
  },
  publicationStatus: {
    type: String,
    enum: ['draft', 'published'],
    default: 'published',
  },
  qrSecretToken: {
    type: String,
    default: () => crypto.randomBytes(16).toString('hex'),
  },
  qrCodeDataUrl: {
    type: String,
    default: '',
  },
  certificateCount: {
    type: Number,
    default: 0,
  },
  attendanceCount: {
    type: Number,
    default: 0,
  },
  registrationCount: {
    type: Number,
    default: 0,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  }
});

eventSchema.pre('validate', function (next) {
  if (this.title && (!this.slug || this.isModified('title'))) {
    this.slug = slugify(this.title, { lower: true, strict: true }) + '-' + Math.random().toString(36).substring(2, 6);
  }
  if (!this.qrSecretToken) {
    this.qrSecretToken = crypto.randomBytes(16).toString('hex');
  }
  this.updatedAt = new Date();
  next();
});

eventSchema.index({ publicationStatus: 1, eventDate: -1 });

export const Event = mongoose.model('Event', eventSchema);
