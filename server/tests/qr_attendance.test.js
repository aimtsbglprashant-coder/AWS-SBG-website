import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { EventRegistration } from '../src/models/EventRegistration.js';
import { Attendance } from '../src/models/Attendance.js';

const hashPassToken = (rawToken) =>
  crypto.createHash('sha256').update(String(rawToken).trim()).digest('hex');

let server;
let baseUrl;
let adminToken = '';
let upcomingEventId = '';
let pastEventId = '';

const uniqueSuffix = Date.now().toString().slice(-6);
const studentA = {
  participantName: 'Aarav TestBuilder',
  email: `aarav.qr.${uniqueSuffix}@aimt.edu.in`,
  rollNumber: `QR${uniqueSuffix}01`
};
const studentB = {
  participantName: 'Diya TestBuilder',
  email: `diya.qr.${uniqueSuffix}@aimt.edu.in`,
  rollNumber: `QR${uniqueSuffix}02`
};
const studentPending = {
  participantName: 'Pending User',
  email: `pending.qr.${uniqueSuffix}@aimt.edu.in`,
  rollNumber: `QR${uniqueSuffix}03`
};
const formulaUser = {
  participantName: `=cmd|'/C calc'!A0 ${uniqueSuffix}`,
  email: `formula.qr.${uniqueSuffix}@aimt.edu.in`,
  rollNumber: `QR${uniqueSuffix}04`
};

const createdRegIds = [];
let studentAConfirmation = {};
let studentBConfirmation = {};
let scanTokenA = '';
let scanTokenB = '';

test.before(async () => {
  await connectDB();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  // Fetch events & admin token
  const [eventsRes, loginRes] = await Promise.all([
    fetch(`${baseUrl}/api/events`),
    fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@awssbg-aimt.org',
        password: 'AwsSbg@Aimt2026!'
      })
    })
  ]);

  const eventsData = await eventsRes.json();
  assert.equal(eventsRes.status, 200);
  assert.ok(eventsData.upcoming.length > 0, 'Need an upcoming event');
  assert.ok(eventsData.past.length > 0, 'Need a past event for wrong-event checks');
  upcomingEventId = eventsData.upcoming[0]._id;
  pastEventId = eventsData.past[0]._id;

  const loginData = await loginRes.json();
  assert.equal(loginRes.status, 200);
  adminToken = loginData.token;
});

test.after(async () => {
  // Clean up test fixtures without affecting real records
  if (createdRegIds.length > 0) {
    await Attendance.deleteMany({ registrationId: { $in: createdRegIds } });
    await EventRegistration.deleteMany({ _id: { $in: createdRegIds } });
  }
  await Attendance.deleteMany({
    normalizedEmail: {
      $in: [studentA.email, studentB.email, studentPending.email, formulaUser.email].map((e) =>
        e.toLowerCase()
      )
    }
  });
  await EventRegistration.deleteMany({
    normalizedEmail: {
      $in: [studentA.email, studentB.email, studentPending.email, formulaUser.email].map((e) =>
        e.toLowerCase()
      )
    }
  });

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
});

test('1. Confirming two registrations issues distinct CSPRNG QR passes with zero PII leaked', async () => {
  // Student A: Step 1 -> Step 2 confirm (using /register/confirm alias used by frontend)
  const initA = await fetch(`${baseUrl}/api/events/${upcomingEventId}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(studentA)
  });
  assert.equal(initA.status, 201);
  const initAData = await initA.json();
  createdRegIds.push(initAData.registrationId);

  const confirmA = await fetch(`${baseUrl}/api/events/${upcomingEventId}/register/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      registrationId: initAData.registrationId,
      continuationToken: initAData.continuationToken,
      meetupConfirmed: true
    })
  });
  assert.equal(confirmA.status, 200);
  const confirmAData = await confirmA.json();
  assert.equal(confirmAData.success, true);
  assert.ok(confirmAData.pass, 'Pass payload must be returned on confirmation');
  assert.ok(confirmAData.pass.qrCodeDataUrl.startsWith('data:image/png;base64,'));
  assert.equal(confirmAData.pass.registrationStatus, 'PARTICIPANT_CONFIRMED');
  assert.equal(confirmAData.pass.attendanceStatus, 'ABSENT');
  assert.equal(confirmAData.pass.attendanceTokenHash, undefined);
  assert.equal(confirmAData.registration.attendanceTokenHash, undefined);
  studentAConfirmation = confirmAData;

  // Student B: Step 1 -> Step 2 confirm (using canonical /registration/confirm route)
  const initB = await fetch(`${baseUrl}/api/events/${upcomingEventId}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(studentB)
  });
  assert.equal(initB.status, 201);
  const initBData = await initB.json();
  createdRegIds.push(initBData.registrationId);

  const confirmB = await fetch(`${baseUrl}/api/events/registration/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      registrationId: initBData.registrationId,
      continuationToken: initBData.continuationToken,
      meetupConfirmed: true
    })
  });
  assert.equal(confirmB.status, 200);
  const confirmBData = await confirmB.json();
  assert.ok(confirmBData.pass.qrCodeDataUrl.startsWith('data:image/png;base64,'));
  assert.notEqual(
    confirmBData.pass.qrCodeDataUrl,
    confirmAData.pass.qrCodeDataUrl,
    'Every participant must receive a unique QR image'
  );
  studentBConfirmation = confirmBData;

  const [docA, docB] = await Promise.all([
    EventRegistration.findById(initAData.registrationId).lean(),
    EventRegistration.findById(initBData.registrationId).lean()
  ]);
  assert.ok(docA.attendanceTokenHash && docA.attendanceTokenHash.length === 64);
  assert.ok(docB.attendanceTokenHash && docB.attendanceTokenHash.length === 64);
  assert.notEqual(docA.attendanceTokenHash, docB.attendanceTokenHash);
});

test('2. Retrieving QR pass by email + roll is idempotent and enforces registration confirmation', async () => {
  const res1 = await fetch(`${baseUrl}/api/events/${upcomingEventId}/registration/pass`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: studentA.email.toUpperCase(),
      rollNumber: studentA.rollNumber.toLowerCase()
    })
  });
  assert.equal(res1.status, 200);
  const data1 = await res1.json();
  assert.equal(data1.pass.qrCodeDataUrl, studentAConfirmation.pass.qrCodeDataUrl);

  const regCount = await EventRegistration.countDocuments({
    eventId: upcomingEventId,
    normalizedEmail: studentA.email.toLowerCase()
  });
  assert.equal(regCount, 1, 'Reopening pass must not create duplicate registrations');

  // Pending Meetup participant cannot obtain a pass
  const initPending = await fetch(`${baseUrl}/api/events/${upcomingEventId}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(studentPending)
  });
  assert.equal(initPending.status, 201);
  const pendingData = await initPending.json();
  createdRegIds.push(pendingData.registrationId);

  const pendingPassRes = await fetch(`${baseUrl}/api/events/${upcomingEventId}/registration/pass`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: studentPending.email,
      rollNumber: studentPending.rollNumber
    })
  });
  assert.equal(pendingPassRes.status, 403);

  // Unknown participant lookup returns 404
  const unknownRes = await fetch(`${baseUrl}/api/events/${upcomingEventId}/registration/pass`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: `nobody.${uniqueSuffix}@aimt.edu.in`,
      rollNumber: '0000000000'
    })
  });
  assert.equal(unknownRes.status, 404);
});

test('3. Admin QR scanner blocks unauthenticated/invalid/wrong-event/revoked/pending scans and marks valid scans cleanly', async () => {
  // Bind deterministic CSPRNG pass tokens to verified registrations for scanner verification assertions
  scanTokenA = `sbg_pass_${crypto.randomBytes(32).toString('hex')}`;
  scanTokenB = `sbg_pass_${crypto.randomBytes(32).toString('hex')}`;
  await Promise.all([
    EventRegistration.updateOne(
      { _id: studentAConfirmation.pass.registrationId },
      { $set: { attendanceTokenHash: hashPassToken(scanTokenA) } }
    ),
    EventRegistration.updateOne(
      { _id: studentBConfirmation.pass.registrationId },
      { $set: { attendanceTokenHash: hashPassToken(scanTokenB) } }
    )
  ]);

  // 3a. Unauthorized scan attempt without JWT
  const noAuthRes = await fetch(`${baseUrl}/api/attendance/admin/scan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ eventId: upcomingEventId, qrToken: scanTokenA })
  });
  assert.equal(noAuthRes.status, 401);

  // 3b. Invalid/tampered QR code
  const badQrRes = await fetch(`${baseUrl}/api/attendance/admin/scan`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      eventId: upcomingEventId,
      qrToken: `sbg_pass_${'f'.repeat(64)}`
    })
  });
  assert.equal(badQrRes.status, 404);
  const badQrData = await badQrRes.json();
  assert.equal(badQrData.message, 'Invalid or Unrecognized QR Code');

  // 3c. Wrong event rejection
  const wrongEventRes = await fetch(`${baseUrl}/api/attendance/admin/scan`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      eventId: pastEventId,
      qrToken: scanTokenA
    })
  });
  assert.equal(wrongEventRes.status, 400);
  const wrongEventData = await wrongEventRes.json();
  assert.equal(wrongEventData.code, 'WRONG_EVENT');

  // 3d. Revoked token rejection
  await EventRegistration.updateOne(
    { _id: studentAConfirmation.pass.registrationId },
    { $set: { qrTokenRevoked: true } }
  );
  const revokedRes = await fetch(`${baseUrl}/api/attendance/admin/scan`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({ eventId: upcomingEventId, qrToken: scanTokenA })
  });
  assert.equal(revokedRes.status, 403);
  await EventRegistration.updateOne(
    { _id: studentAConfirmation.pass.registrationId },
    { $set: { qrTokenRevoked: false } }
  );

  // 3e. Valid scan for Student A marks attendance
  const validRes = await fetch(`${baseUrl}/api/attendance/admin/scan`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({ eventId: upcomingEventId, qrToken: scanTokenA })
  });
  assert.equal(validRes.status, 200);
  const validData = await validRes.json();
  assert.equal(validData.success, true);
  assert.equal(validData.message, 'Attendance Marked Successfully');
  assert.equal(validData.participant.rollNumber, studentA.rollNumber);

  // Verify DB state updated on registration too
  const updatedRegA = await EventRegistration.findById(studentAConfirmation.pass.registrationId).lean();
  assert.equal(updatedRegA.attendanceStatus, 'PRESENT');
  assert.ok(updatedRegA.checkedInAt);

  // 3f. Sequential duplicate scan returns 409 warning with original timestamp
  const dupRes = await fetch(`${baseUrl}/api/attendance/admin/scan`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({ eventId: upcomingEventId, qrToken: scanTokenA })
  });
  assert.equal(dupRes.status, 409);
  const dupData = await dupRes.json();
  assert.equal(dupData.code, 'ALREADY_ATTENDED');
  assert.ok(dupData.participant.attendedAt);

  // 3g. Simultaneous concurrent duplicate scans for Student B create only ONE attendance document
  const [r1, r2, r3] = await Promise.all(
    [1, 2, 3].map(() =>
      fetch(`${baseUrl}/api/attendance/admin/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ eventId: upcomingEventId, qrToken: scanTokenB })
      })
    )
  );
  const statuses = [r1.status, r2.status, r3.status].sort((a, b) => a - b);
  assert.deepEqual(statuses, [200, 409, 409], 'Parallel scans must allow strictly 1 success and reject duplicates');

  const countB = await Attendance.countDocuments({
    eventId: upcomingEventId,
    registrationId: studentBConfirmation.pass.registrationId
  });
  assert.equal(countB, 1);
});

test('4. Admin Overview stats, filtering, token privacy, and formula-safe CSV export work properly', async () => {
  //Unauthorized overview check
  const noAuthOverview = await fetch(
    `${baseUrl}/api/attendance/admin/overview?eventId=${upcomingEventId}`
  );
  assert.equal(noAuthOverview.status, 401);

  const overviewRes = await fetch(
    `${baseUrl}/api/attendance/admin/overview?eventId=${upcomingEventId}&search=${encodeURIComponent(studentA.rollNumber)}`,
    {
      headers: { Authorization: `Bearer ${adminToken}` }
    }
  );
  assert.equal(overviewRes.status, 200);
  const overviewData = await overviewRes.json();
  assert.equal(overviewData.success, true);
  assert.ok(overviewData.stats.totalRegistered >= 2);
  assert.ok(overviewData.stats.totalAttended >= 2);
  assert.equal(overviewData.records.length, 1);
  assert.equal(overviewData.records[0].attendanceStatus, 'PRESENT');
  assert.equal(overviewData.records[0].attendanceTokenHash, undefined);
  assert.equal(overviewData.records[0].attendanceQrDataUrl, undefined);

  // Add manual formula-injection test record and confirm CSV prefixes '=' with "'"
  const manualRes = await fetch(`${baseUrl}/api/attendance/admin/manual`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      eventId: upcomingEventId,
      participantName: formulaUser.participantName,
      rollNumber: formulaUser.rollNumber,
      email: formulaUser.email
    })
  });
  assert.equal(manualRes.status, 201);

  const csvRes = await fetch(
    `${baseUrl}/api/attendance/admin/export?eventId=${upcomingEventId}`,
    {
      headers: { Authorization: `Bearer ${adminToken}` }
    }
  );
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.ok(
    csvText.includes(`"'=cmd|'/C calc'!A0 ${uniqueSuffix}"`),
    'CSV export must escape formula-prefixed cells'
  );
});
