// India Standard Time (UTC+05:30) fixed offset in ms for AIMT Lucknow academic calendar
const IST_OFFSET_MS = 330 * 60 * 1000;
const DAILY_FINISH_HOUR = 23;
const DAILY_FINISH_MINUTE = 59;
const LIVE_BUFFER_MS = 2 * 60 * 60 * 1000; // 2 hours before start & 2 hours after end

const toIstDate = (dateInput = new Date()) => {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(date.getTime() + IST_OFFSET_MS);
};

export const getIstDateKey = (dateInput = new Date()) => {
  const ist = toIstDate(dateInput);
  if (!ist) return '';
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Parses a 12-hour ("02:00 PM") or 24-hour ("14:00") time string into minutes from midnight
 */
const parseTimeToMinutes = (raw) => {
  const s = String(raw || '').trim();
  if (!s) return null;

  const match24 = s.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (match24) {
    return Number(match24[1]) * 60 + Number(match24[2]);
  }

  const match12 = s.match(/^(\d{1,2})(?::([0-5]\d))?\s*(AM|PM)$/i);
  if (match12) {
    let h = Number(match12[1]);
    const m = Number(match12[2] || 0);
    const period = match12[3].toUpperCase();
    if (h >= 1 && h <= 12) {
      if (h === 12) h = period === 'AM' ? 0 : 12;
      else if (period === 'PM') h += 12;
      return h * 60 + m;
    }
  }

  return null;
};

/**
 * Extracts exact UTC start & end Date objects from eventDate + startTime/endTime in IST
 */
const getEventWindowUtc = (eventObj) => {
  const eventDate = eventObj?.eventDate;
  if (!eventDate) return null;

  const istDate = toIstDate(eventDate);
  if (!istDate) return null;

  const y = istDate.getUTCFullYear();
  const m = istDate.getUTCMonth();
  const d = istDate.getUTCDate();

  let startRaw = String(eventObj?.startTime || eventObj?.time || '').trim();
  let endRaw = String(eventObj?.endTime || '').trim();

  // Handle legacy range stored inside startTime (e.g. "01:00pm - 03:00pm")
  const rangeParts = startRaw.split(/\s*(?:[-–—]|\bto\b)\s*/i);
  if (rangeParts.length === 2 && rangeParts[0] && rangeParts[1]) {
    startRaw = rangeParts[0].trim();
    if (!endRaw) endRaw = rangeParts[1].trim();
  }

  const startMins = parseTimeToMinutes(startRaw);
  const endMins = parseTimeToMinutes(endRaw);
  if (startMins === null) return null;

  const startUtc = new Date(
    Date.UTC(y, m, d, Math.floor(startMins / 60), startMins % 60, 0, 0) - IST_OFFSET_MS
  );

  // If endTime is missing or <= startTime, default to +2 hours after start
  const effectiveEndMins =
    endMins !== null && endMins > startMins ? endMins : startMins + 120;
  const endUtc = new Date(
    Date.UTC(y, m, d, Math.floor(effectiveEndMins / 60), effectiveEndMins % 60, 0, 0) -
      IST_OFFSET_MS
  );

  return {
    liveFromUtc: new Date(startUtc.getTime() - LIVE_BUFFER_MS),
    completeAtUtc: new Date(endUtc.getTime() + LIVE_BUFFER_MS)
  };
};

/**
 * Returns IST day boundaries (as UTC Date objects for Mongo queries) and rollover timing
 */
export const getIstDayBoundaries = (nowInput = new Date()) => {
  const istNow = toIstDate(nowInput) || toIstDate(new Date());
  const y = istNow.getUTCFullYear();
  const m = istNow.getUTCMonth();
  const d = istNow.getUTCDate();

  const startOfTodayUtc = new Date(Date.UTC(y, m, d, 0, 0, 0, 0) - IST_OFFSET_MS);
  const finishCutoffTodayUtc = new Date(
    Date.UTC(y, m, d, DAILY_FINISH_HOUR, DAILY_FINISH_MINUTE, 0, 0) - IST_OFFSET_MS
  );
  const startOfTomorrowUtc = new Date(Date.UTC(y, m, d + 1, 0, 0, 0, 0) - IST_OFFSET_MS);

  const minutesOfDay = istNow.getUTCHours() * 60 + istNow.getUTCMinutes();
  const isAtOrPastFinishCutoff =
    minutesOfDay >= DAILY_FINISH_HOUR * 60 + DAILY_FINISH_MINUTE;

  const actualNow = nowInput instanceof Date ? nowInput : new Date(nowInput);
  const nextTransitionUtc = isAtOrPastFinishCutoff
    ? startOfTomorrowUtc
    : finishCutoffTodayUtc;
  const msUntilNextTransition = Math.max(
    1000,
    nextTransitionUtc.getTime() - actualNow.getTime()
  );

  return {
    todayKey: getIstDateKey(nowInput),
    startOfTodayUtc,
    finishCutoffTodayUtc,
    startOfTomorrowUtc,
    isAtOrPastFinishCutoff,
    msUntilNextTransition
  };
};

/**
 * Classify an event into 'live' | 'upcoming' | 'past':
 * Accepts either a full event object ({ eventDate, startTime, endTime }) or just eventDate.
 * - Before (startTime - 2h) -> 'upcoming'
 * - Between (startTime - 2h) and (endTime + 2h) -> 'live'
 * - After (endTime + 2h) -> 'past'
 */
export const classifyEventLifecycle = (eventOrDate, nowInput = new Date()) => {
  if (!eventOrDate) return 'upcoming';

  const isEventObj =
    typeof eventOrDate === 'object' &&
    !(eventOrDate instanceof Date) &&
    eventOrDate !== null;
  const eventDate = isEventObj ? eventOrDate.eventDate : eventOrDate;
  if (!eventDate) return 'upcoming';

  if (isEventObj) {
    const windowUtc = getEventWindowUtc(eventOrDate);
    if (windowUtc) {
      const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
      const nowMs = now.getTime();
      if (nowMs < windowUtc.liveFromUtc.getTime()) return 'upcoming';
      if (nowMs <= windowUtc.completeAtUtc.getTime()) return 'live';
      return 'past';
    }
  }

  // Fallback for date-only input or events without parseable startTime
  const eventKey = getIstDateKey(eventDate);
  if (!eventKey) return 'upcoming';

  const { todayKey, isAtOrPastFinishCutoff } = getIstDayBoundaries(nowInput);

  if (eventKey > todayKey) return 'upcoming';
  if (eventKey < todayKey) return 'past';
  return isAtOrPastFinishCutoff ? 'past' : 'live';
};

export const partitionEventsByLifecycle = (events = [], nowInput = new Date()) => {
  const live = [];
  const upcoming = [];
  const past = [];

  for (const evt of events) {
    const phase = classifyEventLifecycle(evt, nowInput);
    if (phase === 'live') {
      live.push(evt);
    } else if (phase === 'upcoming') {
      upcoming.push(evt);
    } else {
      past.push(evt);
    }
  }

  return { live, upcoming, past };
};
