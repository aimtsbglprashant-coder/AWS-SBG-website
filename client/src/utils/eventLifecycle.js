// India Standard Time (UTC+05:30) fixed offset in ms for AIMT Lucknow event calendar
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
 * Classify an event date relative to today's IST date & 11:59 PM finish cutoff:
 * - Before event date -> 'upcoming'
 * - On event date before 11:59 PM IST -> 'live'
 * - On event date at/after 11:59 PM IST or past dates -> 'past'
 */
export const classifyEventLifecycle = (eventDate, nowInput = new Date()) => {
  if (!eventDate) return 'upcoming';
  const eventKey = getIstDateKey(eventDate);
  const istNow = toIstDate(nowInput) || toIstDate(new Date());
  if (!eventKey || !istNow) return 'upcoming';

  const todayKey = getIstDateKey(nowInput);
  if (eventKey > todayKey) return 'upcoming';
  if (eventKey < todayKey) return 'past';

  const minutesOfDay = istNow.getUTCHours() * 60 + istNow.getUTCMinutes();
  return minutesOfDay >= DAILY_FINISH_HOUR * 60 + DAILY_FINISH_MINUTE ? 'past' : 'live';
};

export const formatEventCalendarDate = (eventDate, options = { month: 'short', day: 'numeric', year: 'numeric' }) => {
  if (!eventDate) return 'Date TBD';
  const d = new Date(eventDate);
  if (Number.isNaN(d.getTime())) return 'Date TBD';
  return d.toLocaleDateString('en-US', { timeZone: 'Asia/Kolkata', ...options });
};
