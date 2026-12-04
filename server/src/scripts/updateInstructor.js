import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Edit these values to whatever text you want:
const SPEAKER_NAME = 'Jaineet Deora';
const SPEAKER_DESIGNATION = 'Cloud Support Engineer, AWS (Gurugram)';
const SPEAKER_BIO = `Cloud Support Engineer at AWS (Gurugram) working across CloudFront, S3, Elemental MediaLive/MediaConvert, and Amazon SES. Recognized as an Amazon SES Subject Matter Expert and Q3 2026 All Rounder Award winner.

5x AWS Certified (Solutions Architect – Associate, Developer – Associate, AI Practitioner, Generative AI Developer – Professional, AI Business Strategist) and DA-IICT (2024) alum. In this session, he shares real-world customer case insights and builds a live website on AWS with students.`;

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const res = await mongoose.connection.db.collection('events').updateOne(
    { title: 'AWS Cloud Quest Webinar' },
    {
      $set: {
        speakerName: SPEAKER_NAME,
        speakerDesignation: SPEAKER_DESIGNATION,
        speakerBio: SPEAKER_BIO,
      },
    }
  );
  console.log('Updated Event Instructor -> Modified:', res.modifiedCount);
  await mongoose.disconnect();
}

run().catch(console.error);
