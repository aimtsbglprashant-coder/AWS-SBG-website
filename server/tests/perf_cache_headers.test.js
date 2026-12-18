import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import AdmZip from 'adm-zip';
import { PDFDocument } from 'pdf-lib';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { EventRegistration } from '../src/models/EventRegistration.js';
import { Certificate } from '../src/models/Certificate.js';
import { storageService } from '../src/services/storageService.js';
import { responseCache } from '../src/utils/responseCache.js';
import { createAndLoginTestAdmin, cleanupTestAdmin } from './testAuthHelper.js';

let server;
let baseUrl;
let adminToken = '';
let testAdminId = null;
let testEventId = '';
const createdRegIds = [];
const createdCertEmails = [];

test.before(async () => {
  await connectDB();
  responseCache.clear();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  const [session, eventsRes] = await Promise.all([
    createAndLoginTestAdmin(baseUrl),
    fetch(`${baseUrl}/api/events`)
  ]);
  adminToken = session.token;
  testAdminId = session.adminId;

  const eventsData = await eventsRes.json();
  assert.equal(eventsRes.status, 200);
  const targetEvent = eventsData.upcoming[0] || eventsData.past[0];
  assert.ok(targetEvent, 'Expected at least one seeded event');
  testEventId = targetEvent._id;
});

test.after(async () => {
  if (createdRegIds.length > 0) {
    await EventRegistration.deleteMany({ _id: { $in: createdRegIds } });
  }
  if (createdCertEmails.length > 0) {
    const certs = await Certificate.find({
      normalizedEmail: { $in: createdCertEmails }
    }).lean();
    for (const c of certs) {
      try {
        await storageService.deleteFile(c.gridFsFileId);
      } catch {
        // ignore missing blob
      }
    }
    await Certificate.deleteMany({ normalizedEmail: { $in: createdCertEmails } });
  }
  await cleanupTestAdmin(testAdminId);
  responseCache.clear();

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
});

async function warmPublicCaches() {
  responseCache.clear();
  const [statsRes, homeRes, eventsRes] = await Promise.all([
    fetch(`${baseUrl}/api/dashboard/public-stats`),
    fetch(`${baseUrl}/api/dashboard/home`),
    fetch(`${baseUrl}/api/events`)
  ]);
  assert.equal(statsRes.status, 200);
  assert.equal(homeRes.status, 200);
  assert.equal(eventsRes.status, 200);
  assert.ok(responseCache.get('stats:public'), 'stats:public cache should be populated');
  assert.ok(responseCache.get('home:bootstrap'), 'home:bootstrap cache should be populated');
  assert.ok(responseCache.get('events:public:all'), 'events:public:all cache should be populated');
}

test('1. Single upload, bulk upload, and deletion of certificates immediately invalidate public caches', async () => {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.addPage([200, 200]);
  const pdfBytes = Buffer.from(await pdfDoc.save());

  const suffix = Date.now().toString().slice(-6);
  const singleEmail = `cache.single.${suffix}@aimt.edu.in`;
  createdCertEmails.push(singleEmail);

  // Warm caches then upload single certificate
  await warmPublicCaches();

  const singleForm = new FormData();
  singleForm.append('eventId', testEventId);
  singleForm.append('participantName', 'Cache Cert Tester');
  singleForm.append('email', singleEmail);
  singleForm.append('rollNumber', `CCERT${suffix}`);
  singleForm.append('certificateType', 'Participation');
  singleForm.append('file', new Blob([pdfBytes], { type: 'application/pdf' }), 'cache-test.pdf');

  const uploadRes = await fetch(`${baseUrl}/api/certificates/admin/upload-single`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: singleForm
  });
  assert.equal(uploadRes.status, 201);
  const uploadData = await uploadRes.json();
  const createdCertId = uploadData.certificate._id;

  assert.equal(responseCache.get('stats:public'), null, 'stats cache must clear after single upload');
  assert.equal(responseCache.get('home:bootstrap'), null, 'home cache must clear after single upload');
  assert.equal(responseCache.get('events:public:all'), null, 'events cache must clear after single upload');

  // Re-warm caches then delete certificate
  await warmPublicCaches();

  const delRes = await fetch(`${baseUrl}/api/certificates/admin/${createdCertId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(delRes.status, 200);

  assert.equal(responseCache.get('stats:public'), null, 'stats cache must clear after delete');
  assert.equal(responseCache.get('home:bootstrap'), null, 'home cache must clear after delete');

  // Re-warm caches then bulk upload ZIP + CSV
  await warmPublicCaches();

  const bulkEmail = `cache.bulk.${suffix}@aimt.edu.in`;
  createdCertEmails.push(bulkEmail);
  const bulkRoll = `BCERT${suffix}`;
  const zip = new AdmZip();
  zip.addFile(`${bulkRoll}.pdf`, pdfBytes);
  const csvContent = `name,email,rollNumber,fileName,certificateType\nBulk Cache User,${bulkEmail},${bulkRoll},${bulkRoll}.pdf,Workshop\n`;

  const bulkForm = new FormData();
  bulkForm.append('eventId', testEventId);
  bulkForm.append('zipFile', new Blob([zip.toBuffer()], { type: 'application/zip' }), 'certs.zip');
  bulkForm.append('csvFile', new Blob([csvContent], { type: 'text/csv' }), 'certs.csv');

  const bulkRes = await fetch(`${baseUrl}/api/certificates/admin/upload-bulk`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: bulkForm
  });
  assert.equal(bulkRes.status, 200);
  const bulkData = await bulkRes.json();
  assert.equal(bulkData.summary.successCount, 1);

  assert.equal(responseCache.get('stats:public'), null, 'stats cache must clear after bulk upload');
  assert.equal(responseCache.get('home:bootstrap'), null, 'home cache must clear after bulk upload');
  assert.equal(responseCache.get('events:public:all'), null, 'events cache must clear after bulk upload');
});

test('2. Admin registration status update & QR regeneration immediately invalidate cached public data', async () => {
  await warmPublicCaches();

  const suffix = Date.now().toString().slice(-6);
  const regDoc = await EventRegistration.create({
    eventId: testEventId,
    participantName: 'Cache Status Updater',
    email: `cache.reg.${suffix}@aimt.edu.in`,
    normalizedEmail: `cache.reg.${suffix}@aimt.edu.in`,
    rollNumber: `CREG${suffix}`,
    normalizedRollNumber: `creg${suffix}`,
    registrationStatus: 'PENDING_MEETUP_CONFIRMATION',
    continuationTokenHash: `hash_${suffix}`,
    continuationExpiresAt: new Date(Date.now() + 30 * 60 * 1000)
  });
  createdRegIds.push(regDoc._id);

  // Update status via admin endpoint
  const patchRes = await fetch(`${baseUrl}/api/events/admin/registrations/${regDoc._id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({ status: 'PARTICIPANT_CONFIRMED' })
  });
  assert.equal(patchRes.status, 200);

  assert.equal(responseCache.get('stats:public'), null, 'stats cache must clear after status update');
  assert.equal(responseCache.get('home:bootstrap'), null, 'home cache must clear after status update');
  assert.equal(responseCache.get('events:public:all'), null, 'events cache must clear after status update');

  // Re-warm caches then trigger QR regeneration
  await warmPublicCaches();

  const qrRes = await fetch(`${baseUrl}/api/events/admin/${testEventId}/qr`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(qrRes.status, 200);

  assert.equal(responseCache.get('events:public:all'), null, 'events cache must clear after QR regenerate');
  assert.equal(responseCache.get('home:bootstrap'), null, 'home cache must clear after QR regenerate');
  assert.equal(responseCache.get('stats:public'), null, 'stats cache must clear after QR regenerate');
});

test('3. Sensitive API endpoints return Cache-Control: no-store while public endpoints keep public caching', async () => {
  const authHeaders = { Authorization: `Bearer ${adminToken}` };

  const sensitiveChecks = [
    fetch(`${baseUrl}/api/admin/me`, { headers: authHeaders }),
    fetch(`${baseUrl}/api/dashboard/stats`, { headers: authHeaders }),
    fetch(`${baseUrl}/api/dashboard/recent-activity`, { headers: authHeaders }),
    fetch(`${baseUrl}/api/events/admin/all`, { headers: authHeaders }),
    fetch(`${baseUrl}/api/events/registration/status`),
    fetch(`${baseUrl}/api/events/${testEventId}/registration/pass`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@aimt.edu.in', rollNumber: '0000' })
    }),
    fetch(`${baseUrl}/api/certificates/admin/list`, { headers: authHeaders }),
    fetch(`${baseUrl}/api/certificates/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId: testEventId, email: 'x@y.com', rollNumber: '123' })
    }),
    fetch(`${baseUrl}/api/quizzes/admin/all`, { headers: authHeaders }),
    fetch(`${baseUrl}/api/quizzes/attempt/000000000000000000000000`),
    fetch(`${baseUrl}/api/attendance/admin/overview?eventId=${testEventId}`, { headers: authHeaders }),
    fetch(`${baseUrl}/api/uploads/cloudinary/signature`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ folderKey: 'team', mimeType: 'image/png', fileSize: 1024 })
    })
  ];

  const sensitiveResponses = await Promise.all(sensitiveChecks);
  for (const res of sensitiveResponses) {
    assert.equal(
      res.headers.get('cache-control'),
      'no-store',
      `Expected no-store on ${res.url}`
    );
  }

  const publicEndpoints = [
    '/api/dashboard/home',
    '/api/dashboard/public-stats',
    '/api/events',
    '/api/team',
    '/api/team/student-teams',
    '/api/gallery',
    '/api/achievements'
  ];

  const publicResponses = await Promise.all(
    publicEndpoints.map((ep) => fetch(`${baseUrl}${ep}`))
  );
  for (const res of publicResponses) {
    const cc = res.headers.get('cache-control') || '';
    assert.ok(
      cc.startsWith('public, max-age='),
      `Expected public Cache-Control on ${res.url}, got "${cc}"`
    );
  }
});
