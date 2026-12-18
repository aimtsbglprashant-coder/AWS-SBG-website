import crypto from 'crypto';
import { Admin } from '../src/models/Admin.js';

export const generateStrongTestPassword = () =>
  `Tst@${crypto.randomBytes(6).toString('hex')}A1!`;

export async function createAndLoginTestAdmin(baseUrl) {
  const email = `test.admin.${crypto.randomBytes(4).toString('hex')}@awssbg-aimt.test`;
  const password = generateStrongTestPassword();

  const admin = await Admin.create({
    name: 'Test Admin Runner',
    email,
    password,
    role: 'superadmin'
  });

  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  if (loginRes.status !== 200) {
    throw new Error(`Test admin login failed with status ${loginRes.status}`);
  }

  const loginData = await loginRes.json();
  return {
    adminId: admin._id,
    email,
    password,
    token: loginData.token
  };
}

export async function cleanupTestAdmin(adminId) {
  if (!adminId) return;
  await Admin.findByIdAndDelete(adminId);
}
