import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Agar designation mein kuch aur likhna ho toh yahan badal sakte ho:
const SPEAKER_NAME = 'Jaineet Deora';
const SPEAKER_DESIGNATION = 'Cloud Support Engineer, AWS (Gurugram) • 5x AWS Certified';

function findImageAsDataUrl(publicDir, currentVal, fallbackRegex) {
  if (currentVal && currentVal.startsWith('data:image/')) {
    return currentVal;
  }

  let filePath = null;
  if (currentVal && !currentVal.startsWith('http')) {
    const rel = decodeURIComponent(currentVal.replace(/^\//, ''));
    const candidate = path.join(publicDir, rel);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      filePath = candidate;
    }
  }

  if (!filePath && fs.existsSync(publicDir)) {
    const allFiles = fs.readdirSync(publicDir);
    const match = allFiles.find(
      (f) => /\.(png|jpe?g|webp)$/i.test(f) && fallbackRegex.test(f)
    );
    if (match) filePath = path.join(publicDir, match);
  }

  if (!filePath) return currentVal || '';

  const ext = path.extname(filePath).toLowerCase();
  const mime =
    ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  const buf = fs.readFileSync(filePath);
  console.log(`Loaded image: ${path.basename(filePath)} (${Math.round(buf.length / 1024)} KB)`);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

function cleanMarkdown(text) {
  if (!text) return '';
  return text
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .trim();
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const db = mongoose.connection.db;

  const eventsCol = db.collection('events');
  const regCol = db.collection('eventregistrations');

  const event = await eventsCol.findOne({ title: 'AWS Cloud Quest Webinar' });
  if (!event) throw new Error('Event "AWS Cloud Quest Webinar" nahi mila!');

  const publicDir = path.resolve(__dirname, '../../../client/public');

  // 1. Convert local poster & speaker image to Data URLs so Vercel renders them without Git push
  const coverImage = findImageAsDataUrl(
    publicDir,
    event.coverImage,
    /cloud|quest|banner|poster|event|whatsapp/i
  );
  const speakerImage = findImageAsDataUrl(
    publicDir,
    event.speakerImage,
    /jaineet|speaker|instructor/i
  );

  // 2. Clean '#' markdown from description & deduplicate learningOutcomes
  let cleanDesc = cleanMarkdown(event.description);
  const speakerNote =
    'Featured Speaker: Jaineet Deora — Cloud Support Engineer at AWS (Gurugram), Amazon SES Subject Matter Expert, Q3 2026 All Rounder Award winner, and 5x AWS Certified.';
  if (cleanDesc && !cleanDesc.includes('Amazon SES')) {
    cleanDesc = `${cleanDesc}\n\n${speakerNote}`;
  }

  const uniqueOutcomes = Array.isArray(event.learningOutcomes)
    ? [...new Set(event.learningOutcomes.map((item) => item.trim()).filter(Boolean))]
    : event.learningOutcomes;

  const cleanVenue = (event.venue || 'Google Meet (ree-wxgk-ruv)')
    .replace(/Google Meet\s*\(/i, 'Google Meet (');

  await eventsCol.updateOne(
    { _id: event._id },
    {
      $set: {
        coverImage,
        speakerImage,
        speakerName: SPEAKER_NAME,
        speakerDesignation: SPEAKER_DESIGNATION,
        description: cleanDesc,
        learningOutcomes: uniqueOutcomes,
        venue: cleanVenue,
      },
    }
  );

  // 3. Fix PENDING -> CONFIRMED badge for all registrations of this event
  const regRes = await regCol.updateMany(
    { eventId: event._id },
    {
      $set: {
        meetupConfirmed: true,
        registrationStatus: 'PARTICIPANT_CONFIRMED',
      },
    }
  );

  console.log('\n✅ SAARE CHANGES APPLY HO GAYE!');
  console.log(`- Cover Banner Data URL Set : ${coverImage.startsWith('data:image/') ? 'YES' : 'NO'}`);
  console.log(`- Speaker Designation       : ${SPEAKER_DESIGNATION}`);
  console.log(`- Meetup Confirmed Updated  : ${regRes.matchedCount} records -> CONFIRMED`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
