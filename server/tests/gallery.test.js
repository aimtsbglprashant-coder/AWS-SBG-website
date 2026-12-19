import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { GalleryAlbum, GalleryImage } from '../src/models/Gallery.js';
import { createAndLoginTestAdmin, cleanupTestAdmin } from './testAuthHelper.js';

let server;
let baseUrl;
let adminToken = '';
let testAdminId = null;
let createdAlbumId = '';
let createdImageIds = [];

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
  if (createdAlbumId) {
    await GalleryImage.deleteMany({ albumId: createdAlbumId });
    await GalleryAlbum.findByIdAndDelete(createdAlbumId);
  }
  if (createdImageIds.length > 0) {
    await GalleryImage.deleteMany({ _id: { $in: createdImageIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
});

test('1. Gallery admin routes reject unauthenticated requests', async () => {
  const res = await fetch(`${baseUrl}/api/gallery/admin/albums`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Unauthorized Album' })
  });
  assert.equal(res.status, 401);
});

test('2. Admin can create an album and upload multiple photos in bulk', async () => {
  const createRes = await fetch(`${baseUrl}/api/gallery/admin/albums`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      title: 'AWS Cloud Quest 2026 Photos',
      description: 'Multi-photo batch upload verification album',
      category: 'Workshop'
    })
  });
  assert.equal(createRes.status, 201);
  const createData = await createRes.json();
  assert.equal(createData.success, true);
  createdAlbumId = createData.album._id;
  assert.ok(createdAlbumId);

  const bulkRes = await fetch(`${baseUrl}/api/gallery/admin/albums/${createdAlbumId}/images/bulk`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      images: [
        { imageUrl: 'https://res.cloudinary.com/demo/image/upload/sample1.jpg', caption: 'Opening Keynote' },
        { imageUrl: 'https://res.cloudinary.com/demo/image/upload/sample2.jpg', caption: 'Hands-on EC2 Lab' },
        { imageUrl: 'https://res.cloudinary.com/demo/image/upload/sample3.jpg', caption: 'Builder Group Photo' }
      ]
    })
  });
  assert.equal(bulkRes.status, 201);
  const bulkData = await bulkRes.json();
  assert.equal(bulkData.success, true);
  assert.equal(bulkData.count, 3);
  createdImageIds = bulkData.images.map((img) => img._id);

  // Admin album list must return attached images & updated count
  const listRes = await fetch(`${baseUrl}/api/gallery/admin/albums`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(listRes.status, 200);
  const listData = await listRes.json();
  const album = listData.albums.find((a) => a._id === createdAlbumId);
  assert.ok(album, 'Created album missing from admin listing');
  assert.equal(album.images.length, 3);
  assert.equal(album.imageCount, 3);
  assert.ok(album.coverImage, 'Cover image should auto-populate from first uploaded photo');

  // Public gallery must immediately reflect new album & all uploaded photos (cache invalidated)
  const pubRes = await fetch(`${baseUrl}/api/gallery`);
  assert.equal(pubRes.status, 200);
  const pubData = await pubRes.json();
  const pubAlbum = pubData.albums.find((a) => a._id === createdAlbumId);
  assert.ok(pubAlbum, 'Created album missing from public gallery');
  assert.equal(pubAlbum.images.length, 3);

  // Dedicated event gallery detail endpoint must return album metadata & all session images
  const detailRes = await fetch(`${baseUrl}/api/gallery/${createdAlbumId}/images`);
  assert.equal(detailRes.status, 200);
  const detailData = await detailRes.json();
  assert.equal(detailData.success, true);
  assert.equal(detailData.album._id, createdAlbumId);
  assert.equal(detailData.images.length, 3);

  // Admin can update album cover image & details and caches invalidate immediately
  const updatedCover = 'https://res.cloudinary.com/demo/image/upload/updated-cover.jpg';
  const updateRes = await fetch(`${baseUrl}/api/gallery/admin/albums/${createdAlbumId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      title: 'AWS Cloud Quest 2026 – Live Session',
      coverImage: updatedCover,
      category: 'Masterclass'
    })
  });
  assert.equal(updateRes.status, 200);
  const updateData = await updateRes.json();
  assert.equal(updateData.album.coverImage, updatedCover);
  assert.equal(updateData.album.title, 'AWS Cloud Quest 2026 – Live Session');

  const pubAfterUpdate = await fetch(`${baseUrl}/api/gallery`);
  assert.equal(pubAfterUpdate.status, 200);
  const pubAfterData = await pubAfterUpdate.json();
  const updatedPubAlbum = pubAfterData.albums.find((a) => a._id === createdAlbumId);
  assert.equal(updatedPubAlbum.coverImage, updatedCover);
  assert.equal(updatedPubAlbum.category, 'Masterclass');
});

test('3. Admin can add single image, delete individual photo, and delete album', async () => {
  const singleRes = await fetch(`${baseUrl}/api/gallery/admin/albums/${createdAlbumId}/images`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/sample4.jpg',
      caption: 'Single follow-up photo'
    })
  });
  assert.equal(singleRes.status, 201);
  const singleData = await singleRes.json();
  const singleId = singleData.image._id;

  const delPhotoRes = await fetch(`${baseUrl}/api/gallery/admin/images/${singleId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(delPhotoRes.status, 200);

  const listAfterDel = await fetch(`${baseUrl}/api/gallery/admin/albums`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  const listData = await listAfterDel.json();
  const album = listData.albums.find((a) => a._id === createdAlbumId);
  assert.equal(album.images.length, 3);

  const delAlbumRes = await fetch(`${baseUrl}/api/gallery/admin/albums/${createdAlbumId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(delAlbumRes.status, 200);
  createdAlbumId = '';
  createdImageIds = [];
});
