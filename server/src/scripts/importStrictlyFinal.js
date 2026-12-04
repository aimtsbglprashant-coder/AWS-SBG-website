import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import xlsx from 'xlsx';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const clean = (val) => {
  if (val === undefined || val === null) return null;
  const s = String(val).trim();
  return s === '' || s.toLowerCase() === 'null' ? null : s;
};

async function ensureNullSafeIndexes(col) {
  const indexes = await col.indexes();
  for (const idx of indexes) {
    if (idx.name !== '_id_' && (idx.key.rollNumber || idx.key.email)) {
      await col.dropIndex(idx.name).catch(() => {});
    }
  }
  await col.createIndex(
    { event: 1, email: 1 },
    { unique: true, partialFilterExpression: { email: { $type: 'string' } } }
  );
  await col.createIndex(
    { event: 1, rollNumber: 1 },
    { unique: true, partialFilterExpression: { rollNumber: { $type: 'string' } } }
  );
}

async function run() {
  const excelPath = path.resolve(__dirname, '../../../AWS_Cloud_Quest_Strictly_Final_Data.xlsx');
  const wb = xlsx.readFile(excelPath);

  // Header row is row 4 (0-indexed range: 3)
  const regRows = xlsx.utils.sheet_to_json(wb.Sheets['DB_Registrations (67)'], { range: 3, defval: null });
  const attRows = xlsx.utils.sheet_to_json(wb.Sheets['DB_Attendance (105)'], { range: 3, defval: null });

  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  await mongoose.connect(uri);
  const db = mongoose.connection.db;

  const event = await db.collection('events').findOne({ title: 'AWS Cloud Quest Webinar' });
  if (!event) throw new Error('Event "AWS Cloud Quest Webinar" nahi mila!');

  const regCol = db.collection('eventregistrations');
  const attCol = db.collection('attendances');

  await ensureNullSafeIndexes(regCol);
  await ensureNullSafeIndexes(attCol);

  // Clear old Event 1 records (including previous MEETUP-ID fallbacks)
  await regCol.deleteMany({ event: event._id });
  await attCol.deleteMany({ event: event._id });

  const now = new Date();
  const regDocs = regRows
    .filter((r) => clean(r.participantName))
    .map((r) => {
      const doc = {
        event: event._id,
        participantName: clean(r.participantName),
        registrationStatus: 'PARTICIPANT_CONFIRMED',
        branch: clean(r.branch),
        courseYear: clean(r.courseYear),
        section: clean(r.section),
        createdAt: now,
        updatedAt: now,
      };
      const email = clean(r.email)?.toLowerCase() || null;
      const rollNumber = clean(r.rollNumber);
      doc.email = email;
      doc.rollNumber = rollNumber;
      return doc;
    });

  const attDocs = attRows
    .filter((r) => clean(r.participantName))
    .map((r) => {
      const doc = {
        event: event._id,
        participantName: clean(r.participantName),
        verifiedVia: 'ADMIN_MANUAL',
        attendedAt: r.attendedAt ? new Date(r.attendedAt) : new Date('2026-11-26T21:15:00+05:30'),
        minutesPresent: r.minutesPresent !== null ? Number(r.minutesPresent) : null,
        branch: clean(r.branch),
        courseYear: clean(r.courseYear),
        section: clean(r.section),
        createdAt: now,
        updatedAt: now,
      };
      const email = clean(r.email)?.toLowerCase() || null;
      const rollNumber = clean(r.rollNumber);
      doc.email = email;
      doc.rollNumber = rollNumber;
      return doc;
    });

  if (regDocs.length) await regCol.insertMany(regDocs);
  if (attDocs.length) await attCol.insertMany(attDocs);

  await db.collection('events').updateOne(
    { _id: event._id },
    { $set: { registrationCount: regDocs.length, attendanceCount: attDocs.length } }
  );

  console.log(`Done! Inserted Registrations: ${regDocs.length} | Attendance: ${attDocs.length}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Import Error:', err);
  process.exit(1);
});
