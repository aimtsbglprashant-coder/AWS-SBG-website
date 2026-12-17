import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { Admin } from '../src/models/Admin.js';
import { generateStrongTestPassword } from './testAuthHelper.js';

let server;
let baseUrl;
const createdAdminIds = [];

test.before(async () => {
  await connectDB();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (createdAdminIds.length > 0) {
    await Admin.deleteMany({ _id: { $in: createdAdminIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
});

test('1. Legacy hardcoded default admin credentials are rejected', async () => {
  const res = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@awssbg-aimt.org',
      password: 'AwsSbg@Aimt2026!'
    })
  });
  assert.equal(res.status, 401);
});

test('2. Weak passwords and NoSQL operator payloads are rejected', async () => {
  await assert.rejects(
    () =>
      Admin.create({
        name: 'Weak Admin',
        email: `weak.${crypto.randomBytes(3).toString('hex')}@awssbg-aimt.test`,
        password: 'password123',
        role: 'admin'
      }),
    /Password must/
  );

  const sqliRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: { $ne: null },
      password: { $ne: null }
    })
  });
  assert.equal(sqliRes.status, 400);
});

test('3. Five failed login attempts trigger temporary account lockout (423 Locked)', async () => {
  const email = `lockout.${crypto.randomBytes(4).toString('hex')}@awssbg-aimt.test`;
  const password = generateStrongTestPassword();
  const admin = await Admin.create({
    name: 'Lockout Test Admin',
    email,
    password,
    role: 'admin'
  });
  createdAdminIds.push(admin._id);

  for (let i = 1; i <= 4; i++) {
    const res = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'WrongPassword!123' })
    });
    assert.equal(res.status, 401);
  }

  // 5th failure triggers lock
  const fifthRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'WrongPassword!123' })
  });
  assert.equal(fifthRes.status, 423);
  const fifthData = await fifthRes.json();
  assert.equal(fifthData.code, 'ACCOUNT_LOCKED');

  // Even the valid password is blocked while locked
  const duringLockRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  assert.equal(duringLockRes.status, 423);
});

test('4. Logout revokes JWT server-side via tokenVersion increment', async () => {
  const email = `revoke.${crypto.randomBytes(4).toString('hex')}@awssbg-aimt.test`;
  const password = generateStrongTestPassword();
  const admin = await Admin.create({
    name: 'Session Revoke Admin',
    email,
    password,
    role: 'superadmin'
  });
  createdAdminIds.push(admin._id);

  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();
  assert.ok(token);

  const meBefore = await fetch(`${baseUrl}/api/admin/me`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(meBefore.status, 200);

  const logoutRes = await fetch(`${baseUrl}/api/admin/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(logoutRes.status, 200);

  // Old JWT is immediately rejected after server-side logout
  const meAfter = await fetch(`${baseUrl}/api/admin/me`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(meAfter.status, 401);
});

test('5. Password rotation enforces strength, invalidates prior JWTs, and accepts new credentials', async () => {
  const email = `rotate.${crypto.randomBytes(4).toString('hex')}@awssbg-aimt.test`;
  const oldPassword = generateStrongTestPassword();
  const newPassword = generateStrongTestPassword();
  const admin = await Admin.create({
    name: 'Password Rotate Admin',
    email,
    password: oldPassword,
    role: 'superadmin'
  });
  createdAdminIds.push(admin._id);

  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: oldPassword })
  });
  assert.equal(loginRes.status, 200);
  const { token: oldToken } = await loginRes.json();

  // Weak new password rejected
  const weakChange = await fetch(`${baseUrl}/api/admin/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${oldToken}`
    },
    body: JSON.stringify({ currentPassword: oldPassword, newPassword: 'weak' })
  });
  assert.equal(weakChange.status, 400);

  // Valid rotation succeeds
  const rotateRes = await fetch(`${baseUrl}/api/admin/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${oldToken}`
    },
    body: JSON.stringify({ currentPassword: oldPassword, newPassword })
  });
  assert.equal(rotateRes.status, 200);
  const { token: freshToken } = await rotateRes.json();
  assert.ok(freshToken);

  // Old token revoked; fresh token accepted
  const checkOld = await fetch(`${baseUrl}/api/admin/me`, {
    headers: { Authorization: `Bearer ${oldToken}` }
  });
  assert.equal(checkOld.status, 401);

  const checkFresh = await fetch(`${baseUrl}/api/admin/me`, {
    headers: { Authorization: `Bearer ${freshToken}` }
  });
  assert.equal(checkFresh.status, 200);

  // Old password rejected, new password succeeds
  const oldPwdLogin = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: oldPassword })
  });
  assert.equal(oldPwdLogin.status, 401);

  const newPwdLogin = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: newPassword })
  });
  assert.equal(newPwdLogin.status, 200);
});
