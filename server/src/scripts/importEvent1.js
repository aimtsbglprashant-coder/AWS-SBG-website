import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import XLSX from 'xlsx';
import { fileURLToPath } from 'url';
import { Event } from '../models/Event.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { Attendance } from '../models/Attendance.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const EXCEL_PATH = path.resolve(
  __dirname,
  '../../AWS_CLOUD_QUEST_MAIN_ATTENDANCE_COURSE_YEAR_SECTION_FINAL.xlsx'
);

async function run() {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI or MONGO_URI not found in server/.env');
  }

  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB');

  // 1. Create or find Event 1
  const eventTitle = 'AWS Cloud Quest Webinar';
  let event = await Event.findOne({ title: eventTitle });

  if (!event) {
    event = await Event.create({
      title: eventTitle,
      description: 'AWS Cloud Quest Webinar hosted by AWS Student Builder Group (AIMT).',
      eventDate: new Date('2026-11-26T00:00:00.000Z'),
      startTime: '09:00 PM',
      endTime: '10:30 PM',
      eventMode: 'Online',
      venue: 'Google Meet (ree-wxgk-ruv)',
      registrationStatus: 'closed',
      publicationStatus: 'published',
    });
    console.log('Created Event:', event._id);
  } else {
    console.log('Using existing Event:', event._id);
  }

  // 2. Read Excel
  const workbook = XLSX.readFile(EXCEL_PATH);
  const sheet = workbook.Sheets['main attendance'];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  let section = 'A';
  let regInserted = 0;
  let attInserted = 0;
  let skipped = 0;

  for (let i = 4; i < rows.length; i++) {
    const row = rows[i];
    const name = String(row[0] || '').trim();

    if (!name) continue;
    const upperName = name.toUpperCase();
    if (upperName.startsWith('SECTION A')) {
      section = 'A';
      continue;
    }
    if (upperName.startsWith('SECTION B')) {
      section = 'B';
      continue;
    }
    if (upperName === 'NAME') continue; // repeated header

    const memberId = String(row[2] || '').trim();
    const rawEmail = String(row[6] || '').trim();
    const attendanceFlag = String(row[11] || '').trim().toUpperCase();

    // Use available data; fallback only where schema requires unique values
    const email = rawEmail || `no-email-row-${i + 1}@aws-sbg.local`;
    const rollNumber = memberId ? `MEETUP-${memberId}` : `MEET-ROW-${i + 1}`;

    // Save Section A members as EventRegistration
    if (section === 'A') {
      try {
        await EventRegistration.create({
          eventId: event._id,
          participantName: name,
          email,
          rollNumber,
          registrationStatus: 'PARTICIPANT_CONFIRMED',
          continuationTokenHash: crypto.randomBytes(16).toString('hex'),
          continuationExpiresAt: new Date('2026-11-26T23:59:59.000Z'),
          confirmedAt: new Date('2026-11-26T00:00:00.000Z'),
        });
        regInserted++;
      } catch (err) {
        if (err.code !== 11000) console.error(`Reg error row ${i + 1} (${name}):`, err.message);
        else skipped++;
      }
    }

    // Save anyone with Attendance = 'A' into Attendance collection
    if (attendanceFlag === 'A') {
      try {
        await Attendance.create({
          eventId: event._id,
          participantName: name,
          email,
          rollNumber,
          verifiedVia: 'ADMIN_MANUAL',
          attendedAt: new Date('2026-11-26T00:00:00.000Z'),
        });
        attInserted++;
      } catch (err) {
        if (err.code !== 11000) console.error(`Att error row ${i + 1} (${name}):`, err.message);
        else skipped++;
      }
    }
  }

  // 3. Sync counts on Event document
  const totalRegs = await EventRegistration.countDocuments({ eventId: event._id });
  const totalAtt = await Attendance.countDocuments({ eventId: event._id });

  await Event.findByIdAndUpdate(event._id, {
    registrationCount: totalRegs,
    attendanceCount: totalAtt,
  });

  console.log(`\nImport Complete!`);
  console.log(`Registrations inserted: ${regInserted} (Total in DB: ${totalRegs})`);
  console.log(`Attendance inserted:    ${attInserted} (Total in DB: ${totalAtt})`);
  console.log(`Duplicates skipped:     ${skipped}`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Import failed:', err);
  process.exit(1);
});