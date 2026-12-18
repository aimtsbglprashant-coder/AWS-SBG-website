import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const regModelCode = `import mongoose from 'mongoose';
import { formatParticipantName } from '../utils/formatters.js';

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
    default: null,
    trim: true,
  },
  normalizedEmail: {
    type: String,
    default: null,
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
  branch: { type: String, default: null },
  courseYear: { type: String, default: null },
  section: { type: String, default: null },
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

eventRegistrationSchema.index(
  { eventId: 1, normalizedEmail: 1 },
  { unique: true, partialFilterExpression: { normalizedEmail: { $type: 'string', $gt: '' } } }
);
eventRegistrationSchema.index(
  { eventId: 1, normalizedRollNumber: 1 },
  { unique: true, partialFilterExpression: { normalizedRollNumber: { $type: 'string', $gt: '' } } }
);

eventRegistrationSchema.pre('validate', function (next) {
  if (this.participantName) {
    this.participantName = formatParticipantName(this.participantName);
  }
  if (this.email && this.email.trim()) {
    this.email = this.email.trim();
    this.normalizedEmail = this.email.toLowerCase();
  } else {
    this.email = null;
    this.normalizedEmail = null;
  }
  if (this.rollNumber && this.rollNumber.trim()) {
    this.rollNumber = this.rollNumber.trim();
    this.normalizedRollNumber = this.rollNumber.toUpperCase();
  } else {
    this.rollNumber = null;
    this.normalizedRollNumber = null;
  }
  next();
});

export const EventRegistration = mongoose.model('EventRegistration', eventRegistrationSchema);
`;

const attModelCode = `import mongoose from 'mongoose';
import { formatParticipantName } from '../utils/formatters.js';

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
    default: null,
    trim: true,
  },
  normalizedEmail: {
    type: String,
    default: null,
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
  branch: { type: String, default: null },
  courseYear: { type: String, default: null },
  section: { type: String, default: null },
  minutesPresent: { type: Number, default: null },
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

attendanceSchema.index(
  { eventId: 1, normalizedEmail: 1 },
  { unique: true, partialFilterExpression: { normalizedEmail: { $type: 'string', $gt: '' } } }
);
attendanceSchema.index(
  { eventId: 1, normalizedRollNumber: 1 },
  { unique: true, partialFilterExpression: { normalizedRollNumber: { $type: 'string', $gt: '' } } }
);

attendanceSchema.pre('validate', function (next) {
  if (this.participantName) {
    this.participantName = formatParticipantName(this.participantName);
  }
  if (this.email && this.email.trim()) {
    this.email = this.email.trim();
    this.normalizedEmail = this.email.toLowerCase();
  } else {
    this.email = null;
    this.normalizedEmail = null;
  }
  if (this.rollNumber && this.rollNumber.trim()) {
    this.rollNumber = this.rollNumber.trim();
    this.normalizedRollNumber = this.rollNumber.toUpperCase();
  } else {
    this.rollNumber = null;
    this.normalizedRollNumber = null;
  }
  next();
});

export const Attendance = mongoose.model('Attendance', attendanceSchema);
`;

async function resetIndexes(col) {
  const indexes = await col.indexes();
  for (const idx of indexes) {
    if (idx.name !== '_id_') {
      await col.dropIndex(idx.name).catch(() => {});
    }
  }
  await col.createIndex(
    { eventId: 1, normalizedEmail: 1 },
    { unique: true, partialFilterExpression: { normalizedEmail: { $type: 'string', $gt: '' } } }
  );
  await col.createIndex(
    { eventId: 1, normalizedRollNumber: 1 },
    { unique: true, partialFilterExpression: { normalizedRollNumber: { $type: 'string', $gt: '' } } }
  );
}

async function run() {
  fs.writeFileSync(path.resolve(__dirname, '../models/EventRegistration.js'), regModelCode);
  fs.writeFileSync(path.resolve(__dirname, '../models/Attendance.js'), attModelCode);

  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const db = mongoose.connection.db;

  const event = await db.collection('events').findOne({ title: 'AWS Cloud Quest Webinar' });
  const regCol = db.collection('eventregistrations');
  const attCol = db.collection('attendances');

  const regDel = await regCol.deleteMany({});
  const attDel = await attCol.deleteMany({});

  await resetIndexes(regCol);
  await resetIndexes(attCol);

  if (event) {
    await db.collection('events').updateOne(
      { _id: event._id },
      { $set: { registrationCount: 0, attendanceCount: 0 } }
    );
  }

  console.log(`Deleted       -> Registrations: ${regDel.deletedCount} | Attendance: ${attDel.deletedCount}`);
  console.log(`Total in DB   -> Registrations: ${await regCol.countDocuments()} | Attendance: ${await attCol.countDocuments()}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
