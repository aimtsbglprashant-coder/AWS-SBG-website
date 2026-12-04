import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function clean() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  await mongoose.connect(uri);
  const db = mongoose.connection.db;

  const realEvent = await db.collection('events').findOne({ title: 'AWS Cloud Quest Webinar' });
  if (!realEvent) {
    console.log('ERROR: AWS Cloud Quest Webinar nahi mila! Kuch delete nahi kiya.');
    process.exit(1);
  }

  const delEvents = await db.collection('events').deleteMany({ _id: { $ne: realEvent._id } });
  const delRegs = await db.collection('eventregistrations').deleteMany({ eventId: { $ne: realEvent._id } });
  const delAtt = await db.collection('attendances').deleteMany({ eventId: { $ne: realEvent._id } });
  const delCerts = await db.collection('certificates').deleteMany({ eventId: { $ne: realEvent._id } });

  const regCount = await db.collection('eventregistrations').countDocuments({ eventId: realEvent._id });
  const attCount = await db.collection('attendances').countDocuments({ eventId: realEvent._id });

  await db.collection('events').updateOne(
    { _id: realEvent._id },
    { $set: { registrationCount: regCount, attendanceCount: attCount, certificateCount: 0 } }
  );

  console.log('Deleted Dummy Events:', delEvents.deletedCount);
  console.log('Deleted Dummy Registrations:', delRegs.deletedCount);
  console.log('Deleted Dummy Attendance:', delAtt.deletedCount);
  console.log('Deleted Dummy Certificates:', delCerts.deletedCount);
  console.log(`Remaining Real Data -> Event: ${realEvent.title} | Registrations: ${regCount} | Attendance: ${attCount}`);

  await mongoose.disconnect();
}

clean().catch((err) => {
  console.error(err);
  process.exit(1);
});
