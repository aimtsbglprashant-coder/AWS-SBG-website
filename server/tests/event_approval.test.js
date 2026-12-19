import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { Event } from '../src/models/Event.js';
import { EventRegistration } from '../src/models/EventRegistration.js';
import { Attendance } from '../src/models/Attendance.js';
import { createAndLoginTestAdmin, cleanupTestAdmin } from './testAuthHelper.js';

let server;
let baseUrl;
let adminToken = '';
let testAdminId = null;

const suffix = Date.now().toString().slice(-6);
let openEventId = '';
let approvalEventId = '';
let approvedRegId = '';
let rejectedRegId = '';

test.before(async () => {
  await connectDB();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  const session = await createAndLoginTestAdmin(baseUrl);
  adminToken = session.token;
  testAdminId = session.adminId;
});

test.after(async () => {
  await cleanupTestAdmin(testAdminId);
  const eventIds = [openEventId, approvalEventId].filter(Boolean);
  if (eventIds.length > 0) {
    await Attendance.deleteMany({ eventId: { $in: eventIds } });
    await EventRegistration.deleteMany({ eventId: { $in: eventIds } });
    await Event.deleteMany({ _id: { $in: eventIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
});

test('1. Admin can create Open (Option A) and Approval-Required (Option B) events', async () => {
  const openRes = await fetch(`${baseUrl}/api/events/admin/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      title: `Open Workshop ${suffix}`,
      description: 'Open for all registration workflow test',
      eventDate: new Date(Date.now() + 7 * 86400000).toISOString(),
      registrationMode: 'open',
      publicationStatus: 'published'
    })
  });
  assert.equal(openRes.status, 201);
  const openData = await openRes.json();
  assert.equal(openData.event.registrationMode, 'open');
  openEventId = openData.event._id;

  const approvalRes = await fetch(`${baseUrl}/api/events/admin/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      title: `Curated Bootcamp ${suffix}`,
      description: 'Subject to approval registration workflow test',
      eventDate: new Date(Date.now() + 10 * 86400000).toISOString(),
      registrationMode: 'approval_required',
      publicationStatus: 'published'
    })
  });
  assert.equal(approvalRes.status, 201);
  const approvalData = await approvalRes.json();
  assert.equal(approvalData.event.registrationMode, 'approval_required');
  approvalEventId = approvalData.event._id;
});

test('2. Option A (Open for All) registration auto-confirms with immediate QR pass', async () => {
  const initRes = await fetch(`${baseUrl}/api/events/${openEventId}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      participantName: 'Open Student',
      email: `open.${suffix}@aimt.edu.in`,
      rollNumber: `OPEN${suffix}`
    })
  });
  assert.equal(initRes.status, 201);
  const initData = await initRes.json();

  const confirmRes = await fetch(`${baseUrl}/api/events/${openEventId}/register/confirm`, {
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
  assert.equal(confirmData.pendingApproval, false);
  assert.equal(confirmData.registration.registrationStatus, 'PARTICIPANT_CONFIRMED');
  assert.ok(confirmData.pass?.qrCodeDataUrl?.startsWith('data:image/png;base64,'));
});

test('3. Option B (Subject to Approval) requires Department, Branch, Year & Section and stays pending approval without QR pass', async () => {
  const missingAcademicRes = await fetch(`${baseUrl}/api/events/${approvalEventId}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      participantName: 'Incomplete Student',
      email: `incomplete.${suffix}@aimt.edu.in`,
      rollNumber: `INC${suffix}`
    })
  });
  assert.equal(missingAcademicRes.status, 400);

  // Applicant 1 (to be approved)
  const init1 = await fetch(`${baseUrl}/api/events/${approvalEventId}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      participantName: 'Approved Candidate',
      email: `app1.${suffix}@aimt.edu.in`,
      rollNumber: `APP1${suffix}`,
      department: 'Engineering',
      branch: 'CSE',
      year: '3rd Year',
      section: 'A'
    })
  });
  assert.equal(init1.status, 201);
  const init1Data = await init1.json();
  approvedRegId = init1Data.registrationId;

  const conf1 = await fetch(`${baseUrl}/api/events/${approvalEventId}/register/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      registrationId: init1Data.registrationId,
      continuationToken: init1Data.continuationToken,
      meetupConfirmed: true
    })
  });
  assert.equal(conf1.status, 200);
  const conf1Data = await conf1.json();
  assert.equal(conf1Data.pendingApproval, true);
  assert.equal(conf1Data.registration.registrationStatus, 'PENDING_ADMIN_APPROVAL');
  assert.equal(conf1Data.pass, null);
  assert.match(conf1Data.message, /pending approval/i);

  // Ensure QR pass is NOT issued before admin approval
  const prePassRes = await fetch(`${baseUrl}/api/events/${approvalEventId}/registration/pass`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: `app1.${suffix}@aimt.edu.in`,
      rollNumber: `APP1${suffix}`
    })
  });
  assert.equal(prePassRes.status, 403);
  const prePassData = await prePassRes.json();
  assert.equal(prePassData.registrationStatus, 'PENDING_ADMIN_APPROVAL');

  // Applicant 2 (to be rejected)
  const init2 = await fetch(`${baseUrl}/api/events/${approvalEventId}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      participantName: 'Rejected Candidate',
      email: `app2.${suffix}@aimt.edu.in`,
      rollNumber: `APP2${suffix}`,
      department: 'Engineering',
      branch: 'CSE-DS',
      year: '2nd Year',
      section: 'B'
    })
  });
  assert.equal(init2.status, 201);
  const init2Data = await init2.json();
  rejectedRegId = init2Data.registrationId;

  const conf2 = await fetch(`${baseUrl}/api/events/${approvalEventId}/register/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      registrationId: init2Data.registrationId,
      continuationToken: init2Data.continuationToken,
      meetupConfirmed: true
    })
  });
  assert.equal(conf2.status, 200);
});

test('4. Admin approval automatically issues unique QR pass and Admin rejection blocks pass retrieval', async () => {
  // Unauthorized approval blocked
  const unauthApprove = await fetch(
    `${baseUrl}/api/events/admin/registrations/${approvedRegId}/approve`,
    { method: 'POST' }
  );
  assert.equal(unauthApprove.status, 401);

  // Admin filters pending approvals
  const listRes = await fetch(
    `${baseUrl}/api/events/admin/registrations?eventId=${approvalEventId}&status=PENDING_ADMIN_APPROVAL`,
    { headers: { Authorization: `Bearer ${adminToken}` } }
  );
  assert.equal(listRes.status, 200);
  const listData = await listRes.json();
  assert.equal(listData.registrations.length, 2);
  assert.equal(listData.registrations[0].department, 'Engineering');

  // Admin approves Candidate 1
  const approveRes = await fetch(
    `${baseUrl}/api/events/admin/registrations/${approvedRegId}/approve`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }
    }
  );
  assert.equal(approveRes.status, 200);
  const approveData = await approveRes.json();
  assert.equal(approveData.passIssued, true);
  assert.equal(approveData.registration.registrationStatus, 'PARTICIPANT_CONFIRMED');

  // Candidate 1 can now retrieve their auto-generated QR pass
  const passRes = await fetch(`${baseUrl}/api/events/${approvalEventId}/registration/pass`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: `app1.${suffix}@aimt.edu.in`,
      rollNumber: `APP1${suffix}`
    })
  });
  assert.equal(passRes.status, 200);
  const passData = await passRes.json();
  assert.equal(passData.pass.registrationStatus, 'PARTICIPANT_CONFIRMED');
  assert.ok(passData.pass.qrCodeDataUrl.startsWith('data:image/png;base64,'));

  // Admin rejects Candidate 2
  const rejectRes = await fetch(
    `${baseUrl}/api/events/admin/registrations/${rejectedRegId}/reject`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }
    }
  );
  assert.equal(rejectRes.status, 200);

  const rejectedPassRes = await fetch(`${baseUrl}/api/events/${approvalEventId}/registration/pass`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: `app2.${suffix}@aimt.edu.in`,
      rollNumber: `APP2${suffix}`
    })
  });
  assert.equal(rejectedPassRes.status, 403);
  const rejectedPassData = await rejectedPassRes.json();
  assert.equal(rejectedPassData.registrationStatus, 'REJECTED');

  // Verify CSV export contains academic fields
  const csvRes = await fetch(
    `${baseUrl}/api/events/admin/registrations/export?eventId=${approvalEventId}`,
    { headers: { Authorization: `Bearer ${adminToken}` } }
  );
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.match(csvText, /Department,Branch,Year,Section/);
  assert.match(csvText, /Engineering/);
  assert.match(csvText, /3rd Year/);
});
