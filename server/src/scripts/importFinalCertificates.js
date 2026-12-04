import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import XLSX from 'xlsx';
import { fileURLToPath } from 'url';
import { Certificate } from '../models/Certificate.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function run() {
  const excelPath = path.resolve(__dirname, '../data/AWS_Cloud_Quest_Final_Certificates.xlsx');
  const wb = XLSX.readFile(excelPath);
  const sheetName = wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });

  console.log(`Loaded ${rows.length} rows from ${sheetName}`);

  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const eventsCol = db.collection('events');
  const certsCol = db.collection('certificates');

  const event =
    (await eventsCol.findOne({
      $or: [
        { slug: /aws-cloud-quest-webinar/i },
        { title: /AWS Cloud Quest Webinar/i },
      ],
    })) || (await eventsCol.findOne({}));

  if (!event) {
    throw new Error('No event found in MongoDB events collection.');
  }
  console.log(`Target Event: ${event.title} (${event._id})`);

  // Drop old strict unique indexes that fail on null rollNumber or 2 links for same email
  const oldIndexes = [
    'eventId_1_normalizedRollNumber_1',
    'eventId_1_normalizedEmail_1_normalizedRollNumber_1',
    'eventId_1_normalizedEmail_1',
  ];
  for (const idxName of oldIndexes) {
    try {
      await certsCol.dropIndex(idxName);
      console.log(`Dropped old index: ${idxName}`);
    } catch (e) {
      // Ignore if already absent
    }
  }

  await Certificate.syncIndexes();

  let synced = 0;
  let withRoll = 0;
  let withoutRoll = 0;

  for (const row of rows) {
    const rawName = String(row['Name'] || '').trim();
    const rawEmail = String(row['Email'] || '').trim();
    const rawRoll = String(row['Roll Number'] || '').trim();
    const rawLink = String(row['Credits Link'] || '').trim();

    if (!rawName || !rawEmail || !rawLink) {
      console.warn('Skipping incomplete row:', row);
      continue;
    }

    const cleanRoll = rawRoll !== '' ? rawRoll : null;
    if (cleanRoll) withRoll++;
    else withoutRoll++;

    const safeName = rawName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');

    await Certificate.findOneAndUpdate(
      { eventId: event._id, s3Key: rawLink },
      {
        $set: {
          eventId: event._id,
          participantName: rawName,
          email: rawEmail,
          normalizedEmail: rawEmail.toLowerCase(),
          rollNumber: cleanRoll,
          normalizedRollNumber: cleanRoll ? cleanRoll.toUpperCase() : null,
          certificateType: 'Certificate of Participation',
          credentialUrl: rawLink,
          s3Key: rawLink,
          originalFileName: `${safeName}_AWS_Cloud_Quest_Certificate.pdf`,
          fileSize: 0,
          mimeType: 'application/pdf',
          issueDate: new Date('2026-11-30T00:00:00.000Z'),
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
    synced++;
  }

  const finalCount = await certsCol.countDocuments({ eventId: event._id });
  await eventsCol.updateOne(
    { _id: event._id },
    { $set: { certificateCount: finalCount, updatedAt: new Date() } }
  );

  console.log('-------------------------------------------');
  console.log(`Synced Certificates : ${synced}`);
  console.log(`With Roll Number    : ${withRoll}`);
  console.log(`Email-Only (NULL)   : ${withoutRoll}`);
  console.log(`DB Total for Event  : ${finalCount}`);
  console.log('-------------------------------------------');

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Import Error:', err);
  process.exit(1);
});
