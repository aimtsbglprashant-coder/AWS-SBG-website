import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../../..');
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function run() {
  console.log('=== 1. GIT & CLIENT API CONFIG ===');
  try {
    console.log(execSync('git remote -v && git log -n 3 --oneline', { cwd: rootDir }).toString().trim());
  } catch (e) {
    console.log('Git info error:', e.message);
  }

  for (const rel of ['client/src/api/axios.js', 'vercel.json', 'client/vercel.json', 'client/.env', 'client/.env.production']) {
    const p = path.join(rootDir, rel);
    if (fs.existsSync(p)) {
      console.log(`--- ${rel} ---`);
      console.log(fs.readFileSync(p, 'utf8').trim());
    }
  }

  console.log('\n=== 2. LIVE VERCEL BUNDLE & API TEST ===');
  const liveSite = 'https://aws-sbg-website-blond.vercel.app';
  const html = await fetch(liveSite).then((r) => r.text());
  const scriptMatch = html.match(/\/assets\/[^"']+\.js/);
  let apiCandidates = [liveSite];

  if (scriptMatch) {
    console.log('Live JS Bundle:', scriptMatch[0]);
    const js = await fetch(liveSite + scriptMatch[0]).then((r) => r.text());
    const urls = [...new Set(js.match(/https?:\/\/[a-zA-Z0-9.-]+(?::\d+)?/g) || [])].filter(
      (u) => !u.includes('w3.org') && !u.includes('reactjs') && !u.includes('lucide')
    );
    console.log('URLs in Live Bundle:', urls);
    for (const u of urls) {
      if (u.includes('onrender') || u.includes('railway') || u.includes('vercel') || u.includes('api') || u.includes('aws')) {
        apiCandidates.push(u);
      }
    }
    const lookupIdx = js.indexOf('/api/certificates/lookup');
    if (lookupIdx !== -1) {
      console.log('Live Lookup Snippet:', js.slice(Math.max(0, lookupIdx - 120), lookupIdx + 220));
    }
  }

  apiCandidates = [...new Set(apiCandidates)];
  for (const base of apiCandidates) {
    try {
      const evRes = await fetch(`${base}/api/events`);
      const evText = await evRes.text();
      console.log(`\n[GET ${base}/api/events] -> Status ${evRes.status}`);
      console.log('Body preview:', evText.slice(0, 220));

      let eventId = '6b0d8a6305f14177f0132737';
      try {
        const parsed = JSON.parse(evText);
        const list = parsed.events || parsed.data || [];
        if (list[0]?._id) eventId = list[0]._id;
      } catch {}

      const lkRes = await fetch(`${base}/api/certificates/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          email: 'amanraj76548094@gmail.com',
          rollNumber: '2503630100020',
        }),
      });
      console.log(`[POST ${base}/api/certificates/lookup] (eventId=${eventId}) -> Status ${lkRes.status}`);
      console.log('Lookup response:', (await lkRes.text()).slice(0, 300));
    } catch (err) {
      console.log(`[Error testing ${base}]:`, err.message);
    }
  }

  console.log('\n=== 3. LOCAL ENV MONGODB COLLECTIONS ===');
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const cols = await mongoose.connection.db.listCollections().toArray();
  for (const c of cols) {
    const cnt = await mongoose.connection.db.collection(c.name).countDocuments();
    console.log(` - ${c.name}: ${cnt}`);
  }
  await mongoose.disconnect();
}

run().catch((e) => console.error(e));
