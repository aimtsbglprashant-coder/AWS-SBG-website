import mongoose from 'mongoose';
import path from 'path';
import { PDFParse } from 'pdf-parse';
import { PDFDocument as PdfLibDocument } from 'pdf-lib';
import { Event } from '../models/Event.js';
import { EventReport } from '../models/EventReport.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { Attendance } from '../models/Attendance.js';
import { Certificate } from '../models/Certificate.js';
import { TeamMember } from '../models/TeamMember.js';
import { GalleryAlbum, GalleryImage } from '../models/Gallery.js';
import { WebsiteSettings } from '../models/WebsiteSettings.js';
import { studentLeader as defaultLeader, coreTeams as defaultCoreTeams } from '../data/teamData.js';
import { storageService } from './storageService.js';
import {
  hasInternalPlaceholderText,
  markdownToPlainText,
  stripInternalPromptNotes
} from '../utils/markdownReportParser.js';
import {
  formatModeAndVenueClause,
  normalizePersonRecord,
  normalizeTimeRange,
  normalizeVenueText,
  normalizeWhitespaceAndPunctuation,
  parseCalendarDate
} from '../utils/reportNormalizer.js';

export const MAX_REPORT_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
]);

const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation'
]);

const ALLOWED_BRANDING_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg']);
const ALLOWED_BRANDING_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml'
]);

const cleanMeaningfulCaption = (raw = '') => {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (
    /^(?:session moment|event photograph|session highlight photo|gallery[- ]photo[- ]?)\s*#?\d*$/i.test(
      val
    ) ||
    /—\s*session moment\s*\d+$/i.test(val)
  ) {
    return '';
  }
  return val;
};

const extractCurriculumTopicsFromDescription = (rawDescription = '', eventTitle = '') => {
  const plainDesc = markdownToPlainText(rawDescription || '');
  if (!plainDesc) return [];
  const lines = plainDesc.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const exploreIdx = lines.findIndex((l) =>
    /what you(?:'|’)?ll explore|key topics|topics covered|curriculum|agenda|session modules/i.test(l)
  );
  if (exploreIdx === -1) return [];

  const titleLower = String(eventTitle || '').trim().toLowerCase();
  const seen = new Set();
  const extracted = [];

  for (const rawLine of lines.slice(exploreIdx + 1, exploreIdx + 14)) {
    if (
      /interactive experiences|exciting|perks|refreshments|registration notice|register on|event details|date:|time:|venue:|participation limit|only \d+ seats|stickers|goodies/i.test(
        rawLine
      )
    ) {
      if (/interactive experiences|event details|registration notice/i.test(rawLine)) break;
      continue;
    }
    const cleanLine = rawLine.replace(/^[•\-*\d.)]+\s*/, '').trim();
    if (!cleanLine || cleanLine.length < 4 || cleanLine.length > 100) continue;
    if (titleLower && cleanLine.toLowerCase() === titleLower) continue;

    const sepMatch = cleanLine.match(/^(.+?)\s+[–—-]\s+(.+)$/);
    if (sepMatch && sepMatch[1].length >= 4 && sepMatch[1].length <= 65) {
      const title = sepMatch[1].trim();
      if (!seen.has(title.toLowerCase())) {
        seen.add(title.toLowerCase());
        extracted.push({ title, subtopics: [sepMatch[2].trim()] });
      }
    } else if (!seen.has(cleanLine.toLowerCase())) {
      seen.add(cleanLine.toLowerCase());
      extracted.push({ title: cleanLine, subtopics: [] });
    }
  }
  return extracted.slice(0, 10);
};

export const buildProposalPrefillFromEvent = (event, formattedDate, eventTime) => {
  const normalizedVenue = normalizeVenueText(event.venue || '');
  const normalizedTime = normalizeTimeRange(eventTime || '');
  const mode = event.eventMode || '';

  const speakerParts = [];
  if (Array.isArray(event.speakers) && event.speakers.length > 0) {
    for (const sp of event.speakers) {
      if (sp?.name) {
        speakerParts.push(
          normalizeWhitespaceAndPunctuation(
            [sp.name, sp.designation, sp.organization].filter(Boolean).join(' — ')
          )
        );
      }
    }
  } else if (event.speakerName) {
    speakerParts.push(
      normalizeWhitespaceAndPunctuation(
        [event.speakerName, event.speakerDesignation].filter(Boolean).join(' — ')
      )
    );
  }

  // Strictly factual future-tense pre-event intro & purpose — NEVER scrape promotional copy
  const dateClause = formattedDate ? ` scheduled for ${formattedDate}` : '';
  const timeClause = normalizedTime ? ` (${normalizedTime})` : '';
  const modeVenue = formatModeAndVenueClause(mode, normalizedVenue);
  const placeClause = modeVenue ? ` ${modeVenue}` : '';
  const speakerClause = speakerParts.length > 0 ? `, to be led by ${speakerParts.join('; ')}` : '';
  const introductionPurpose = `On behalf of the AWS Student Builder Group (AIMT), we submit this proposal seeking permission to organize "${event.title}"${dateClause}${timeClause}${placeClause}${speakerClause}. This upcoming program is planned as an interactive technical session designed to offer structured exposure to modern engineering concepts under departmental guidance.`;
  const purpose = `This upcoming technical session will provide AIMT students with practical familiarity in cloud architecture principles, guided demonstrations, and interactive Q&A. Participants will be introduced to structured problem-solving workflows connecting academic theory with applied technical practice.`;

  const toPreEventObjective = (raw = '') => {
    const clean = normalizeWhitespaceAndPunctuation(raw).replace(/\.+$/, '');
    if (!clean) return '';
    if (/^to\s+[a-z]/i.test(clean)) return `${clean}.`;
    const stripped = clean.replace(/^introduction\s+to\s+/i, '').trim() || clean;
    const firstWord = stripped.split(/[\s-]+/)[0] || '';
    const keepCap =
      /^(AWS|Amazon|EC2|S3|IAM|RDS|VPC|AI|IT|ML|AIML|API|SQL|CloudFront|Lambda|Docker|Kubernetes)/i.test(
        firstWord
      ) || /^[A-Z0-9]{2,}/.test(firstWord);
    const formattedTarget = keepCap
      ? stripped
      : `${stripped.charAt(0).toLowerCase()}${stripped.slice(1)}`;
    return `To introduce participating students to ${formattedTarget}.`;
  };

  let proposedObjectives = [];
  if (Array.isArray(event.learningOutcomes) && event.learningOutcomes.length > 0) {
    proposedObjectives = event.learningOutcomes.map((s) => toPreEventObjective(s)).filter(Boolean).slice(0, 4);
  } else if (Array.isArray(event.topics) && event.topics.length > 0) {
    proposedObjectives = event.topics
      .map((t) => (typeof t === 'object' ? t.title : String(t || '')))
      .map((s) => toPreEventObjective(s))
      .filter(Boolean)
      .slice(0, 4);
  } else {
    const curriculum = extractCurriculumTopicsFromDescription(event.description || '', event.title);
    proposedObjectives = curriculum.map((t) => toPreEventObjective(t.title)).slice(0, 4);
  }

  const expectedOutcomes = Array.isArray(event.learningOutcomes)
    ? event.learningOutcomes.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 5)
    : [];

  // Never invent hardware resource assumptions, branch restrictions, seat capacities, rewards, or unverified timelines
  const structuredTimeline = Array.isArray(event.timeline)
    ? event.timeline
        .filter((t) => t?.timeSlot || t?.activity)
        .map((t) => ({
          timeSlot: normalizeTimeRange(t.timeSlot || ''),
          activity: normalizeWhitespaceAndPunctuation(t.activity || '')
        }))
    : [];

  return {
    sourceMode: 'structured',
    status: 'Draft',
    proposalTitle: `Proposal for Organizing ${event.title}`,
    referenceNumber: '',
    letterDate: '',
    recipientTitle: 'Faculty Coordinator / Head of Department (CSE)',
    institutionName: 'Ambalika Institute of Management and Technology (AIMT)',
    institutionAddress: 'Mohanlalganj, Raebareli Road, Lucknow, Uttar Pradesh',
    subject: `Request for Permission to Organize "${event.title}"`,
    salutation: 'Respected Sir/Madam,',
    introductionPurpose,
    purpose,
    proposedOverview: {
      proposedDate: formattedDate,
      proposedTime: normalizedTime,
      proposedMode: mode,
      proposedVenueOrPlatform: normalizedVenue,
      targetAudience: normalizeWhitespaceAndPunctuation(event.targetAudience || ''),
      expectedParticipants:
        typeof event.maxParticipants === 'number' && event.maxParticipants > 0
          ? String(event.maxParticipants)
          : '',
      proposedSpeaker: speakerParts.join('; ')
    },
    proposedObjectives,
    expectedOutcomes,
    resourcesRequired: [],
    proposedRewards: '',
    tentativeTimeline: structuredTimeline,
    approvalRequestClosing:
      'We kindly request your approval and institutional support so that arrangements may proceed smoothly under the AWS Student Builder Group banner.',
    signOff: 'Yours sincerely,',
    submittedBy: 'AWS Student Builder Group, AIMT'
  };
};

export const extractProposalDetailsFromText = (rawText = '') => {
  const cleanText = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!cleanText) return {};

  const lines = cleanText.split('\n').map((l) => l.trim()).filter(Boolean);

  const pickLabelValue = (pattern) => {
    for (const line of lines) {
      const m = line.match(pattern);
      if (m && m[1]) return m[1].trim();
    }
    return '';
  };

  const extractSectionBullets = (headingRegex, stopRegex) => {
    const startIdx = lines.findIndex((l) => headingRegex.test(l));
    if (startIdx === -1) return [];
    const results = [];
    for (let i = startIdx + 1; i < lines.length; i += 1) {
      const l = lines[i];
      if (stopRegex.test(l)) break;
      const cleaned = l.replace(/^[•\-*◦\d.)]+\s*/, '').trim();
      if (cleaned && cleaned.length > 3) results.push(cleaned);
    }
    return results.slice(0, 8);
  };

  const stopHeadings = /^(?:proposed event overview|objectives?|resources? required|rewards?|tentative (?:event )?timeline|conclusion|sincerely|to,|subject:|respected )/i;

  const proposalTitle =
    lines.find((l) => /^proposal for\s+/i.test(l)) || '';
  const letterDate = pickLabelValue(/^date\s*[:\-]\s*(.+)$/i);
  const subject = pickLabelValue(/^subject\s*[:\-]\s*(.+)$/i);
  const recipientTitle = pickLabelValue(/^(?:to\s*[:\-]?\s*)?((?:faculty coordinator|head of department|director|dean|hod|principal)[^\n]*)$/i);

  const salutationIdx = lines.findIndex((l) => /^respected\s+(?:sir|madam)/i.test(l));
  let introductionPurpose = '';
  if (salutationIdx !== -1) {
    const introLines = [];
    for (let i = salutationIdx + 1; i < lines.length && i < salutationIdx + 6; i += 1) {
      if (stopHeadings.test(lines[i])) break;
      introLines.push(lines[i]);
    }
    introductionPurpose = introLines.join(' ').trim();
  }

  const timeline = [];
  const timeSlotRegex = /^(\d{1,2}:\d{2}\s*(?:AM|PM)?\s*(?:[-–—]|to)\s*\d{1,2}:\d{2}\s*(?:AM|PM)?)\s+(.+)$/i;
  for (const line of lines) {
    const tm = line.match(timeSlotRegex);
    if (tm) {
      timeline.push({ timeSlot: tm[1].trim(), activity: tm[2].replace(/^[:\-–|]\s*/, '').trim() });
    }
  }

  const proposedObjectives = extractSectionBullets(
    /^(?:objectives?(?:\s+of\s+the\s+(?:proposed\s+)?event)?)/i,
    stopHeadings
  );
  const resourcesRequired = extractSectionBullets(
    /^resources?\s+required/i,
    stopHeadings
  );

  const rewardBullets = extractSectionBullets(/^rewards?/i, stopHeadings);

  const extracted = {};
  if (proposalTitle) extracted.proposalTitle = proposalTitle;
  if (letterDate) extracted.letterDate = letterDate;
  if (recipientTitle) extracted.recipientTitle = recipientTitle;
  if (subject) extracted.subject = subject;
  if (introductionPurpose) extracted.introductionPurpose = introductionPurpose;
  if (proposedObjectives.length > 0) extracted.proposedObjectives = proposedObjectives;
  if (resourcesRequired.length > 0) extracted.resourcesRequired = resourcesRequired;
  if (rewardBullets.length > 0) extracted.proposedRewards = rewardBullets.join(' ');
  if (timeline.length > 0) extracted.tentativeTimeline = timeline;

  const overviewMap = {
    proposedDate: pickLabelValue(/^proposed date\s*[:\-]?\s+(.+)$/i) || pickLabelValue(/^event date\s*[:\-]?\s+(.+)$/i),
    proposedTime: pickLabelValue(/^proposed time\s*[:\-]?\s+(.+)$/i) || pickLabelValue(/^time\s*[:\-]?\s+(.+)$/i),
    proposedMode: pickLabelValue(/^(?:proposed )?mode\s*[:\-]?\s+(.+)$/i),
    proposedVenueOrPlatform: pickLabelValue(/^(?:proposed )?(?:venue|platform)(?:\s*\/\s*(?:platform|venue))?\s*[:\-]?\s+(.+)$/i),
    targetAudience: pickLabelValue(/^target audience\s*[:\-]?\s+(.+)$/i),
    expectedParticipants: pickLabelValue(/^expected (?:participants|attendance)\s*[:\-]?\s+(.+)$/i),
    proposedSpeaker: pickLabelValue(/^(?:proposed )?(?:speaker|resource person)\s*[:\-]?\s+(.+)$/i)
  };
  const cleanOv = {};
  for (const [k, v] of Object.entries(overviewMap)) {
    if (v) cleanOv[k] = v;
  }
  if (Object.keys(cleanOv).length > 0) {
    extracted.proposedOverview = cleanOv;
  }

  return extracted;
};

export const getImageDimensionsFromBuffer = (buf) => {
  if (!buf || !Buffer.isBuffer(buf) || buf.length < 24) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset < buf.length - 9) {
      if (buf[offset] !== 0xff) break;
      const marker = buf[offset + 1];
      const len = buf.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xc3) {
        return { width: buf.readUInt16BE(offset + 7), height: buf.readUInt16BE(offset + 5) };
      }
      offset += 2 + len;
    }
  }
  return null;
};

const probeRemoteFileSize = async (url) => {
  if (!url || !/^https?:\/\//i.test(url)) return 0;
  try {
    const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(1200) });
    if (!res.ok) return 0;
    const len = Number(res.headers.get('content-length') || 0);
    return Number.isFinite(len) ? len : 0;
  } catch {
    return 0;
  }
};

const isLowPriorityScreenshot = (photo = {}) => {
  const txt = `${photo.caption || ''} ${photo.originalName || ''}`;
  return /\b(?:screenshot|screen[-_ ]?shot|leaderboard|quiz session)\b/i.test(txt);
};

export const selectFourRepresentativePhotos = (photos = []) => {
  if (!Array.isArray(photos) || photos.length === 0) return [];
  const items = photos.map((p, idx) => ({ ...p, _origIdx: idx }));

  const nonScreenshots = items.filter((p) => !isLowPriorityScreenshot(p));
  const pool = nonScreenshots.length >= 4 ? nonScreenshots : items;

  // Prefer higher-resolution originals (higher sizeBytes) while preserving distinct representative aspects
  const rankedPool = [...pool].sort((a, b) => {
    const sizeA = Number(a.sizeBytes || 0);
    const sizeB = Number(b.sizeBytes || 0);
    // Treat files >= 180KB as high-resolution originals
    const highResA = sizeA >= 180000 ? 1 : 0;
    const highResB = sizeB >= 180000 ? 1 : 0;
    if (highResA !== highResB) return highResB - highResA;
    if (sizeA && sizeB && Math.abs(sizeA - sizeB) > 60000) return sizeB - sizeA;
    return a._origIdx - b._origIdx;
  });

  const aspectRules = [
    {
      tag: 'speaker',
      regex: /\b(?:deep dive|presentation|speaker|keynote|workshop|demo|technical session)\b/i
    },
    {
      tag: 'engagement',
      regex: /\b(?:team photo|audience|crowd|participants|builders|students|engagement)\b/i
    },
    {
      tag: 'award',
      regex: /\b(?:1st quiz winner|quiz winner|winner|award|prize|felicitation)\b/i
    },
    {
      tag: 'ceremony',
      regex: /\b(?:lamp lighting by dg|lamp lighting|inauguration|welcome|ceremony|guest speaker)\b/i
    }
  ];

  const chosenUrls = new Set();
  const chosenIds = new Set();
  const selected = [];

  for (const rule of aspectRules) {
    const candidate = rankedPool.find(
      (p) =>
        !chosenIds.has(p._origIdx) &&
        !chosenUrls.has(p.url) &&
        rule.regex.test(`${p.caption || ''} ${p.originalName || ''}`)
    );
    if (candidate) {
      chosenIds.add(candidate._origIdx);
      chosenUrls.add(candidate.url);
      selected.push({ ...candidate, selectedForReport: true, categoryTag: rule.tag });
    }
  }

  for (const candidate of rankedPool) {
    if (selected.length >= 4) break;
    if (chosenIds.has(candidate._origIdx) || chosenUrls.has(candidate.url)) continue;
    chosenIds.add(candidate._origIdx);
    chosenUrls.add(candidate.url);
    selected.push({
      ...candidate,
      selectedForReport: true,
      categoryTag: candidate.categoryTag || ''
    });
  }

  const orderedSelected = selected.map((item, idx) => {
    const { _origIdx, ...clean } = item;
    return { ...clean, displayOrder: idx };
  });

  const unselected = items
    .filter((p) => !chosenIds.has(p._origIdx))
    .map((p, idx) => {
      const { _origIdx, ...clean } = p;
      return {
        ...clean,
        selectedForReport: false,
        displayOrder: orderedSelected.length + idx
      };
    });

  return [...orderedSelected, ...unselected];
};

const ALLOWED_DOC_EXTENSIONS = new Set([
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.csv',
  '.xls',
  '.xlsx',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx'
]);

const ALLOWED_REPORT_ROLES = new Set(['superadmin', 'admin', 'lead']);
const APPROVER_ROLES = new Set(['superadmin', 'admin']);

const sanitizeProposalPayload = (raw = {}) => {
  if (!raw || typeof raw !== 'object') return {};
  const cleaned = { ...raw };
  delete cleaned._allowApprovedProposalEdit;
  if (!cleaned.approvedBy || (typeof cleaned.approvedBy === 'string' && !cleaned.approvedBy.trim())) {
    cleaned.approvedBy = null;
  } else if (typeof cleaned.approvedBy === 'object' && cleaned.approvedBy._id) {
    cleaned.approvedBy = cleaned.approvedBy._id;
  } else if (!mongoose.Types.ObjectId.isValid(cleaned.approvedBy)) {
    cleaned.approvedBy = null;
  }
  return cleaned;
};

const createServiceError = (message, statusCode = 400) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const parseMinutesOfDay = (timeStr = '') => {
  const raw = String(timeStr || '').trim();
  if (!raw) return null;
  const m12 = raw.match(/^(\d{1,2})(?::([0-5]\d))?\s*(AM|PM)$/i);
  if (m12) {
    let h = Number(m12[1]);
    const mins = Number(m12[2] || '0');
    const period = m12[3].toUpperCase();
    if (h === 12) h = period === 'AM' ? 0 : 12;
    else if (period === 'PM') h += 12;
    return h * 60 + mins;
  }
  const m24 = raw.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (m24) {
    return Number(m24[1]) * 60 + Number(m24[2]);
  }
  return null;
};

export const computeEventDuration = (startTime, endTime) => {
  const startRaw = String(startTime || '').trim();
  let startPart = startRaw;
  let endPart = String(endTime || '').trim();

  if (startRaw && /\s*(?:[-–—]|\bto\b)\s*/i.test(startRaw)) {
    const parts = startRaw.split(/\s*(?:[-–—]|\bto\b)\s*/i);
    startPart = parts[0] || '';
    const startMinCandidate = parseMinutesOfDay(startPart);
    const existingEndMin = parseMinutesOfDay(endPart);
    if (
      parts[1] &&
      parseMinutesOfDay(parts[1]) !== null &&
      (existingEndMin === null ||
        (startMinCandidate !== null && existingEndMin <= startMinCandidate))
    ) {
      endPart = parts[1];
    }
  }

  const startMin = parseMinutesOfDay(startPart);
  const endMin = parseMinutesOfDay(endPart);
  if (startMin === null || endMin === null || endMin <= startMin) return '';

  const diff = endMin - startMin;
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  if (hours > 0 && mins > 0) return `${hours} hr ${mins} mins`;
  if (hours > 0) return `${hours} ${hours === 1 ? 'Hour' : 'Hours'}`;
  return `${mins} Minutes`;
};

const formatDisplayTimeRange = (startTime, endTime) => {
  const start = String(startTime || '').trim();
  const end = String(endTime || '').trim();
  if (!start && !end) return '';
  if (start && /[-–—]|\bto\b/i.test(start)) return start;
  return end ? `${start} - ${end}` : start;
};

const mapTopicStringsToStructure = (topics = []) => {
  if (!Array.isArray(topics)) return [];
  return topics
    .map((item) => {
      if (typeof item === 'object' && item !== null) {
        return {
          title: String(item.title || '').trim(),
          subtopics: Array.isArray(item.subtopics)
            ? item.subtopics.map((s) => String(s || '').trim()).filter(Boolean)
            : []
        };
      }
      const raw = String(item || '').trim();
      if (!raw) return null;
      const colonIdx = raw.indexOf(':');
      if (colonIdx > 0 && colonIdx < 60) {
        return {
          title: raw.slice(0, colonIdx).trim(),
          subtopics: [raw.slice(colonIdx + 1).trim()].filter(Boolean)
        };
      }
      return { title: raw, subtopics: [] };
    })
    .filter((t) => t && t.title);
};

const personFromTeamMember = (member, overrideRole = '') => {
  if (!member) {
    return {
      name: '',
      designation: '',
      role: '',
      department: '',
      organization: 'AWS Student Builder Group (AIMT)',
      year: '',
      branch: '',
      isExternal: false
    };
  }
  return normalizePersonRecord({
    name: String(member.name || '').trim(),
    designation: String(member.designation || member.role || overrideRole || '').trim(),
    role: String(overrideRole || member.roleType || member.role || '').trim(),
    department: String(member.department || 'Department of Computer Science and Engineering').trim(),
    organization: 'AWS Student Builder Group (AIMT)',
    year: String(member.year || '').trim(),
    branch: String(member.branch || '').trim(),
    isExternal: false
  });
};

export const eventReportService = {
  assertCanAccessReports(admin) {
    if (!admin || !ALLOWED_REPORT_ROLES.has(admin.role)) {
      throw createServiceError('Unauthorized: authorized organizer role required.', 403);
    }
  },

  assertCanModifyReport(report, admin) {
    this.assertCanAccessReports(admin);
    if (APPROVER_ROLES.has(admin.role)) return;
    const ownerId = report?.createdBy?._id || report?.createdBy;
    if (!ownerId || String(ownerId) !== String(admin._id)) {
      throw createServiceError('Permission denied: you may only modify reports you created.', 403);
    }
  },

  assertCanApproveReport(admin) {
    if (!admin || !APPROVER_ROLES.has(admin.role)) {
      throw createServiceError('Permission denied: only admin or superadmin can approve final reports.', 403);
    }
  },

  validateReportMetricsAndCompleteness(report = {}) {
    const ov = report.overview || {};
    const obj = report.objective || {};
    const st = report.structure || {};
    const fb = report.feedbackAndTakeaways || {};
    const tm = report.organizingTeam || {};
    const ai = report.aiDrafts || {};
    const sourceMode = report.pdfConfig?.sectionSourceMode || {};

    const metricWarnings = [];
    const reg = typeof ov.registeredCount === 'number' ? ov.registeredCount : null;
    const att = typeof ov.attendedCount === 'number' ? ov.attendedCount : null;
    const cert = typeof ov.certificatesIssued === 'number' ? ov.certificatesIssued : null;
    const seatLimit = typeof ov.seatLimit === 'number' && ov.seatLimit > 0 ? ov.seatLimit : null;

    if (reg !== null && att !== null && att > reg) {
      metricWarnings.push(
        `Verified Attendance (${att}) exceeds Confirmed Registrations (${reg}).`
      );
    }
    if (att !== null && cert !== null && cert > att) {
      metricWarnings.push(
        `Certificates Issued (${cert}) exceeds Verified Attendance (${att}).`
      );
    }
    if (reg !== null && cert !== null && cert > reg) {
      metricWarnings.push(
        `Certificates Issued (${cert}) exceeds Confirmed Registrations (${reg}).`
      );
    }
    if (seatLimit !== null && reg !== null && reg > seatLimit) {
      metricWarnings.push(
        `Confirmed Registrations (${reg}) exceeds Event Seat Limit (${seatLimit}).`
      );
    }
    if (seatLimit !== null && att !== null && att > seatLimit) {
      metricWarnings.push(
        `Verified Attendance (${att}) exceeds Event Seat Limit (${seatLimit}).`
      );
    }

    // Rule C2: Validate Proposal letterDate is set and strictly prior to Event Date
    const prop = report.proposalLetter || {};
    const includeProposal = report.pdfConfig?.includeSections?.proposalLetter !== false;
    const proposalWarnings = [];
    if (includeProposal) {
      if (!String(prop.letterDate || '').trim()) {
        proposalWarnings.push('Proposal Letter Date is missing (must be prior to the event date).');
      } else {
        const letterMs = parseCalendarDate(prop.letterDate);
        const eventMs = parseCalendarDate(ov.eventDate);
        if (letterMs !== null && eventMs !== null && letterMs >= eventMs) {
          proposalWarnings.push(
            `Proposal Letter Date (${prop.letterDate}) must be earlier than the Event Date (${ov.eventDate}).`
          );
        }
      }
    }

    const hasClarification = Boolean(String(ov.metricsClarification || '').trim());
    const unclarifiedMetricAnomaly = metricWarnings.length > 0 && !hasClarification;

    const cleanObjectiveAi = stripInternalPromptNotes(ai.objective?.content || '');
    const cleanHighlightsAi = stripInternalPromptNotes(ai.sessionHighlights?.content || '');
    const cleanConclusionAi = stripInternalPromptNotes(ai.conclusion?.content || '');
    const cleanFeedbackAi = stripInternalPromptNotes(ai.feedbackAndTakeaways?.content || '');

    const hasObjective =
      sourceMode.objective === 'ai'
        ? Boolean(cleanObjectiveAi)
        : Boolean(
            String(obj.primaryObjective || '').trim() ||
              (obj.additionalObjectives || []).some((o) => String(o || '').trim()) ||
              cleanObjectiveAi
          );

    const hasHighlights =
      sourceMode.sessionHighlights === 'ai'
        ? Boolean(cleanHighlightsAi)
        : Boolean(
            (report.sessionHighlights || []).some(
              (h) => String(h?.title || '').trim() || String(h?.description || '').trim()
            ) || cleanHighlightsAi
          );

    const hasConclusion =
      sourceMode.conclusion === 'ai'
        ? Boolean(cleanConclusionAi)
        : Boolean(
            String(fb.conclusion || '').trim() ||
              String(fb.overallOutcome || '').trim() ||
              cleanConclusionAi
          );

    const eventTitleLower = String(ov.eventName || '').trim().toLowerCase();
    const hasTopics = (report.topicsCovered || []).some((t) => {
      const title = String(t?.title || '').trim();
      return Boolean(title) && (!eventTitleLower || title.toLowerCase() !== eventTitleLower);
    });
    const hasTeam = Boolean(
      String(tm.awsSbgLeader?.name || '').trim() ||
        String(tm.facultyAdvisor?.name || '').trim()
    );

    const missingRequiredSections = [];
    if (!String(ov.eventName || '').trim() || !String(ov.eventDate || '').trim()) {
      missingRequiredSections.push('Event Details (Event Name and Date)');
    }
    if (!hasObjective) {
      missingRequiredSections.push('Objective (Primary Objective or verified AI draft)');
    }
    if (!String(st.eventFormat || '').trim() || !String(st.eligibleParticipants || '').trim()) {
      missingRequiredSections.push('Event Structure (Format and Eligible Participants)');
    }
    if (!hasTopics) {
      missingRequiredSections.push(
        'Topics Covered (at least one verified technical topic; cannot be just the event title)'
      );
    }
    if (!hasHighlights) {
      missingRequiredSections.push('Session Highlights (actual activities or verified AI draft)');
    }
    if (!hasTeam) {
      missingRequiredSections.push('Organizing Team (AWS SBG Leader or Faculty Advisor)');
    }
    if (!hasConclusion) {
      missingRequiredSections.push('Conclusion (event conclusion or overall outcome)');
    }

    const internalPlaceholderFound =
      (sourceMode.objective === 'ai' && hasInternalPlaceholderText(ai.objective?.content)) ||
      (sourceMode.sessionHighlights === 'ai' && hasInternalPlaceholderText(ai.sessionHighlights?.content)) ||
      (sourceMode.feedbackAndTakeaways === 'ai' && hasInternalPlaceholderText(ai.feedbackAndTakeaways?.content)) ||
      (sourceMode.conclusion === 'ai' && hasInternalPlaceholderText(ai.conclusion?.content)) ||
      (cleanFeedbackAi === '' && sourceMode.feedbackAndTakeaways === 'ai');

    if (internalPlaceholderFound) {
      missingRequiredSections.push('AI Draft section still contains incomplete/placeholder guidance');
    }

    const poster = report.documents?.eventPoster || {};
    const allPhotos = Array.isArray(report.documents?.photographs)
      ? report.documents.photographs
      : [];
    const selectedPhotos = allPhotos.some((p) => p?.selectedForReport === true)
      ? allPhotos.filter((p) => p?.selectedForReport === true)
      : allPhotos;

    const assetWarnings = [];
    if (
      (poster.width > 0 && (poster.width < 1000 || poster.height < 480)) ||
      (poster.sizeBytes > 0 && poster.sizeBytes < 50000)
    ) {
      assetWarnings.push(
        `Official Event Poster resolution (${poster.width || '?'}x${poster.height || '?'}px) may look blurry in print. Upload a sharper original asset (recommended >= 1400px wide).`
      );
    }
    if (allPhotos.length > 0 && (selectedPhotos.length < 4 || selectedPhotos.length > 6)) {
      assetWarnings.push(
        `Event Gallery must contain between 4 and 6 selected photographs (currently ${selectedPhotos.length} selected).`
      );
    }
    const uncaptionedCount = selectedPhotos.filter((p) => !String(p?.caption || '').trim()).length;
    if (uncaptionedCount > 0) {
      assetWarnings.push(
        `Event Gallery: ${uncaptionedCount} selected photograph(s) need a caption before final approval/export.`
      );
      missingRequiredSections.push(`Photo Captions (${uncaptionedCount} selected photo(s) missing caption)`);
    }

    const missingDataWarnings = [];
    if (!String(fb.studentFeedback || '').trim()) {
      missingDataWarnings.push('Student Feedback is empty (omitted from PDF unless entered).');
    }
    if (
      !(fb.learningOutcomes || []).some((l) => String(l || '').trim()) &&
      !(obj.expectedOutcomes || []).some((l) => String(l || '').trim())
    ) {
      missingDataWarnings.push('Learning Outcomes are empty.');
    }
    if (!(ov.activitiesConducted || []).some((a) => String(a || '').trim()) && !(report.sessionHighlights || []).length) {
      missingDataWarnings.push('Activities Conducted / Session Highlights are empty.');
    }

    return {
      metricWarnings: [...metricWarnings, ...proposalWarnings],
      assetWarnings,
      proposalWarnings,
      missingDataWarnings,
      hasClarification,
      unclarifiedMetricAnomaly,
      missingRequiredSections,
      canApprove: missingRequiredSections.length === 0 && !unclarifiedMetricAnomaly
    };
  },

  async getDefaultOrganizingTeam() {
    const dbMembers = await TeamMember.find({ isPublished: true })
      .sort({ displayOrder: 1 })
      .lean();

    const findDbHead = (teamId) =>
      dbMembers.find((m) => m.teamId === teamId && m.roleType === 'head');
    const findDbCoHead = (teamId) =>
      dbMembers.find((m) => m.teamId === teamId && m.roleType === 'co-head');
    const findFallbackHead = (teamId) =>
      defaultCoreTeams.find((t) => t.id === teamId)?.head;
    const findFallbackCoHead = (teamId) =>
      defaultCoreTeams.find((t) => t.id === teamId)?.coHead;

    const leaderDoc =
      dbMembers.find((m) => m.category === 'student_leader') || {
        name: defaultLeader.name,
        designation: defaultLeader.role,
        department: defaultLeader.institution,
        year: defaultLeader.year,
        branch: defaultLeader.branch
      };

    const facultyDoc =
      dbMembers.find((m) => /faculty advisor/i.test(m.designation || '')) ||
      dbMembers.find((m) => m.category === 'institutional') || {
        name: '',
        designation: 'Faculty Advisor',
        department: 'Department of Computer Science & Engineering'
      };

    const eventHead = findDbHead('events-management') || findFallbackHead('events-management');
    const techHead = findDbHead('technical') || findFallbackHead('technical');
    const communityHead = findDbHead('community-outreach') || findFallbackHead('community-outreach');
    const marketingHead = findDbHead('marketing-sponsorship') || findFallbackHead('marketing-sponsorship');
    const contentHead = findDbHead('content-design') || findFallbackHead('content-design');

    return {
      awsSbgLeader: personFromTeamMember(leaderDoc, 'AWS SBG Leader'),
      facultyAdvisor: personFromTeamMember(facultyDoc, 'Faculty Advisor'),
      eventManagementHead: personFromTeamMember(eventHead, 'Event & Management Head'),
      technicalHead: personFromTeamMember(techHead, 'Technical Head'),
      communityOutreachHead: personFromTeamMember(communityHead, 'Community & Outreach Head'),
      marketingSponsorshipHead: personFromTeamMember(marketingHead, 'Marketing & Sponsorship Head'),
      contentDesignHead: personFromTeamMember(contentHead, 'Content & Design Head'),
      sessionPresenters: [],
      studentCoordinators: [],
      volunteers: [],
      additionalContributors: []
    };
  },

  async getEventPrefillData(eventId) {
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      throw createServiceError('Invalid event ID format.', 400);
    }

    const event = await Event.findById(eventId).lean();
    if (!event) {
      throw createServiceError('Selected event not found.', 404);
    }

    const [
      registeredCount,
      attendedCount,
      certificatesIssued,
      organizingTeam,
      linkedAlbums,
      certRecords,
      attRecords,
      confirmedRegRecords
    ] = await Promise.all([
      EventRegistration.countDocuments({
        eventId: event._id,
        registrationStatus: 'PARTICIPANT_CONFIRMED'
      }),
      Attendance.countDocuments({ eventId: event._id }),
      Certificate.countDocuments({ eventId: event._id }),
      this.getDefaultOrganizingTeam(),
      GalleryAlbum.find({ eventId: event._id }).select('_id title coverImage').lean(),
      Certificate.find({ eventId: event._id }).select('rollNumber').lean(),
      Attendance.find({ eventId: event._id }).select('rollNumber').lean(),
      EventRegistration.find({ eventId: event._id, registrationStatus: 'PARTICIPANT_CONFIRMED' })
        .select('rollNumber')
        .lean()
    ]);

    const albumIds = linkedAlbums.map((a) => a._id);
    const galleryImages =
      albumIds.length > 0
        ? await GalleryImage.find({ albumId: { $in: albumIds } })
            .sort({ uploadedAt: 1 })
            .limit(100)
            .lean()
        : [];

    const presenters = [];
    if (Array.isArray(event.speakers) && event.speakers.length > 0) {
      for (const sp of event.speakers) {
        if (sp?.name) {
          presenters.push(
            normalizePersonRecord({
              name: String(sp.name).trim(),
              designation: String(sp.designation || '').trim(),
              organization: String(sp.organization || '').trim(),
              department: '',
              role: 'Session Presenter',
              isExternal: Boolean(sp.organization && !/aimt|sbg/i.test(sp.organization))
            })
          );
        }
      }
    } else if (event.speakerName) {
      presenters.push(
        normalizePersonRecord({
          name: String(event.speakerName).trim(),
          designation: String(event.speakerDesignation || '').trim(),
          organization: '',
          department: '',
          role: 'Session Presenter',
          isExternal: true
        })
      );
    }

    organizingTeam.sessionPresenters = presenters;

    const posterUrl = event.innerPosterImage || event.coverImage || '';
    const formattedDate = event.eventDate
      ? new Date(event.eventDate).toLocaleDateString('en-US', {
          timeZone: 'Asia/Kolkata',
          month: 'long',
          day: 'numeric',
          year: 'numeric'
        })
      : '';
    const eventTime = normalizeTimeRange(formatDisplayTimeRange(event.startTime, event.endTime));
    const normalizedVenue = normalizeVenueText(event.venue || '');
    const duration = computeEventDuration(event.startTime, event.endTime);

    const validGallery = galleryImages.filter((img) => img.imageUrl);
    const probedPhotoSizes = await Promise.all(
      validGallery.map((img) => probeRemoteFileSize(img.imageUrl))
    );

    const rawPrefillPhotographs = validGallery.map((img, idx) => ({
      url: img.imageUrl,
      caption: cleanMeaningfulCaption(img.caption || img.title || ''),
      displayOrder: idx,
      sizeBytes: probedPhotoSizes[idx] || 0,
      filename: `gallery-${idx + 1}.jpg`,
      originalName: img.title || `gallery-photo-${idx + 1}`
    }));
    const prefillPhotographs = selectFourRepresentativePhotos(rawPrefillPhotographs);

    // Check poster resolution without mutating the source asset
    let posterMeta = posterUrl
      ? {
          url: posterUrl,
          filename: 'event-poster.jpg',
          originalName: `${event.slug || 'event'}-poster`,
          sizeBytes: 0,
          width: 0,
          height: 0
        }
      : {};
    if (posterUrl && /^https?:\/\//i.test(posterUrl)) {
      try {
        const posterRes = await fetch(posterUrl, { signal: AbortSignal.timeout(2500) });
        if (posterRes.ok) {
          const posterBuf = Buffer.from(await posterRes.arrayBuffer());
          const dims = getImageDimensionsFromBuffer(posterBuf);
          posterMeta = {
            ...posterMeta,
            sizeBytes: posterBuf.length,
            width: dims?.width || 0,
            height: dims?.height || 0
          };
        }
      } catch {
        // Ignore remote probe timeout offline
      }
    }

    const branding = await this.getReportBranding();

    const prefillOverview = {
      eventName: normalizeWhitespaceAndPunctuation(event.title || ''),
      eventDate: formattedDate,
      eventTime,
      mode: event.eventMode || 'Offline',
      platformOrVenue: normalizedVenue,
      duration,
      category: event.category || '',
      organizedBy: 'AWS Student Builder Group (AIMT)',
      eventDescription: markdownToPlainText(event.description || ''),
      registeredCount,
      attendedCount,
      certificatesIssued,
      seatLimit: typeof event.maxParticipants === 'number' ? event.maxParticipants : null,
      chiefGuest: '',
      activitiesConducted: [],
      quizWinners: [],
      metricsClarification: ''
    };

    const metricValidation = this.validateReportMetricsAndCompleteness({
      overview: prefillOverview,
      documents: {
        eventPoster: posterMeta,
        photographs: prefillPhotographs
      }
    });

    const mappedTopicsRaw = mapTopicStringsToStructure(event.topics);
    const mappedTopics =
      mappedTopicsRaw.length > 0
        ? mappedTopicsRaw
        : extractCurriculumTopicsFromDescription(event.description || '', event.title);

    // Build factual database cross-reference note when metric counts differ (never fabricate explanations)
    const attRollSet = new Set(attRecords.map((a) => String(a.rollNumber || '').trim().toUpperCase()).filter(Boolean));
    const regRollSet = new Set(confirmedRegRecords.map((r) => String(r.rollNumber || '').trim().toUpperCase()).filter(Boolean));
    let certMatchingQr = 0;
    let certMatchingConfirmedRegOnly = 0;
    let certUnmatched = 0;
    for (const c of certRecords) {
      const rn = String(c.rollNumber || '').trim().toUpperCase();
      if (rn && attRollSet.has(rn)) certMatchingQr += 1;
      else if (rn && regRollSet.has(rn)) certMatchingConfirmedRegOnly += 1;
      else certUnmatched += 1;
    }

    const extraMetricNotes = [...metricValidation.metricWarnings];
    if (certificatesIssued > attendedCount) {
      extraMetricNotes.push(
        `DB audit: ${certMatchingQr} certificate(s) match QR attendance roll numbers, ${certMatchingConfirmedRegOnly} match confirmed registrations without QR check-in, and ${certUnmatched} were uploaded independently. Verify and explain in Metrics Clarification before approval.`
      );
    }

    return {
      event: {
        _id: event._id,
        title: event.title,
        slug: event.slug,
        eventDate: event.eventDate,
        formattedDate,
        eventMode: event.eventMode || 'Offline',
        venue: normalizedVenue,
        startTime: event.startTime || '',
        endTime: event.endTime || '',
        duration,
        description: markdownToPlainText(event.description || ''),
        category: event.category || '',
        posterUrl
      },
      prefill: {
        eventId: event._id,
        reportTitle: `${event.title} — Event Report`,
        overview: prefillOverview,
        structure: {
          eventFormat: `${event.eventMode || 'Technical'} Session`,
          eligibleParticipants: event.eligibleParticipants || 'Registered AIMT students',
          participatingDepartments: ['Department of Computer Science and Engineering'],
          prerequisites: event.prerequisites || 'None required (introductory level).',
          certificateInformation:
            certificatesIssued > 0
              ? `Verified participation certificates issued via CertifyHub (${certificatesIssued} recorded).`
              : 'E-certificates issued to verified attendees upon attendance confirmation.'
        },
        topicsCovered: mappedTopics,
        feedbackAndTakeaways: {
          studentFeedback: '',
          learningOutcomes: Array.isArray(event.learningOutcomes)
            ? event.learningOutcomes.map((o) => String(o || '').trim()).filter(Boolean)
            : [],
          keyTakeaways: [],
          overallOutcome: '',
          conclusion: ''
        },
        proposalLetter: buildProposalPrefillFromEvent(event, formattedDate, eventTime),
        organizingTeam,
        documents: {
          eventPoster: posterMeta,
          photographs: prefillPhotographs
        },
        pdfConfig: {
          includeSections: {
            overview: true,
            objective: true,
            structure: true,
            topicsCovered: true,
            sessionHighlights: true,
            feedbackAndTakeaways: true,
            organizingTeam: true,
            conclusion: true,
            proposalLetter: true,
            supportingDocuments: true,
            glimpsesGallery: true
          },
          instituteHeader: {
            instituteName: branding.instituteName,
            departmentName: branding.departmentName,
            chapterName: branding.chapterName,
            instituteLogoUrl: branding.instituteLogo?.url || '',
            instituteLogoGridFsId: branding.instituteLogo?.gridFsFileId || null,
            instituteLogoMimeType: branding.instituteLogo?.mimeType || '',
            instituteLogoWidth: branding.instituteLogoWidth || 50,
            instituteLogoHeight: branding.instituteLogoHeight || 50,
            usePlaceholderSlot: Boolean(branding.usePlaceholderSlot)
          }
        }
      },
      metricWarnings: extraMetricNotes,
      assetWarnings: metricValidation.assetWarnings,
      missingFields: [
        !duration ? 'Duration' : null,
        !event.category ? 'Event Category' : null,
        mappedTopics.length === 0
          ? 'Topics Covered (enter actual technical topics covered in the session)'
          : 'Confirm extracted topics were actually covered during the session',
        'Primary Objective & Expected Outcomes (post-event verification)',
        'Session Highlights (what actually occurred during the event)',
        'Student Feedback & Key Takeaways',
        'Attendance Sheet / Supporting Documents'
      ].filter(Boolean)
    };
  },

  async getDashboardSummary() {
    const [
      totalEvents,
      reportsGenerated,
      draftReports,
      pendingApprovals,
      approvedReports,
      recentReports
    ] = await Promise.all([
      Event.countDocuments(),
      EventReport.countDocuments(),
      EventReport.countDocuments({ status: 'Draft' }),
      EventReport.countDocuments({ status: 'Ready for Review' }),
      EventReport.countDocuments({ status: { $in: ['Approved', 'Generated'] } }),
      EventReport.find()
        .select('reportCode reportTitle status version overview.eventName overview.eventDate currentPdf updatedAt createdAt eventId createdBy')
        .populate('eventId', 'title slug eventDate')
        .populate('createdBy', 'name email role')
        .sort({ updatedAt: -1 })
        .limit(8)
        .lean()
    ]);

    return {
      totalEvents,
      reportsGenerated,
      draftReports,
      pendingApprovals,
      approvedReports,
      recentReports
    };
  },

  async listReports({
    search = '',
    status = 'ALL',
    eventId = 'ALL',
    sortBy = 'updatedAt',
    sortOrder = 'desc',
    page = 1,
    limit = 25
  } = {}) {
    const query = {};
    if (status && status !== 'ALL' && status !== 'all') {
      query.status = status;
    }
    if (eventId && eventId !== 'ALL' && eventId !== 'all' && mongoose.Types.ObjectId.isValid(eventId)) {
      query.eventId = eventId;
    }
    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { reportTitle: regex },
        { reportCode: regex },
        { 'overview.eventName': regex },
        { 'overview.platformOrVenue': regex },
        { 'overview.category': regex }
      ];
    }

    const allowedSortFields = new Set(['updatedAt', 'createdAt', 'reportTitle', 'status', 'version']);
    const safeSortField = allowedSortFields.has(sortBy) ? sortBy : 'updatedAt';
    const safeDir = sortOrder === 'asc' ? 1 : -1;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 25, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [reports, total] = await Promise.all([
      EventReport.find(query)
        .populate('eventId', 'title slug eventDate eventMode venue')
        .populate('createdBy', 'name email role')
        .populate('lastModifiedBy', 'name email role')
        .populate('approvedBy', 'name email role')
        .sort({ [safeSortField]: safeDir })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      EventReport.countDocuments(query)
    ]);

    return {
      reports,
      pagination: {
        total,
        page: pageNum,
        pages: Math.max(1, Math.ceil(total / limitNum)),
        limit: limitNum
      }
    };
  },

  async getReportById(id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw createServiceError('Invalid report ID.', 400);
    }
    const report = await EventReport.findById(id)
      .populate('eventId', 'title slug eventDate eventMode venue coverImage innerPosterImage')
      .populate('createdBy', 'name email role')
      .populate('lastModifiedBy', 'name email role')
      .populate('approvedBy', 'name email role');
    if (!report) {
      throw createServiceError('Event report not found.', 404);
    }
    return report;
  },

  async createReport(payload, admin) {
    this.assertCanAccessReports(admin);

    const reportTitle = String(payload?.reportTitle || payload?.overview?.eventName || '').trim();
    if (!reportTitle) {
      throw createServiceError('Report title is required.', 400);
    }

    let resolvedEventId = null;
    if (payload?.eventId) {
      if (!mongoose.Types.ObjectId.isValid(payload.eventId)) {
        throw createServiceError('Invalid event ID provided.', 400);
      }
      const evExists = await Event.exists({ _id: payload.eventId });
      if (!evExists) {
        throw createServiceError('Linked event does not exist.', 404);
      }
      resolvedEventId = payload.eventId;
    }

    const organizingTeam =
      payload?.organizingTeam || (await this.getDefaultOrganizingTeam());

    const allowedInitialStatus =
      payload?.status === 'Ready for Review' ? 'Ready for Review' : 'Draft';

    const report = await EventReport.create({
      eventId: resolvedEventId,
      reportTitle,
      status: allowedInitialStatus,
      version: 1,
      overview: payload?.overview || {},
      objective: payload?.objective || {},
      structure: payload?.structure || {},
      topicsCovered: Array.isArray(payload?.topicsCovered) ? payload.topicsCovered : [],
      sessionHighlights: Array.isArray(payload?.sessionHighlights) ? payload.sessionHighlights : [],
      feedbackAndTakeaways: payload?.feedbackAndTakeaways || {},
      proposalLetter: sanitizeProposalPayload(payload?.proposalLetter || {}),
      organizingTeam,
      documents: payload?.documents || {},
      aiDrafts: payload?.aiDrafts || {},
      pdfConfig: payload?.pdfConfig || {},
      createdBy: admin._id,
      lastModifiedBy: admin._id,
      autosavedAt: new Date(),
      revisionHistory: [
        {
          version: 1,
          action: 'REPORT_CREATED',
          summary: `Created report "${reportTitle}"`,
          performedBy: admin._id,
          performedAt: new Date()
        }
      ]
    });

    return this.getReportById(report._id);
  },

  async updateReport(id, payload, admin, { isAutosave = false } = {}) {
    const report = await this.getReportById(id);
    this.assertCanModifyReport(report, admin);

    const editableSections = [
      'reportTitle',
      'eventId',
      'overview',
      'objective',
      'structure',
      'topicsCovered',
      'sessionHighlights',
      'feedbackAndTakeaways',
      'proposalLetter',
      'organizingTeam',
      'documents',
      'aiDrafts',
      'pdfConfig'
    ];

    // If modifying an already Approved or Generated report, bump working version without touching pdfHistory
    const wasFinalized = report.status === 'Approved' || report.status === 'Generated';
    if (wasFinalized && !isAutosave && payload?.status !== 'Approved') {
      report.version = (report.version || 1) + 1;
    }

    const mergeableObjectSections = new Set([
      'overview',
      'objective',
      'structure',
      'feedbackAndTakeaways',
      'proposalLetter',
      'organizingTeam',
      'documents'
    ]);

    for (const key of editableSections) {
      if (payload[key] !== undefined) {
        if (key === 'eventId') {
          if (payload.eventId && !mongoose.Types.ObjectId.isValid(payload.eventId)) {
            throw createServiceError('Invalid eventId reference.', 400);
          }
          report.eventId = payload.eventId || null;
        } else if (
          key === 'proposalLetter' &&
          report.proposalLetter?.status === 'Approved' &&
          payload._allowApprovedProposalEdit !== true &&
          payload.proposalLetter?._allowApprovedProposalEdit !== true &&
          payload.proposalLetter?.status !== 'Draft' &&
          payload.proposalLetter?.status !== 'Generated'
        ) {
          // Protect approved proposal from accidental overwrite during main report saves/autosaves
          continue;
        } else if (
          key === 'proposalLetter' &&
          payload[key] &&
          typeof payload[key] === 'object'
        ) {
          const currentVal = report.proposalLetter?.toObject
            ? report.proposalLetter.toObject()
            : report.proposalLetter || {};
          report.proposalLetter = sanitizeProposalPayload({
            ...currentVal,
            ...payload.proposalLetter
          });
        } else if (
          mergeableObjectSections.has(key) &&
          payload[key] &&
          typeof payload[key] === 'object' &&
          !Array.isArray(payload[key])
        ) {
          const currentVal = report[key]?.toObject ? report[key].toObject() : report[key] || {};
          report[key] = { ...currentVal, ...payload[key] };
        } else {
          report[key] = payload[key];
        }
      }
    }

    // Never allow bypassing approval endpoint directly to 'Approved' unless approver role explicitly sets status and report is complete
    if (payload?.status && ['Draft', 'Ready for Review', 'Approved'].includes(payload.status)) {
      if (payload.status === 'Approved') {
        this.assertCanApproveReport(admin);
        const validation = this.validateReportMetricsAndCompleteness(report);
        if (!validation.canApprove) {
          const issues = [
            ...validation.missingRequiredSections,
            ...(validation.unclarifiedMetricAnomaly ? validation.metricWarnings.map((w) => `${w} Clarification required.`) : [])
          ];
          const err = createServiceError(
            `Cannot approve incomplete report: ${issues.join(' ')}`,
            400
          );
          err.validation = validation;
          throw err;
        }
        report.status = 'Approved';
        report.approvedBy = admin._id;
        report.approvedAt = new Date();
      } else {
        report.status = payload.status;
      }
    } else if (wasFinalized && !isAutosave) {
      report.status = 'Draft';
    }

    report.lastModifiedBy = admin._id;
    report.autosavedAt = new Date();

    if (!isAutosave) {
      report.revisionHistory.push({
        version: report.version,
        action: 'REPORT_UPDATED',
        summary: `Updated report sections (v${report.version})`,
        performedBy: admin._id,
        performedAt: new Date()
      });
    }

    await report.save();
    return this.getReportById(report._id);
  },

  async approveReport(id, admin) {
    this.assertCanApproveReport(admin);
    const report = await this.getReportById(id);

    const validation = this.validateReportMetricsAndCompleteness(report);
    if (!validation.canApprove) {
      const issues = [
        ...validation.missingRequiredSections,
        ...(validation.unclarifiedMetricAnomaly
          ? validation.metricWarnings.map((w) => `${w} Please add a Metrics Clarification note in Event Overview.`)
          : [])
      ];
      const err = createServiceError(
        `Cannot approve incomplete report: ${issues.join(' | ')}`,
        400
      );
      err.validation = validation;
      throw err;
    }

    report.status = 'Approved';
    report.approvedBy = admin._id;
    report.approvedAt = new Date();
    report.lastModifiedBy = admin._id;
    report.revisionHistory.push({
      version: report.version,
      action: 'REPORT_APPROVED',
      summary: `Approved report v${report.version}`,
      performedBy: admin._id,
      performedAt: new Date()
    });

    await report.save();
    return this.getReportById(report._id);
  },

  async duplicateReport(id, admin) {
    this.assertCanAccessReports(admin);
    const source = await EventReport.findById(id).lean();
    if (!source) {
      throw createServiceError('Source report not found.', 404);
    }

    const cloned = await EventReport.create({
      eventId: source.eventId || null,
      reportTitle: `${source.reportTitle} (Copy)`,
      status: 'Draft',
      version: 1,
      overview: source.overview || {},
      objective: source.objective || {},
      structure: source.structure || {},
      topicsCovered: source.topicsCovered || [],
      sessionHighlights: source.sessionHighlights || [],
      feedbackAndTakeaways: source.feedbackAndTakeaways || {},
      proposalLetter: source.proposalLetter || {},
      organizingTeam: source.organizingTeam || {},
      documents: source.documents || {},
      aiDrafts: source.aiDrafts || {},
      pdfConfig: source.pdfConfig || {},
      currentPdf: {},
      pdfHistory: [],
      createdBy: admin._id,
      lastModifiedBy: admin._id,
      duplicatedFromReportId: source._id,
      revisionHistory: [
        {
          version: 1,
          action: 'REPORT_DUPLICATED',
          summary: `Duplicated from ${source.reportCode}`,
          performedBy: admin._id,
          performedAt: new Date()
        }
      ]
    });

    return this.getReportById(cloned._id);
  },

  async deleteReport(id, admin) {
    const report = await this.getReportById(id);
    this.assertCanModifyReport(report, admin);

    if ((report.status === 'Approved' || report.status === 'Generated') && !APPROVER_ROLES.has(admin.role)) {
      throw createServiceError('Approved or generated reports can only be removed by an administrator.', 403);
    }

    await EventReport.findByIdAndDelete(report._id);
    return true;
  },

  async uploadSupportingAttachment({ reportId, category, file, caption = '', admin }) {
    const report = await this.getReportById(reportId);
    this.assertCanModifyReport(report, admin);

    if (!file || !file.buffer || file.size <= 0) {
      throw createServiceError('Uploaded file is empty or missing.', 400);
    }
    if (file.size > MAX_REPORT_FILE_BYTES) {
      throw createServiceError('File exceeds maximum allowed size of 15 MB.', 400);
    }

    const originalName = String(file.originalname || 'attachment').trim();
    const ext = path.extname(originalName).toLowerCase();
    const mimeType = String(file.mimetype || '').toLowerCase();

    if (!ALLOWED_DOC_EXTENSIONS.has(ext) || !ALLOWED_DOC_MIMES.has(mimeType)) {
      throw createServiceError(
        `Unsupported file format (${ext || mimeType}). Allowed: PDF, PNG, JPG, WEBP, DOC/DOCX, XLS/XLSX, PPT/PPTX, CSV.`,
        400
      );
    }

    const imageOnlyCategories = new Set(['eventPoster', 'photographs']);
    if (imageOnlyCategories.has(category) && !ALLOWED_IMAGE_MIMES.has(mimeType)) {
      throw createServiceError('Only JPEG, PNG, or WebP images are supported for posters and photographs.', 400);
    }

    let posterPdfDims = null;
    let posterPdfPageCount = 0;
    if (category === 'eventPosterPdf') {
      if (mimeType !== 'application/pdf' || ext !== '.pdf') {
        throw createServiceError('Official Event Poster must be uploaded as a 1-page PDF file.', 400);
      }
      let parsedPosterPdf;
      try {
        parsedPosterPdf = await PdfLibDocument.load(file.buffer);
      } catch {
        throw createServiceError('Uploaded poster file is not a valid readable PDF.', 400);
      }
      posterPdfPageCount = parsedPosterPdf.getPageCount();
      if (posterPdfPageCount !== 1) {
        throw createServiceError(
          `Official Event Poster PDF must contain exactly 1 page (uploaded PDF has ${posterPdfPageCount} pages).`,
          400
        );
      }
      const pSize = parsedPosterPdf.getPage(0).getSize();
      posterPdfDims = { width: Math.round(pSize.width), height: Math.round(pSize.height) };
    }

    const safeSlug = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const gridFsId = await storageService.uploadBuffer(
      file.buffer,
      `${report.reportCode}-${category}-${Date.now()}-${safeSlug}`,
      mimeType,
      { reportId: report._id.toString(), category, uploadedBy: admin._id.toString() }
    );

    const imgDims = getImageDimensionsFromBuffer(file.buffer);
    const fileUrl = `/api/reports/${report._id}/attachments/${gridFsId}`;
    const attachmentMeta = {
      filename: safeSlug,
      originalName,
      mimeType,
      sizeBytes: file.size,
      width: posterPdfDims?.width || imgDims?.width || 0,
      height: posterPdfDims?.height || imgDims?.height || 0,
      pageCount: posterPdfPageCount || 0,
      gridFsFileId: gridFsId,
      url: fileUrl,
      uploadedAt: new Date()
    };

    if (category === 'eventPosterPdf') {
      report.documents.eventPosterPdf = attachmentMeta;
    } else if (category === 'eventPoster') {
      report.documents.eventPoster = attachmentMeta;
    } else if (category === 'attendanceSheet') {
      report.documents.attendanceSheet = attachmentMeta;
    } else if (category === 'proposalLetter') {
      report.documents.proposalLetter = attachmentMeta;
    } else if (category === 'photographs') {
      const existing = Array.isArray(report.documents.photographs) ? report.documents.photographs : [];
      const nextOrder = existing.length;
      const selectedCount = existing.filter((p) => p?.selectedForReport !== false).length;
      report.documents.photographs.push({
        ...attachmentMeta,
        caption: cleanMeaningfulCaption(caption),
        selectedForReport: selectedCount < 6,
        displayOrder: nextOrder
      });
    } else if (category === 'feedbackDocuments') {
      report.documents.feedbackDocuments.push(attachmentMeta);
    } else if (category === 'presentationSlides') {
      report.documents.presentationSlides.push(attachmentMeta);
    } else if (category === 'additionalDocuments') {
      report.documents.additionalDocuments.push(attachmentMeta);
    } else {
      throw createServiceError('Invalid document category specified.', 400);
    }

    report.lastModifiedBy = admin._id;
    report.revisionHistory.push({
      version: report.version,
      action: 'ATTACHMENT_UPLOADED',
      summary: `Uploaded ${originalName} under ${category}`,
      performedBy: admin._id,
      performedAt: new Date()
    });
    await report.save();

    return {
      attachment: attachmentMeta,
      report: await this.getReportById(report._id)
    };
  },

  async getReportBranding() {
    let settings = await WebsiteSettings.findOne().lean();
    if (!settings) {
      settings = (await WebsiteSettings.create({})).toObject();
    }
    const rb = settings.reportBranding || {};
    return {
      instituteName:
        rb.instituteName || 'Ambalika Institute of Management and Technology (AIMT), Lucknow',
      departmentName:
        rb.departmentName || 'Department of Computer Science and Engineering',
      chapterName: rb.chapterName || 'AWS Student Builder Group (AIMT)',
      instituteLogo: rb.instituteLogo || { url: '' },
      usePlaceholderSlot: Boolean(rb.usePlaceholderSlot),
      instituteLogoWidth: Number(rb.instituteLogoWidth) || 50,
      instituteLogoHeight: Number(rb.instituteLogoHeight) || 50
    };
  },

  async updateReportBranding(payload = {}, admin) {
    this.assertCanApproveReport(admin);
    let settings = await WebsiteSettings.findOne();
    if (!settings) {
      settings = await WebsiteSettings.create({});
    }
    const current = settings.reportBranding?.toObject
      ? settings.reportBranding.toObject()
      : settings.reportBranding || {};

    const clampedW = Math.min(Math.max(Number(payload.instituteLogoWidth ?? current.instituteLogoWidth ?? 50), 28), 80);
    const clampedH = Math.min(Math.max(Number(payload.instituteLogoHeight ?? current.instituteLogoHeight ?? 50), 28), 80);

    settings.reportBranding = {
      ...current,
      instituteName:
        payload.instituteName !== undefined ? String(payload.instituteName).trim() : current.instituteName,
      departmentName:
        payload.departmentName !== undefined ? String(payload.departmentName).trim() : current.departmentName,
      chapterName:
        payload.chapterName !== undefined ? String(payload.chapterName).trim() : current.chapterName,
      usePlaceholderSlot:
        payload.usePlaceholderSlot !== undefined ? Boolean(payload.usePlaceholderSlot) : Boolean(current.usePlaceholderSlot),
      instituteLogoWidth: clampedW,
      instituteLogoHeight: clampedH
    };
    if (payload.instituteLogoUrl !== undefined) {
      settings.reportBranding.instituteLogo = {
        ...(current.instituteLogo || {}),
        url: String(payload.instituteLogoUrl || '').trim(),
        gridFsFileId: null
      };
      if (payload.instituteLogoUrl) {
        settings.reportBranding.usePlaceholderSlot = false;
      }
    }
    settings.updatedAt = new Date();
    await settings.save();
    return this.getReportBranding();
  },

  async uploadBrandingLogo(file, admin) {
    this.assertCanApproveReport(admin);
    if (!file || !file.buffer || file.size <= 0) {
      throw createServiceError('Uploaded logo file is empty or missing.', 400);
    }
    if (file.size > 5 * 1024 * 1024) {
      throw createServiceError('Logo file must not exceed 5 MB.', 400);
    }

    const originalName = String(file.originalname || 'aimt-logo.png').trim();
    const ext = path.extname(originalName).toLowerCase();
    const mimeType = String(file.mimetype || '').toLowerCase();
    if (!ALLOWED_BRANDING_EXTENSIONS.has(ext) || !ALLOWED_BRANDING_MIMES.has(mimeType)) {
      throw createServiceError('Unsupported logo format. Allowed: PNG, JPEG, WEBP, SVG.', 400);
    }

    let safeBuffer = file.buffer;
    if (mimeType === 'image/svg+xml' || ext === '.svg') {
      const sanitizedSvg = file.buffer
        .toString('utf8')
        .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
        .replace(/\son\w+="[^"]*"/gi, '')
        .replace(/\son\w+='[^']*'/gi, '');
      safeBuffer = Buffer.from(sanitizedSvg, 'utf8');
    }

    let settings = await WebsiteSettings.findOne();
    if (!settings) {
      settings = await WebsiteSettings.create({});
    }
    const oldGridId = settings.reportBranding?.instituteLogo?.gridFsFileId;
    if (oldGridId) {
      await storageService.deleteFile(oldGridId).catch(() => {});
    }

    const safeSlug = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const gridFsId = await storageService.uploadBuffer(
      safeBuffer,
      `branding-aimt-${Date.now()}-${safeSlug}`,
      mimeType,
      { category: 'reportBrandingLogo', uploadedBy: admin._id.toString() }
    );

    const url = `/api/reports/branding/logo/${gridFsId}`;
    const current = settings.reportBranding?.toObject
      ? settings.reportBranding.toObject()
      : settings.reportBranding || {};
    settings.reportBranding = {
      ...current,
      instituteLogo: {
        filename: safeSlug,
        originalName,
        mimeType,
        sizeBytes: safeBuffer.length,
        gridFsFileId: gridFsId,
        url
      },
      usePlaceholderSlot: false
    };
    settings.updatedAt = new Date();
    await settings.save();
    return this.getReportBranding();
  },

  async removeBrandingLogo(admin, { mode = 'placeholder' } = {}) {
    this.assertCanApproveReport(admin);
    let settings = await WebsiteSettings.findOne();
    if (!settings) {
      settings = await WebsiteSettings.create({});
    }
    const oldGridId = settings.reportBranding?.instituteLogo?.gridFsFileId;
    if (oldGridId) {
      await storageService.deleteFile(oldGridId).catch(() => {});
    }
    const current = settings.reportBranding?.toObject
      ? settings.reportBranding.toObject()
      : settings.reportBranding || {};
    settings.reportBranding = {
      ...current,
      instituteLogo: {
        filename: '',
        originalName: '',
        mimeType: '',
        sizeBytes: 0,
        gridFsFileId: null,
        url: ''
      },
      usePlaceholderSlot: mode === 'placeholder'
    };
    settings.updatedAt = new Date();
    await settings.save();
    return this.getReportBranding();
  },

  async extractProposalFromPdf({ reportId = null, fileBuffer = null, admin }) {
    this.assertCanAccessReports(admin);

    let buffer = fileBuffer;
    if (!buffer && reportId) {
      const report = await this.getReportById(reportId);
      this.assertCanModifyReport(report, admin);
      const propDoc = report.documents?.proposalLetter;
      if (!propDoc?.gridFsFileId) {
        throw createServiceError('No uploaded Proposal PDF found on this report.', 400);
      }
      buffer = await storageService.readFileBuffer(propDoc.gridFsFileId);
    }

    if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
      throw createServiceError('Valid Proposal Letter PDF is required for extraction.', 400);
    }

    const parser = new PDFParse({ data: buffer });
    let rawText = '';
    try {
      const parsed = await parser.getText();
      rawText = parsed?.text || '';
    } finally {
      await parser.destroy().catch(() => {});
    }

    if (!rawText.trim()) {
      throw createServiceError(
        'The uploaded Proposal PDF does not contain extractable text (it may be a scanned image). Enter proposal details manually or include the original file.',
        400
      );
    }

    const extracted = extractProposalDetailsFromText(rawText);
    return {
      extracted,
      rawTextLength: rawText.length
    };
  },

  async approveProposalLetter(id, admin) {
    this.assertCanModifyReport(await this.getReportById(id), admin);
    const report = await this.getReportById(id);
    const prop = report.proposalLetter || {};
    const missing = [];
    if (!String(prop.proposalTitle || '').trim()) missing.push('Proposal Title');
    if (!String(prop.subject || '').trim()) missing.push('Subject');
    if (!String(prop.introductionPurpose || '').trim()) missing.push('Introduction & Purpose');
    if (missing.length > 0) {
      throw createServiceError(
        `Complete required Proposal Letter fields before approving: ${missing.join(', ')}.`,
        400
      );
    }

    report.proposalLetter.sourceMode = 'structured';
    report.proposalLetter.status = 'Approved';
    report.proposalLetter.approvedAt = new Date();
    report.proposalLetter.approvedBy = admin._id;
    report.lastModifiedBy = admin._id;
    report.revisionHistory.push({
      version: report.version,
      action: 'PROPOSAL_APPROVED',
      summary: 'Approved official Proposal Letter for PDF export',
      performedBy: admin._id,
      performedAt: new Date()
    });
    await report.save();
    return this.getReportById(report._id);
  }
};
