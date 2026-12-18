import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import * as EventModule from '../models/Event.js';

const Event = EventModule.default || EventModule.Event;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Option 1: Crisp & Complete (Default)
const speakerBioText = `Jaineet Deora is a Cloud Support Engineer at Amazon Web Services (AWS) in Gurugram, specializing in Media & Content Delivery across Amazon CloudFront, Amazon S3, AWS Elemental MediaLive/MediaConvert, and Amazon SES. Recognized as an Amazon SES Subject Matter Expert and Q3 2026 All Rounder Award winner (Storage & Content Delivery), he helps teams troubleshoot live video streaming events and design reliable, cost-efficient content delivery architectures.

A 5x AWS Certified engineer (Solutions Architect – Associate, Developer – Associate, AI Practitioner, Generative AI Developer – Professional, and AI Business Strategist) and DA-IICT (2024) IT graduate, he worked as a software engineer before joining AWS in 2025. In this session, he shares insights from real customer cases and builds a live website on AWS together with students.`;

// Option 2: Ultra-Short (Agar chhota rakhna ho toh upar wala comment karke ye uncomment kar lena)
// const speakerBioText = `Cloud Support Engineer at AWS (Gurugram) working across CloudFront, S3, Elemental Media Services, and Amazon SES. 5x AWS Certified, Amazon SES Subject Matter Expert, and Q3 2026 All Rounder Award winner (DA-IICT '24). In this session, he shares insights from real customer cases and builds a live website on AWS together with students.`;

async function run() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  await mongoose.connect(uri);

  const schemaPaths = Event?.schema ? Object.keys(Event.schema.paths) : [];
  const bioField =
    schemaPaths.find((p) =>
      /^(speaker|instructor)(Bio|Description|About|Details|Info)$/i.test(p)
    ) || 'speakerBio';

  const res = await mongoose.connection.db.collection('events').updateOne(
    { title: 'AWS Cloud Quest Webinar' },
    {
      $set: {
        speakerName: 'Jaineet Deora',
        speakerDesignation: 'Cloud Support Engineer, AWS (Gurugram)',
        [bioField]: speakerBioText,
      },
    }
  );

  console.log('Speaker fields in schema:', schemaPaths.filter((p) => /speaker|instructor/i.test(p)));
  console.log(`Updated "${bioField}" | Matched: ${res.matchedCount}, Modified: ${res.modifiedCount}`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Update failed:', err);
  process.exit(1);
});
