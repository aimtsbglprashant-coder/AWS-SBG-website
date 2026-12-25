import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { DeskAccount, validateDeskPassword } from '../models/DeskAccount.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parseArgs = (argv) => {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const stripped = token.slice(2);
    const eqIndex = stripped.indexOf('=');
    if (eqIndex !== -1) {
      const key = stripped.slice(0, eqIndex);
      const val = stripped.slice(eqIndex + 1);
      args[key] = val;
    } else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) {
      args[stripped] = argv[i + 1];
      i += 1;
    } else {
      args[stripped] = true;
    }
  }
  return args;
};

const run = async () => {
  const args = parseArgs(process.argv.slice(2));
  const mongoUri = (process.env.MONGO_URI || process.env.MONGODB_URI || '').trim();

  if (!mongoUri) {
    console.error('Error: MONGO_URI (or MONGODB_URI) is missing in server/.env.');
    process.exit(1);
  }

  const email = String(args.email || process.env.DESK_EMAIL || '').trim().toLowerCase();
  const name = String(args.name || process.env.DESK_NAME || 'Scan Desk Operator').trim();
  const password = String(args.password || process.env.DESK_PASSWORD || '');
  const eventsRaw = String(args.events || process.env.DESK_EVENT_IDS || '').trim();
  const deactivate = Boolean(args.deactivate);

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    console.error(
      'Usage: node server/src/scripts/provisionDeskAccount.js --email desk@example.com --password "StrongPassword123" --name "Gate A Desk" [--events id1,id2] [--deactivate]'
    );
    process.exit(1);
  }

  const allowedEventIds = eventsRaw
    ? eventsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  for (const evId of allowedEventIds) {
    if (!mongoose.Types.ObjectId.isValid(evId)) {
      console.error(`Error: Invalid event ObjectId "${evId}".`);
      process.exit(1);
    }
  }

  if (!deactivate) {
    const strength = validateDeskPassword(password);
    if (!strength.valid) {
      console.error(`Error: ${strength.message}`);
      process.exit(1);
    }
  }

  await mongoose.connect(mongoUri);
  try {
    let account = await DeskAccount.findOne({ email });

    if (deactivate) {
      if (!account) {
        console.error(`No desk account found for ${email}.`);
        process.exitCode = 1;
        return;
      }
      account.isActive = false;
      account.tokenVersion = (account.tokenVersion || 0) + 1;
      await account.save();
      console.log(`Deactivated desk account: ${email} (active sessions revoked).`);
      return;
    }

    if (account) {
      account.name = name || account.name;
      account.password = password;
      account.isActive = true;
      account.tokenVersion = (account.tokenVersion || 0) + 1;
      if (args.events !== undefined || process.env.DESK_EVENT_IDS !== undefined) {
        account.allowedEventIds = allowedEventIds;
      }
      await account.save();
      console.log(
        `Updated desk account: ${account.email} (${account.name}) | eventScope: ${
          account.allowedEventIds.length ? account.allowedEventIds.join(', ') : 'ALL EVENTS'
        }`
      );
    } else {
      account = await DeskAccount.create({
        name,
        email,
        password,
        isActive: true,
        allowedEventIds
      });
      console.log(
        `Created desk account: ${account.email} (${account.name}) | eventScope: ${
          account.allowedEventIds.length ? account.allowedEventIds.join(', ') : 'ALL EVENTS'
        }`
      );
    }
  } finally {
    await mongoose.disconnect();
  }
};

run().catch((err) => {
  console.error('Provisioning failed:', err?.message || err);
  process.exit(1);
});
