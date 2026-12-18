import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const SPEAKER_NAME = 'Jaineet Deora';

// \u2028 se live Vercel par bhi JAINEET DEORA ke niche clean alag-alag lines aayengi
const SPEAKER_DESIGNATION = [
  'Cloud Support Engineer, AWS (Gurugram)',
  '5x AWS Certified • Amazon SES SME',
  'Q3 2026 All Rounder • DA-IICT \'24',
].join('\u2028');

const SPEAKER_BIO =
  'Works across Amazon CloudFront, S3, Elemental MediaLive/MediaConvert, and Amazon SES. ' +
  'Shares real-world AWS customer case insights and builds a live website on AWS in this session.';

const OVERVIEW_SPEAKER_BLOCK =
  'Featured Instructor — Jaineet Deora: Cloud Support Engineer at AWS (Gurugram) working across ' +
  'CloudFront, S3, Elemental MediaLive/MediaConvert, and Amazon SES. Recognized as an Amazon SES ' +
  'Subject Matter Expert, Q3 2026 All Rounder Award winner, 5x AWS Certified (Solutions Architect, ' +
  'Developer, AI Practitioner, GenAI Developer Pro, AI Business Strategist), and DA-IICT (2024) alum.';

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const eventsCol = mongoose.connection.db.collection('events');

  const event = await eventsCol.findOne({
    $or: [
      { title: 'AWS Cloud Quest Webinar' },
      { slug: /aws-cloud-quest-webinar/i },
    ],
  });
  if (!event) throw new Error('Event nahi mila!');

  // Clean '#' markdown & avoid duplicate speaker block on re-runs
  let cleanDesc = (event.description || '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\n*Featured (?:Speaker|Instructor).*$/s, '')
    .trim();

  if (cleanDesc) {
    cleanDesc = `${cleanDesc}\n\n${OVERVIEW_SPEAKER_BLOCK}`;
  }

  // Localhost ke liye speaker photo Data URL ensure karo
  let speakerImage = event.speakerImage || '';
  const publicDir = path.resolve(__dirname, '../../../client/public');
  if (!speakerImage.startsWith('data:image/') && fs.existsSync(publicDir)) {
    const match = fs
      .readdirSync(publicDir)
      .find((f) => /\.(png|jpe?g|webp)$/i.test(f) && /jaineet|speaker|instructor/i.test(f));
    if (match) {
      const full = path.join(publicDir, match);
      const ext = path.extname(full).toLowerCase();
      const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      speakerImage = `data:${mime};base64,${fs.readFileSync(full).toString('base64')}`;
    }
  }

  await eventsCol.updateOne(
    { _id: event._id },
    {
      $set: {
        speakerName: SPEAKER_NAME,
        speakerDesignation: SPEAKER_DESIGNATION,
        speakerBio: SPEAKER_BIO,
        speakerImage,
        description: cleanDesc,
      },
    }
  );

  console.log('✅ Jaineet Deora details aur overview text MongoDB mein update ho gaye!');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
