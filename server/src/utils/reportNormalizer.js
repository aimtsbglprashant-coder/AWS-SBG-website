/**
 * Institutional Data Normalization & Grammar Utilities for Event Reports
 * Ensures consistent formatting and fluent English across Main Report, Proposal Letter, and PDF outputs.
 */

export const normalizeWhitespaceAndPunctuation = (raw = '') =>
  String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/\s+,/g, ',')
    .replace(/,([^\s\d])/g, ', $1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([.;:])/g, '$1')
    .replace(/,\s*,+/g, ',')
    .replace(/^[,\s]+|[,\s]+$/g, '')
    .trim();

export const normalizeVenueText = (rawVenue = '') => {
  let v = normalizeWhitespaceAndPunctuation(rawVenue);
  if (!v) return '';

  v = v
    .replace(/\bCSE\s+Dept\.?\b/gi, 'Department of Computer Science and Engineering')
    .replace(/\bDept\.?\s+of\s+CSE\b/gi, 'Department of Computer Science and Engineering')
    .replace(/\bIT\s+Dept\.?\b/gi, 'Department of Information Technology')
    .replace(/\bAIMT\s+Lucknow\b/gi, 'AIMT, Lucknow')
    .replace(
      /\bAmbalika Institute of Management and Technology Lucknow\b/gi,
      'Ambalika Institute of Management and Technology (AIMT), Lucknow'
    );

  return normalizeWhitespaceAndPunctuation(v);
};

export const normalizeTimeRange = (rawTime = '') => {
  const s = String(rawTime || '').trim();
  if (!s) return '';
  return s
    .replace(/\b(am|pm)\b/gi, (m) => m.toUpperCase())
    .replace(/\s*[-–—]\s*/g, ' – ')
    .replace(/\s{2,}/g, ' ')
    .trim();
};

export const normalizePersonRecord = (person = {}) => {
  if (!person || typeof person !== 'object') return person;
  return {
    ...person,
    name: normalizeWhitespaceAndPunctuation(person.name || ''),
    designation: normalizeWhitespaceAndPunctuation(person.designation || ''),
    role: normalizeWhitespaceAndPunctuation(person.role || ''),
    department: normalizeWhitespaceAndPunctuation(person.department || ''),
    organization: normalizeWhitespaceAndPunctuation(person.organization || ''),
    year: normalizeWhitespaceAndPunctuation(person.year || ''),
    branch: normalizeWhitespaceAndPunctuation(person.branch || '')
  };
};

export const normalizeInstitutionalHeaders = (headerCfg = {}) => ({
  ...headerCfg,
  instituteName: normalizeWhitespaceAndPunctuation(
    headerCfg.instituteName || 'Ambalika Institute of Management and Technology (AIMT), Lucknow'
  ),
  departmentName: normalizeWhitespaceAndPunctuation(
    headerCfg.departmentName || 'Department of Computer Science and Engineering'
  ),
  chapterName: normalizeWhitespaceAndPunctuation(
    headerCfg.chapterName || 'AWS Student Builder Group (AIMT)'
  )
});

/**
 * Selects grammatically accurate "a" vs "an" for phrases and acronyms.
 */
export const indefiniteArticle = (phrase = '') => {
  const clean = String(phrase || '').trim();
  if (!clean) return 'a';

  // Acronyms pronounced starting with vowel sounds (AWS -> "ay...", IAM -> "eye...", S3 -> "ess...", RDS -> "ar...", IT -> "eye...")
  const firstWord = clean.split(/[\s-]+/)[0] || '';
  if (/^(AWS|AIML|AI|IT|IAM|S3|EC2|RDS|HTML|HTTP|HTTPS|MERN|NLP|SQL|ML|UI|UX)$/i.test(firstWord)) {
    return /^(AWS|AIML|AI|IT|IAM|S3|EC2|RDS|HTML|HTTP|HTTPS|MERN|NLP|SQL|ML)$/i.test(firstWord)
      ? 'an'
      : 'a';
  }

  // Consonant sound exceptions starting with vowel letters (e.g. university, uniform, user, one-day)
  if (/^(?:uni|use|eu|once|one[- ])/i.test(clean)) return 'a';
  // Vowel sound exceptions starting with silent h (hour, honest, honor)
  if (/^(?:hour|honest|honor)/i.test(clean)) return 'an';

  return /^[aeiou]/i.test(clean) ? 'an' : 'a';
};

export const withIndefiniteArticle = (phrase = '') => {
  const clean = normalizeWhitespaceAndPunctuation(phrase);
  if (!clean) return '';
  return `${indefiniteArticle(clean)} ${clean}`;
};

/**
 * Normalizes audience / eligibility phrases cleanly for insertion inside prose
 * (avoids bugs like "for Open to Registered AIMT Students").
 */
export const formatAudienceClause = (raw = '') => {
  const clean = normalizeWhitespaceAndPunctuation(raw);
  if (!clean) return '';
  const lowercaseLeadingWord = (txt = '') => {
    const firstWord = txt.split(/[\s,]+/)[0] || '';
    if (!firstWord || /^[A-Z]{2,}/.test(firstWord) || /^(?:B\.?Tech|M\.?Tech|BCA|MCA|MBA)/i.test(firstWord)) {
      return txt;
    }
    return `${txt.charAt(0).toLowerCase()}${txt.slice(1)}`;
  };
  if (/^open\s+to\s+/i.test(clean)) {
    const rest = clean.replace(/^open\s+to\s+/i, '').trim();
    return rest ? `for ${lowercaseLeadingWord(rest)}` : '';
  }
  if (/^for\s+/i.test(clean)) {
    const rest = clean.replace(/^for\s+/i, '').trim();
    return rest ? `for ${lowercaseLeadingWord(rest)}` : '';
  }
  return `for ${lowercaseLeadingWord(clean)}`;
};

/**
 * Formats mode + venue into a smooth prepositional phrase ("offline at Seminar Hall..." or "online via Google Meet").
 */
export const formatModeAndVenueClause = (mode = '', venue = '') => {
  const m = String(mode || '').trim().toLowerCase();
  const v = normalizeVenueText(venue);
  if (m && v) {
    const prep = m === 'online' ? 'via' : 'at';
    return `${m} ${prep} ${v}`;
  }
  if (v) {
    const prep = /meet|zoom|teams|webex|online/i.test(v) ? 'via' : 'at';
    return `${prep} ${v}`;
  }
  return m ? `in ${m} mode` : '';
};

/**
 * Fixes common English grammar slips in report copy ("a Offline" -> "an Offline",
 * "for Open to Students" -> "for Students", awkward template phrases, duplicate spaces).
 */
export const polishInstitutionalGrammar = (raw = '') => {
  let txt = String(raw || '');
  if (!txt.trim()) return '';

  // Fix awkward boilerplate phrases if ever entered or returned by AI
  txt = txt
    .replace(/\bconcluded cleanly\b/gi, 'concluded successfully')
    .replace(/\bverified session domains\b/gi, 'core technical modules')
    .replace(/\bfor\s+Open\s+to\s+/gi, 'for ');

  // Fix incorrect "a <vowel-sound>" articles while preserving "a one-...", "a university", "a user", and "Q&A"
  txt = txt.replace(/(^|[\s(])([Aa])\s+([A-Za-z0-9-]+)/g, (match, prefix, art, nextWord) => {
    const cleanNext = nextWord.replace(/^[^A-Za-z0-9]+/, '');
    if (!cleanNext) return match;
    if (/^(?:one|once|uni|use|eu)/i.test(cleanNext)) return match;
    const isUpperA = art === 'A';
    const fixedArt = indefiniteArticle(cleanNext);
    if (fixedArt === 'an') {
      return `${prefix}${isUpperA ? 'An' : 'an'} ${nextWord}`;
    }
    return match;
  });

  // Fix "an <consonant>" if not silent-h or vowel-sound acronym
  txt = txt.replace(/(^|[\s(])([Aa]n)\s+([A-Za-z0-9-]+)/g, (match, prefix, art, nextWord) => {
    const cleanNext = nextWord.replace(/^[^A-Za-z0-9]+/, '');
    if (!cleanNext) return match;
    if (/^(?:AWS|AIML|AI|IT|IAM|S3|EC2|RDS|HTML|HTTP|HTTPS|MERN|NLP|SQL|ML|hour|honest|honor)/i.test(cleanNext)) {
      return match;
    }
    if (/^[aeiou]/i.test(cleanNext) && !/^(?:one|once|uni|use|eu)/i.test(cleanNext)) {
      return match;
    }
    const isUpperA = art.startsWith('A');
    return `${prefix}${isUpperA ? 'A' : 'a'} ${nextWord}`;
  });

  return txt.replace(/[ \t]{2,}/g, ' ').trim();
};

/**
 * Counts words cleanly after stripping markdown symbols.
 */
export const countWords = (raw = '') => {
  const clean = String(raw || '')
    .replace(/[#*_`>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return 0;
  return clean.split(' ').filter(Boolean).length;
};

/**
 * Enforces a hard word limit cleanly on a sentence or clause boundary without mangling Markdown bullets.
 */
export const trimToWordLimit = (raw = '', maxWords = 80) => {
  const clean = String(raw || '').trim();
  if (!clean || maxWords <= 0) return clean;
  if (countWords(clean) <= maxWords) return clean;

  const lines = clean.split(/\r?\n/);
  const kept = [];
  let usedWords = 0;

  for (const line of lines) {
    const wCount = countWords(line);
    if (usedWords + wCount <= maxWords) {
      kept.push(line);
      usedWords += wCount;
      continue;
    }

    const remaining = maxWords - usedWords;
    if (remaining >= 6) {
      const words = line.trim().split(/\s+/);
      let slice = words.slice(0, remaining).join(' ');
      // Prefer ending cleanly on a sentence terminator if within last 40% of remaining text
      const lastPeriod = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
      if (lastPeriod > slice.length * 0.55) {
        slice = slice.slice(0, lastPeriod + 1);
      } else if (!/[.!?]$/.test(slice)) {
        slice = `${slice.replace(/[,;:\-]+$/, '')}.`;
      }
      kept.push(slice);
    }
    break;
  }

  return kept.join('\n').trim();
};

/**
 * Parses a human-readable date string into a local calendar timestamp (UTC midnight of calendar date)
 * for comparing pre-event Proposal letterDate against eventDate safely.
 */
export const parseCalendarDate = (raw = '') => {
  const clean = String(raw || '').trim();
  if (!clean) return null;
  const iso = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    return Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  }
  const dmy = clean.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (dmy) {
    return Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
  }
  const parsed = new Date(clean);
  if (Number.isNaN(parsed.getTime())) return null;
  return Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
};
