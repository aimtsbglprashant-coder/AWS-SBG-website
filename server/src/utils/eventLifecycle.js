// India Standard Time (UTC+05:30) fixed offset in ms for AIMT Lucknow academic calendar
const IST_OFFSET_MS = 330 * 60 * 1000;
const DAILY_FINISH_HOUR = 23;
const DAILY_FINISH_MINUTE = 59;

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
 * - Before event date -> 'upcoming'
 * - On event date before 11:59 PM IST -> 'live'
 * - On event date at/after 11:59 PM IST or any later date -> 'past' (completed/finished)
 */
export const classifyEventLifecycle = (eventDate, nowInput = new Date()) => {
  if (!eventDate) return 'upcoming';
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
    const phase = classifyEventLifecycle(evt?.eventDate, nowInput);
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
