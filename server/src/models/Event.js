import mongoose from 'mongoose';
import slugify from 'slugify';
import crypto from 'crypto';

const speakerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      default: '',
    },
    designation: {
      type: String,
      trim: true,
      default: '',
    },
    organization: {
      type: String,
      trim: true,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      default: '',
    },
    photoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    profileUrl: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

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
  // Legacy single-speaker fields kept for backward compatibility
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
  // Primary dynamic speaker details array
  speakers: {
    type: [speakerSchema],
    default: [],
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
  },
});

eventSchema.pre('validate', function (next) {
  if (this.title && (!this.slug || this.isModified('title'))) {
    this.slug =
      slugify(this.title, { lower: true, strict: true }) +
      '-' +
      Math.random().toString(36).substring(2, 6);
  }
  if (!this.qrSecretToken) {
    this.qrSecretToken = crypto.randomBytes(16).toString('hex');
  }
  if (Array.isArray(this.speakers)) {
    this.speakers = this.speakers
      .map((s) => ({
        name: (s?.name || '').trim(),
        designation: (s?.designation || '').trim(),
        organization: (s?.organization || '').trim(),
        bio: (s?.bio || '').trim(),
        photoUrl: (s?.photoUrl || '').trim(),
        profileUrl: (s?.profileUrl || '').trim(),
      }))
      .filter(
        (s) =>
          s.name ||
          s.designation ||
          s.organization ||
          s.bio ||
          s.photoUrl ||
          s.profileUrl
      );

    // Keep legacy fields in sync with primary speaker if present
    if (this.speakers.length > 0) {
      const primary = this.speakers[0];
      if (!this.speakerName && primary.name) this.speakerName = primary.name;
      if (!this.speakerDesignation && primary.designation) {
        this.speakerDesignation = primary.designation;
      }
      if (!this.speakerImage && primary.photoUrl) {
        this.speakerImage = primary.photoUrl;
      }
    }
  }
  this.updatedAt = new Date();
  next();
});

eventSchema.index({ publicationStatus: 1, eventDate: -1 });

export const Event = mongoose.model('Event', eventSchema);
