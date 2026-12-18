import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Admin, validateStrongPassword } from '../models/Admin.js';

const [, , emailArg, passwordArg, nameArg = 'AWS SBG Lead Administrator'] = process.argv;

async function main() {
  if (!emailArg || !passwordArg) {
    console.error('Usage: node src/scripts/provisionAdmin.js <admin-email> <strong-password> [name]');
    process.exit(1);
  }

  const pwdCheck = validateStrongPassword(passwordArg);
  if (!pwdCheck.valid) {
    console.error(`Password rejected: ${pwdCheck.message}`);
    process.exit(1);
  }

  await connectDB();

  const normalizedEmail = emailArg.toLowerCase().trim();
  let admin = await Admin.findOne({ email: normalizedEmail });

  if (admin) {
    admin.name = nameArg;
    admin.password = passwordArg;
    admin.role = 'superadmin';
    admin.failedLoginAttempts = 0;
    admin.lockUntil = null;
    admin.tokenVersion = (admin.tokenVersion || 0) + 1;
    await admin.save();
    console.log(`[Provision] Updated credentials and rotated active sessions for: ${admin.email}`);
  } else {
    admin = await Admin.create({
      name: nameArg,
      email: normalizedEmail,
      password: passwordArg,
      role: 'superadmin'
    });
    console.log(`[Provision] Created superadmin account: ${admin.email}`);
  }

  await mongoose.connection.close();
}

main().catch(async (err) => {
  console.error('[Provision] Error:', err.message);
  try {
    await mongoose.connection.close();
  } catch {
    // ignore
  }
  process.exit(1);
});
