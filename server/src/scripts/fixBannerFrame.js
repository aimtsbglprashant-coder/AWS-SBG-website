import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function getRawPosterDataUrl(currentVal, publicDir) {
  // Agar pehle se SVG wrapper laga ho toh andar se original image nikaal lo
  if (currentVal && currentVal.startsWith('data:image/svg+xml;base64,')) {
    const decoded = Buffer.from(
      currentVal.replace('data:image/svg+xml;base64,', ''),
      'base64'
    ).toString('utf8');
    const match = decoded.match(/data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+/);
    if (match) return match[0];
  }

  // Agar raw raster Data URL MongoDB mein hai toh wahi use karo
  if (currentVal && /^data:image\/(?:png|jpeg|jpg|webp);base64,/.test(currentVal)) {
    return currentVal;
  }

  // Fallback: client/public folder se original file uthao
  if (fs.existsSync(publicDir)) {
    const files = fs.readdirSync(publicDir);
    const match = files.find(
      (f) => /\.(png|jpe?g|webp)$/i.test(f) && /cloud|quest|banner|poster|event|whatsapp/i.test(f)
    );
    if (match) {
      const full = path.join(publicDir, match);
      const ext = path.extname(full).toLowerCase();
      const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      return `data:${mime};base64,${fs.readFileSync(full).toString('base64')}`;
    }
  }
  throw new Error('Poster image nahi mili!');
}

function buildWideUncroppedBanner(rawDataUrl) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1960" height="800" viewBox="0 0 1960 800">
  <defs>
    <clipPath id="bannerClip">
      <rect x="0" y="0" width="1960" height="800" />
    </clipPath>
    <filter id="ambBlur" filterUnits="userSpaceOnUse" x="-40" y="-40" width="2040" height="880">
      <feGaussianBlur stdDeviation="28" />
    </filter>
    <filter id="posterShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="6" stdDeviation="16" flood-color="#000000" flood-opacity="0.75" />
    </filter>
    <linearGradient id="sideFade" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0B0E14" stop-opacity="0.88" />
      <stop offset="28%" stop-color="#0B0E14" stop-opacity="0.42" />
      <stop offset="50%" stop-color="#0B0E14" stop-opacity="0.12" />
      <stop offset="72%" stop-color="#0B0E14" stop-opacity="0.42" />
      <stop offset="100%" stop-color="#0B0E14" stop-opacity="0.88" />
    </linearGradient>
    <image id="poster" x="0" y="0" width="1200" height="800" preserveAspectRatio="xMidYMid meet" href="${rawDataUrl}" />
  </defs>
  <g clip-path="url(#bannerClip)">
    <rect x="0" y="0" width="1960" height="800" fill="#0B0E14" />
    <g filter="url(#ambBlur)" opacity="0.45">
      <use href="#poster" xlink:href="#poster" transform="translate(-1120, -1000) scale(3.5)" />
    </g>
    <rect x="0" y="0" width="1960" height="800" fill="url(#sideFade)" />
    <g filter="url(#posterShadow)">
      <use href="#poster" xlink:href="#poster" transform="translate(404, 16) scale(0.96)" />
    </g>
  </g>
</svg>`;

  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const eventsCol = mongoose.connection.db.collection('events');

  const event = await eventsCol.findOne({ title: 'AWS Cloud Quest Webinar' });
  if (!event) throw new Error('Event nahi mila!');

  const publicDir = path.resolve(__dirname, '../../../client/public');
  const rawPoster = getRawPosterDataUrl(event.coverImage, publicDir);
  const framedBanner = buildWideUncroppedBanner(rawPoster);

  await eventsCol.updateOne(
    { _id: event._id },
    { $set: { coverImage: framedBanner } }
  );

  // Localhost par bhi coverImage ko standard object-cover rakho taaki Vercel jaisa exact frame dikhe
  for (const rel of ['../../../client/src/pages/Events.jsx', '../../../client/src/pages/EventDetail.jsx']) {
    const p = path.resolve(__dirname, rel);
    if (fs.existsSync(p)) {
      const updated = fs
        .readFileSync(p, 'utf8')
        .replace(/(src=\{event\.coverImage\}[\s\S]{0,160}?)object-contain/g, '$1object-cover');
      fs.writeFileSync(p, updated);
    }
  }

  console.log('✅ Wide uncropped banner frame MongoDB mein save ho gaya!');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
