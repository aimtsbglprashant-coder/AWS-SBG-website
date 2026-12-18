import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// 1. Update Event.js schema to include speakerBio
const modelPath = path.resolve(__dirname, '../models/Event.js');
let modelCode = fs.readFileSync(modelPath, 'utf8');
if (!modelCode.includes('speakerBio')) {
  modelCode = modelCode.replace(
    /speakerImage:\s*\{[\s\S]*?\},/,
    `speakerImage: {
    type: String,
    default: '',
  },
  speakerBio: {
    type: String,
    default: '',
    trim: true,
  },`
  );
  fs.writeFileSync(modelPath, modelCode);
  console.log('1. Event.js schema updated with speakerBio');
}

// 2. Update EventDetail.jsx Speaker Card (Photo + Bio)
const detailPath = path.resolve(__dirname, '../../../client/src/pages/EventDetail.jsx');
let detailCode = fs.readFileSync(detailPath, 'utf8');

const oldCardRegex = /\{\/\*\s*Speaker Card\s*\*\/\}[\s\S]*?\{\/\*\s*Speaker Card End\s*\*\/\}|\{\/\*\s*Speaker Card\s*\*\/\}\s*\{event\.speakerName && \(\s*<div className="mt-6 pt-6 border-t border-white\/10 space-y-2">[\s\S]*?<\/div>\s*\)\}/;

const newCard = `{/* Speaker Card */}
            {event.speakerName && (
              <div className="mt-6 pt-6 border-t border-white/10 space-y-3">
                <span className="font-mono text-[10px] uppercase tracking-widest text-text-muted">
                  Featured Instructor
                </span>
                <div className="flex items-center gap-3">
                  {event.speakerImage ? (
                    <img
                      src={event.speakerImage}
                      alt={event.speakerName}
                      className="w-12 h-12 object-cover object-top bg-[#11151D] border border-white/15 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 bg-[#11151D] border border-white/15 flex items-center justify-center font-mono font-bold text-white text-sm shrink-0">
                      {event.speakerName.charAt(0)}
                    </div>
                  )}
                  <div>
                    <h4 className="font-mono font-bold text-sm text-white uppercase">{event.speakerName}</h4>
                    <p className="text-[11px] text-text-secondary">{event.speakerDesignation || 'Cloud Specialist'}</p>
                  </div>
                </div>
                {event.speakerBio && (
                  <p className="text-xs text-text-secondary leading-relaxed whitespace-pre-line pt-1">
                    {event.speakerBio}
                  </p>
                )}
              </div>
            )}`;

if (oldCardRegex.test(detailCode)) {
  detailCode = detailCode.replace(oldCardRegex, newCard);
  fs.writeFileSync(detailPath, detailCode);
  console.log('2. EventDetail.jsx updated with Speaker Photo & Bio');
} else {
  console.log('2. EventDetail.jsx pattern mismatch - check manually');
}

// 3. Ensure MongoDB has formatted speakerBio
const speakerBioText = `Cloud Support Engineer at AWS (Gurugram) working across CloudFront, S3, Elemental MediaLive/MediaConvert, and Amazon SES. Recognized as an Amazon SES Subject Matter Expert and Q3 2026 All Rounder Award winner.

5x AWS Certified (Solutions Architect – Associate, Developer – Associate, AI Practitioner, Generative AI Developer – Professional, AI Business Strategist) and DA-IICT (2024) alum. In this session, he shares real-world customer case insights and builds a live website on AWS with students.`;

async function run() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  await mongoose.connect(uri);
  await mongoose.connection.db.collection('events').updateOne(
    { title: 'AWS Cloud Quest Webinar' },
    {
      $set: {
        speakerName: 'Jaineet Deora',
        speakerDesignation: 'Cloud Support Engineer, AWS (Gurugram)',
        speakerBio: speakerBioText,
      },
    }
  );
  console.log('3. MongoDB speakerBio synced');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
