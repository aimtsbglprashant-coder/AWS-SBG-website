import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { Event } from '../src/models/Event.js';
import { Attendance } from '../src/models/Attendance.js';

let server;
let baseUrl;
let adminToken = '';
let createdEventId = '';
let uploadedPublicId = '';

// Valid 1x1 transparent PNG bytes
const ONE_BY_ONE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test.before(async () => {
  await connectDB();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@awssbg-aimt.org',
      password: 'AwsSbg@Aimt2026!'
    })
  });
  assert.equal(loginRes.status, 200);
  const loginData = await loginRes.json();
  adminToken = loginData.token;
});

test.after(async () => {
  if (uploadedPublicId && process.env.CLOUDINARY_API_SECRET) {
    try {
      cloudinary.config({
        cloud_name: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
        api_key: (process.env.CLOUDINARY_API_KEY || '').trim(),
        api_secret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
        secure: true
      });
      await cloudinary.uploader.destroy(uploadedPublicId);
    } catch {
      // Ignore cleanup errors if offline
    }
  }

  if (createdEventId) {
    await Attendance.deleteMany({ eventId: createdEventId });
    await Event.findByIdAndDelete(createdEventId);
  }

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
});

test('1. Unauthorized upload signature requests are rejected with 401', async () => {
  const res = await fetch(`${baseUrl}/api/uploads/cloudinary/signature`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      folderKey: 'team',
      mimeType: 'image/png',
      fileSize: 1024,
      filename: 'avatar.png'
    })
  });
  assert.equal(res.status, 401);

  const forged = await fetch(`${baseUrl}/api/uploads/cloudinary/signature`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer invalid.jwt.token'
    },
    body: JSON.stringify({
      folderKey: 'team',
      mimeType: 'image/png',
      fileSize: 1024,
      filename: 'avatar.png'
    })
  });
  assert.equal(forged.status, 401);
});

test('2. Signature endpoint rejects arbitrary folders, invalid MIME/extensions, and oversized files', async () => {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`
  };

  // Arbitrary folder rejection
  const badFolder = await fetch(`${baseUrl}/api/uploads/cloudinary/signature`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      folderKey: '../../etc/passwd',
      mimeType: 'image/png',
      fileSize: 1024,
      filename: 'test.png'
    })
  });
  assert.equal(badFolder.status, 400);

  // Invalid MIME type
  const badMime = await fetch(`${baseUrl}/api/uploads/cloudinary/signature`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      folderKey: 'events',
      mimeType: 'application/pdf',
      fileSize: 1024,
      filename: 'poster.pdf'
    })
  });
  assert.equal(badMime.status, 400);

  // Mismatched/disallowed extension
  const badExt = await fetch(`${baseUrl}/api/uploads/cloudinary/signature`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      folderKey: 'events',
      mimeType: 'image/png',
      fileSize: 1024,
      filename: 'payload.svg'
    })
  });
  assert.equal(badExt.status, 400);

  // Oversized image (> 5 MB)
  const oversized = await fetch(`${baseUrl}/api/uploads/cloudinary/signature`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      folderKey: 'banners',
      mimeType: 'image/jpeg',
      fileSize: 6 * 1024 * 1024,
      filename: 'huge-banner.jpg'
    })
  });
  assert.equal(oversized.status, 400);
});

test('3. Signature endpoint signs all 5 allowlisted folders without leaking CLOUDINARY_API_SECRET', async () => {
  const expectedFolders = {
    team: 'aws-sbg/team',
    faculty: 'aws-sbg/faculty',
    events: 'aws-sbg/events',
    achievements: 'aws-sbg/achievements',
    banners: 'aws-sbg/banners'
  };

  for (const [key, expectedFolder] of Object.entries(expectedFolders)) {
    const res = await fetch(`${baseUrl}/api/uploads/cloudinary/signature`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        folderKey: key,
        mimeType: 'image/png',
        fileSize: 2048,
        filename: `${key}.png`
      })
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.folder, expectedFolder);
    assert.ok(data.signature);
    assert.ok(data.timestamp);
    assert.ok(data.cloudName);
    assert.ok(data.apiKey);
    assert.equal(data.apiSecret, undefined);
    assert.ok(
      !JSON.stringify(data).includes((process.env.CLOUDINARY_API_SECRET || '').trim()),
      'Response must never leak CLOUDINARY_API_SECRET'
    );
  }
});

test('4. Live signed Cloudinary upload, replacement, DB persistence, and external URL fallback work end-to-end', async () => {
  const sigRes = await fetch(`${baseUrl}/api/uploads/cloudinary/signature`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      folderKey: 'events',
      mimeType: 'image/png',
      fileSize: 120,
      filename: 'test-pixel.png'
    })
  });
  assert.equal(sigRes.status, 200);
  const sigData = await sigRes.json();

  // Execute live upload against Cloudinary using backend-signed params
  const pngBuffer = Buffer.from(ONE_BY_ONE_PNG_BASE64, 'base64');
  const form = new FormData();
  form.append('file', new Blob([pngBuffer], { type: 'image/png' }), 'test-pixel.png');
  form.append('api_key', sigData.apiKey);
  form.append('timestamp', String(sigData.timestamp));
  form.append('signature', sigData.signature);
  form.append('folder', sigData.folder);
  form.append('allowed_formats', sigData.allowedFormats);

  const cloudRes = await fetch(sigData.uploadUrl, {
    method: 'POST',
    body: form
  });
  assert.equal(cloudRes.status, 200, 'Live signed Cloudinary upload should succeed');
  const cloudData = await cloudRes.json();
  assert.ok(cloudData.secure_url?.startsWith('https://res.cloudinary.com/'));
  assert.ok(cloudData.public_id?.startsWith('aws-sbg/events/'));
  uploadedPublicId = cloudData.public_id;

  // Persist Cloudinary secure_url into MongoDB Event model via Admin API
  const eventCreateRes = await fetch(`${baseUrl}/api/events/admin/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      title: `Cloudinary Upload Test ${Date.now()}`,
      description: 'Automated test verifying Cloudinary image persistence',
      eventDate: new Date(Date.now() + 86400000 * 7).toISOString(),
      coverImage: cloudData.secure_url,
      innerPosterImage: cloudData.secure_url,
      publicationStatus: 'draft'
    })
  });
  assert.equal(eventCreateRes.status, 201);
  const createdData = await eventCreateRes.json();
  createdEventId = createdData.event._id;
  assert.equal(createdData.event.coverImage, cloudData.secure_url);

  // Replace image with an existing external URL to confirm backward compatibility
  const externalUrl = 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=800';
  const replaceRes = await fetch(`${baseUrl}/api/events/admin/${createdEventId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      coverImage: externalUrl
    })
  });
  assert.equal(replaceRes.status, 200);
  const replacedData = await replaceRes.json();
  assert.equal(replacedData.event.coverImage, externalUrl);
});
