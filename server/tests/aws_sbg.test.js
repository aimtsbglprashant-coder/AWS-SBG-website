import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';

let server;
let baseUrl;
let adminToken = '';
let upcomingEventId = '';
let pastEventId = '';
let testEventToken = '';

test.before(async () => {
  await connectDB();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
});

test('1. Public Stats Endpoint returns real DB metrics', async () => {
  const res = await fetch(`${baseUrl}/api/dashboard/public-stats`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.success, true);
  assert.ok(typeof data.stats.totalEvents === 'number');
  assert.ok(typeof data.stats.totalCertificates === 'number');
});

test('2. Public Events Endpoint returns seeded events and captures test event', async () => {
  const res = await fetch(`${baseUrl}/api/events`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.success, true);
  assert.ok(Array.isArray(data.upcoming));
  assert.ok(Array.isArray(data.past));

  assert.ok(data.upcoming.length > 0, 'Must have seeded upcoming events');
  assert.ok(data.past.length > 0, 'Must have seeded past events');

  const upcoming = data.upcoming[0];
  const past = data.past.find((e) => e.slug.includes('cloud-quest')) || data.past[0];

  upcomingEventId = upcoming._id;
  pastEventId = past._id;
  testEventToken = past.qrSecretToken || upcoming.qrSecretToken;
});

test('3. Team Leadership strictly returns ONLY 3 positions (Faculty Advisor, Deputy HOD, HOD)', async () => {
  const res = await fetch(`${baseUrl}/api/team`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.success, true);
  assert.equal(data.team.length, 3, 'Must strictly have only 3 leadership profiles');

  const designations = data.team.map((t) => t.designation);
  assert.ok(designations.includes('Faculty Advisor'));
  assert.ok(designations.includes('Deputy HOD – CSE Department'));
  assert.ok(designations.includes('HOD – CSE Department'));
});

test('4. Admin Authentication returns valid JWT token', async () => {
  const res = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@awssbg-aimt.org',
      password: 'AwsSbg@Aimt2026!'
    })
  });

  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.success, true);
  assert.ok(data.token);
  adminToken = data.token;
});

test('5. Two-Step External Meetup Registration Flow', async () => {
  const uniqueRoll = `TEST_${Date.now()}`;
  const testEmail = `builder_${Date.now()}@aimt.edu.in`;

  // Step 1: Initiate registration on open upcoming event
  const initRes = await fetch(`${baseUrl}/api/events/${upcomingEventId}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      participantName: 'Rahul Verma',
      email: testEmail,
      rollNumber: uniqueRoll,
      branch: 'CSE',
      yearOfStudy: '3rd'
    })
  });

  assert.equal(initRes.status, 201);
  const initData = await initRes.json();
  assert.equal(initData.success, true);
  assert.ok(initData.meetupUrl);
  assert.ok(initData.continuationToken);
  assert.ok(initData.registrationId);

  // Step 2: Confirm with declaration checkbox
  const confirmRes = await fetch(`${baseUrl}/api/events/registration/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      registrationId: initData.registrationId,
      continuationToken: initData.continuationToken,
      meetupConfirmed: true
    })
  });

  assert.equal(confirmRes.status, 200);
  const confirmData = await confirmRes.json();
  assert.equal(confirmData.success, true);
  assert.equal(confirmData.registration.registrationStatus, 'PARTICIPANT_CONFIRMED');

  // Verify duplicate registration rejection
  const dupRes = await fetch(`${baseUrl}/api/events/${upcomingEventId}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      participantName: 'Rahul Verma',
      email: testEmail,
      rollNumber: uniqueRoll
    })
  });
  assert.equal(dupRes.status, 400);
});

test('6. QR Attendance Verification and Duplicate Prevention', async () => {
  const uniqueRoll = `ATT_${Date.now()}`;
  const testEmail = `attendee_${Date.now()}@aimt.edu.in`;

  // Scan and mark attendance
  const verifyRes = await fetch(`${baseUrl}/api/attendance/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventId: pastEventId,
      token: testEventToken,
      participantName: 'Deepika Rao',
      email: testEmail,
      rollNumber: uniqueRoll,
      branch: 'CSE',
      yearOfStudy: '4th'
    })
  });

  assert.equal(verifyRes.status, 200);
  const verifyData = await verifyRes.json();
  assert.equal(verifyData.success, true);
  assert.ok(verifyData.attendance);

  // Attempt duplicate scan
  const dupVerifyRes = await fetch(`${baseUrl}/api/attendance/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventId: pastEventId,
      token: testEventToken,
      participantName: 'Deepika Rao',
      email: testEmail,
      rollNumber: uniqueRoll
    })
  });
  assert.equal(dupVerifyRes.status, 400);
});

test('7. Integrated CertifyHub Certificate Retrieval & Streaming Preview', async () => {
  // Ephemeral test certificate creation
  const pdfBuffer = Buffer.from('%PDF-1.4\n%TEST CERTIFICATE\n%%EOF');
  const blob = new Blob([pdfBuffer], { type: 'application/pdf' });
  const formData = new FormData();
  formData.append('eventId', pastEventId);
  formData.append('participantName', 'Test Learner');
  formData.append('email', 'test.learner@aimt.edu.in');
  formData.append('rollNumber', 'TESTCERT01');
  formData.append('certificateType', 'Certificate of Participation');
  formData.append('pdf', blob, 'test_cert.pdf');

  const uploadRes = await fetch(`${baseUrl}/api/certificates/admin/upload-single`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: formData
  });
  assert.equal(uploadRes.status, 201);
  const uploadData = await uploadRes.json();
  const createdCertId = uploadData.certificate._id;

  // Lookup newly issued certificate
  const lookupRes = await fetch(`${baseUrl}/api/certificates/lookup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventId: pastEventId,
      email: 'test.learner@aimt.edu.in',
      rollNumber: 'TESTCERT01'
    })
  });

  assert.equal(lookupRes.status, 200);
  const lookupData = await lookupRes.json();
  assert.equal(lookupData.success, true);
  assert.equal(lookupData.certificate.rollNumber, 'TESTCERT01');
  assert.ok(lookupData.accessToken);

  // Stream preview from MongoDB GridFS
  const streamRes = await fetch(
    `${baseUrl}/api/certificates/${lookupData.certificate.id}/preview?token=${lookupData.accessToken}`
  );
  assert.equal(streamRes.status, 200);
  assert.equal(streamRes.headers.get('content-type'), 'application/pdf');

  // Clean up ephemeral test certificate
  await fetch(`${baseUrl}/api/certificates/admin/${createdCertId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` }
  });

  // Verify non-existent certificate lookup returns friendly 404
  const notFoundRes = await fetch(`${baseUrl}/api/certificates/lookup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventId: pastEventId,
      email: 'unknown@example.com',
      rollNumber: '999999999'
    })
  });
  assert.equal(notFoundRes.status, 404);
});

test('8. Admin CSV Exports & Protected Metrics', async () => {
  // Admin stats
  const statsRes = await fetch(`${baseUrl}/api/dashboard/stats`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(statsRes.status, 200);
  const statsData = await statsRes.json();
  assert.equal(statsData.success, true);

  // Export registrations CSV
  const regCsvRes = await fetch(`${baseUrl}/api/events/admin/registrations/export`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(regCsvRes.status, 200);
  assert.ok(regCsvRes.headers.get('content-type').includes('text/csv'));

  // Export attendance CSV
  const attCsvRes = await fetch(`${baseUrl}/api/attendance/admin/export?eventId=${pastEventId}`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(attCsvRes.status, 200);
  assert.ok(attCsvRes.headers.get('content-type').includes('text/csv'));

  // Export certificates CSV
  const certCsvRes = await fetch(`${baseUrl}/api/certificates/admin/export`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(certCsvRes.status, 200);
  assert.ok(certCsvRes.headers.get('content-type').includes('text/csv'));
});

test('9. Public Contact Inquiry Submission', async () => {
  const contactRes = await fetch(`${baseUrl}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Ananya Gupta',
      email: 'ananya.g@gmail.com',
      subject: 'Speaker Session on AWS Bedrock',
      category: 'Workshop Proposal',
      message: 'Hello AWS SBG AIMT team, I would like to propose a hands-on session on generative AI using Amazon Bedrock.'
    })
  });

  assert.equal(contactRes.status, 201);
  const contactData = await contactRes.json();
  assert.equal(contactData.success, true);
});
