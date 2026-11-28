import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from server directory
dotenv.config();
if (!process.env.MONGO_URI) {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/aws_sbg_aimt';

async function cleanDemoData() {
  console.log('--- PURGING DEMO DATA FROM AWS SBG DATABASE ---');
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;

  // 1. Delete demo registrations
  const regResult = await db.collection('eventregistrations').deleteMany({});
  console.log(`[Cleaned] Event Registrations removed: ${regResult.deletedCount}`);

  // 2. Delete demo attendance records
  const attResult = await db.collection('attendances').deleteMany({});
  console.log(`[Cleaned] Attendance records removed: ${attResult.deletedCount}`);

  // 3. Delete demo certificates
  const certResult = await db.collection('certificates').deleteMany({});
  console.log(`[Cleaned] Certificates removed: ${certResult.deletedCount}`);

  // 4. Delete GridFS files & chunks
  try {
    const filesResult = await db.collection('certificates.files').deleteMany({});
    const chunksResult = await db.collection('certificates.chunks').deleteMany({});
    console.log(`[Cleaned] GridFS certificate files removed: ${filesResult.deletedCount}`);
    console.log(`[Cleaned] GridFS certificate chunks removed: ${chunksResult.deletedCount}`);
  } catch (err) {
    console.log('[Note] GridFS buckets already empty or not initialized.');
  }

  // 5. Delete demo contact messages
  const msgResult = await db.collection('contactmessages').deleteMany({});
  console.log(`[Cleaned] Inbound contact messages removed: ${msgResult.deletedCount}`);

  // 6. Delete activity logs
  const logResult = await db.collection('activitylogs').deleteMany({});
  console.log(`[Cleaned] Activity logs removed: ${logResult.deletedCount}`);

  // 7. Reset event counters
  const eventUpdate = await db.collection('events').updateMany(
    {},
    {
      $set: {
        registrationCount: 0,
        attendanceCount: 0,
        certificateCount: 0
      }
    }
  );
  console.log(`[Cleaned] Reset counters on ${eventUpdate.modifiedCount} events to 0.`);

  // 8. Ensure clean institutional leadership names (remove '(Placeholder)')
  await db.collection('teammembers').updateOne(
    { designation: 'Faculty Advisor' },
    { $set: { name: 'Dr. Priya Verma' } }
  );
  await db.collection('teammembers').updateOne(
    { designation: 'Deputy HOD – CSE Department' },
    { $set: { name: 'Er. Abhishek Kumar' } }
  );
  await db.collection('teammembers').updateOne(
    { designation: 'HOD – CSE Department' },
    { $set: { name: 'Prof. (Dr.) Rajesh Pathak' } }
  );
  console.log('[Cleaned] Institutional leadership names normalized.');

  console.log('--- PURGE COMPLETE: ALL DEMO DATA REMOVED ---');
  await mongoose.disconnect();
}

cleanDemoData().catch(console.error);
