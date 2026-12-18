import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const db = mongoose.connection.db;

  const events = await db.collection('events')
    .find({}, { projection: { title: 1, slug: 1, registrationCount: 1, attendanceCount: 1 } })
    .toArray();

  const sampleReg = await db.collection('eventregistrations').findOne({});
  const sampleAtt = await db.collection('attendances').findOne({});

  console.log('--- ALL EVENTS ---');
  console.log(events);
  console.log('\n--- SAMPLE REG ---');
  console.log(sampleReg);
  console.log('\n--- SAMPLE ATT ---');
  console.log(sampleAtt);

  console.log('\n--- EventRegistration.js ---');
  console.log(fs.readFileSync(path.resolve(__dirname, '../models/EventRegistration.js'), 'utf8'));
  console.log('\n--- Attendance.js ---');
  console.log(fs.readFileSync(path.resolve(__dirname, '../models/Attendance.js'), 'utf8'));

  await mongoose.disconnect();
}

run().catch(console.error);
