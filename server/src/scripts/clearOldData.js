import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const db = mongoose.connection.db;

  const event = await db.collection('events').findOne({ title: 'AWS Cloud Quest Webinar' });
  if (!event) throw new Error('Event "AWS Cloud Quest Webinar" nahi mila!');

  const regDel = await db.collection('eventregistrations').deleteMany({ event: event._id });
  const attDel = await db.collection('attendances').deleteMany({ event: event._id });

  await db.collection('events').updateOne(
    { _id: event._id },
    { $set: { registrationCount: 0, attendanceCount: 0 } }
  );

  const remReg = await db.collection('eventregistrations').countDocuments({ event: event._id });
  const remAtt = await db.collection('attendances').countDocuments({ event: event._id });
  const totalRegAll = await db.collection('eventregistrations').countDocuments();
  const totalAttAll = await db.collection('attendances').countDocuments();

  console.log(`Deleted       -> Registrations: ${regDel.deletedCount} | Attendance: ${attDel.deletedCount}`);
  console.log(`Event 1 Count -> Registrations: ${remReg} | Attendance: ${remAtt}`);
  console.log(`Total in DB   -> Registrations: ${totalRegAll} | Attendance: ${totalAttAll}`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Delete failed:', err);
  process.exit(1);
});
