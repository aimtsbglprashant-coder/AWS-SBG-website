import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function run() {
  // 1. Update MongoDB Atlas directly (works immediately on live Vercel & localhost)
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const db = mongoose.connection.db;

  const res = await db.collection('eventregistrations').updateMany(
    { registrationStatus: 'PARTICIPANT_CONFIRMED' },
    { $set: { meetupConfirmed: true } }
  );
  console.log(`MongoDB Updated -> Matched: ${res.matchedCount} | Modified: ${res.modifiedCount}`);

  // 2. Keep EventRegistration.js schema in sync for future registrations
  const modelPath = path.resolve(__dirname, '../models/EventRegistration.js');
  let modelCode = fs.readFileSync(modelPath, 'utf8');
  if (!modelCode.includes('meetupConfirmed')) {
    modelCode = modelCode.replace(
      "registrationStatus: {",
      "meetupConfirmed: { type: Boolean, default: false },\n  registrationStatus: {"
    );
    modelCode = modelCode.replace(
      "next();",
      "if (this.registrationStatus === 'PARTICIPANT_CONFIRMED') {\n    this.meetupConfirmed = true;\n  }\n  next();"
    );
    fs.writeFileSync(modelPath, modelCode);
    console.log('Updated EventRegistration.js model');
  }

  // 3. Also make AdminRegistrations.jsx check registrationStatus as fallback
  const uiPath = path.resolve(__dirname, '../../../client/src/pages/admin/AdminRegistrations.jsx');
  if (fs.existsSync(uiPath)) {
    let uiCode = fs.readFileSync(uiPath, 'utf8');
    uiCode = uiCode
      .replace(
        /reg\.meetupConfirmed\s*\?\s*'border-green-500\/40/g,
        "(reg.meetupConfirmed || reg.registrationStatus === 'PARTICIPANT_CONFIRMED') ? 'border-green-500/40"
      )
      .replace(
        /\{reg\.meetupConfirmed\s*\?\s*'Confirmed'\s*:\s*'Pending'\}/g,
        "{(reg.meetupConfirmed || reg.registrationStatus === 'PARTICIPANT_CONFIRMED') ? 'Confirmed' : 'Pending'}"
      );
    fs.writeFileSync(uiPath, uiCode);
    console.log('Updated AdminRegistrations.jsx');
  }

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
