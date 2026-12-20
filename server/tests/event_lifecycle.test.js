import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { Event } from '../src/models/Event.js';
import {
  classifyEventLifecycle,
  getIstDateKey,
  partitionEventsByLifecycle
} from '../src/utils/eventLifecycle.js';
import { responseCache } from '../src/utils/responseCache.js';
import { createAndLoginTestAdmin, cleanupTestAdmin } from './testAuthHelper.js';

let server;
let baseUrl;
let adminToken = '';
let testAdminId = null;
const createdEventIds = [];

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
  if (createdEventIds.length > 0) {
    await Event.deleteMany({ _id: { $in: createdEventIds } });
  }
  responseCache.invalidateByPrefix('events:', 'home:', 'stats:');
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
});

test('1. Lifecycle classifier puts future dates in upcoming, same-day before 11:59 PM IST in live, and 11:59 PM IST+ in past', () => {
  const eventDate = new Date('2026-12-20T00:00:00.000Z'); // Date stored by <input type="date"> for 20th

  // Before 20th (Dec 19 23:59:59 IST)
  assert.equal(
    classifyEventLifecycle(eventDate, new Date('2026-12-19T23:59:59+05:30')),
    'upcoming'
  );

  // On 20th morning (00:00:01 IST and 10:00:00 IST) -> live
  assert.equal(
    classifyEventLifecycle(eventDate, new Date('2026-12-20T00:00:01+05:30')),
    'live'
  );
  assert.equal(
    classifyEventLifecycle(eventDate, new Date('2026-12-20T10:00:00+05:30')),
    'live'
  );

  // On 20th just before 11:59 PM IST (23:58:59 IST) -> still live
  assert.equal(
    classifyEventLifecycle(eventDate, new Date('2026-12-20T23:58:59+05:30')),
    'live'
  );

  // On 20th at exact 11:59 PM IST (23:59:00 IST) -> completed / finished ('past')
  assert.equal(
    classifyEventLifecycle(eventDate, new Date('2026-12-20T23:59:00+05:30')),
    'past'
  );

  // Next day (Dec 21 00:05:00 IST) -> 'past'
  assert.equal(
    classifyEventLifecycle(eventDate, new Date('2026-12-21T00:05:00+05:30')),
    'past'
  );

  // Events on Dec 19 vs Dec 20 vs Dec 21 evaluated at 2026-12-20 15:00 IST
  const ref = new Date('2026-12-20T15:00:00+05:30');
  const partitioned = partitionEventsByLifecycle(
    [
      { _id: '1', eventDate: '2026-12-19T00:00:00.000Z' },
      { _id: '2', eventDate: '2026-12-20T00:00:00.000Z' },
      { _id: '3', eventDate: '2026-12-21T00:00:00.000Z' }
    ],
    ref
  );

  assert.deepEqual(partitioned.past.map((e) => e._id), ['1']);
  assert.deepEqual(partitioned.live.map((e) => e._id), ['2']);
  assert.deepEqual(partitioned.upcoming.map((e) => e._id), ['3']);
});

test('2. API partitions today, future, and past events accurately across /api/events and /api/dashboard/home', async () => {
  const now = new Date();
  const todayKey = getIstDateKey(now);
  const tomorrowKey = getIstDateKey(new Date(now.getTime() + 2 * 86400000));
  const yesterdayKey = getIstDateKey(new Date(now.getTime() - 2 * 86400000));
  const suffix = Date.now().toString().slice(-6);

  const createViaAdmin = async (title, dateKey) => {
    const res = await fetch(`${baseUrl}/api/events/admin/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        title,
        description: `Lifecycle test for ${dateKey}`,
        eventDate: dateKey,
        publicationStatus: 'published'
      })
    });
    assert.equal(res.status, 201);
    const data = await res.json();
    createdEventIds.push(data.event._id);
    return data.event;
  };

  const todayEvent = await createViaAdmin(`Today Live ${suffix}`, todayKey);
  const futureEvent = await createViaAdmin(`Future Upcoming ${suffix}`, tomorrowKey);
  const pastEvent = await createViaAdmin(`Past Completed ${suffix}`, yesterdayKey);

  const eventsRes = await fetch(`${baseUrl}/api/events`);
  assert.equal(eventsRes.status, 200);
  const eventsData = await eventsRes.json();

  const todayExpectedPhase = classifyEventLifecycle(`${todayKey}T00:00:00.000Z`);
  if (todayExpectedPhase === 'live') {
    assert.ok(eventsData.live.some((e) => e._id === todayEvent._id), 'Today event must appear in live');
    assert.ok(!eventsData.upcoming.some((e) => e._id === todayEvent._id), 'Today event must not be in upcoming');
    assert.ok(!eventsData.past.some((e) => e._id === todayEvent._id), 'Today event must not be in past before 11:59 PM IST');
  } else {
    assert.ok(eventsData.past.some((e) => e._id === todayEvent._id));
  }

  assert.ok(eventsData.upcoming.some((e) => e._id === futureEvent._id), 'Future event must appear in upcoming');
  assert.ok(eventsData.past.some((e) => e._id === pastEvent._id), 'Past event must appear in past');

  const homeRes = await fetch(`${baseUrl}/api/dashboard/home`);
  assert.equal(homeRes.status, 200);
  const homeData = await homeRes.json();
  assert.ok(Array.isArray(homeData.live));
  assert.ok(Array.isArray(homeData.upcoming));
  assert.ok(Array.isArray(homeData.past));
  assert.ok(homeData.upcoming.some((e) => e._id === futureEvent._id));
  if (todayExpectedPhase === 'live') {
    assert.ok(homeData.live.some((e) => e._id === todayEvent._id));
  }
});
