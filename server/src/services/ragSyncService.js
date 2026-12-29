import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import RagChunk from '../models/RagChunk.js';
import { loadDocsSources } from '../rag/sources/docsSource.js';
import { formatEventSource } from '../rag/sources/eventsSource.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DOCS_DIR = path.resolve(__dirname, '../rag/docs');

// --- 1000-User Scale: In-Memory RagChunk Cache (5 min TTL) ---
let cachedChunks = null;
let cacheExpiresAt = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

export function clearRagCache() {
  cachedChunks = null;
  cacheExpiresAt = 0;
}

async function getCachedRagChunks() {
  const now = Date.now();
  if (cachedChunks && now < cacheExpiresAt) {
    return cachedChunks;
  }
  const chunks = await RagChunk.find({}).lean();
  cachedChunks = chunks;
  cacheExpiresAt = now + CACHE_TTL_MS;
  return chunks;
}

// --- 1000-User Scale: Simple Per-IP Rate Limiter (8 req / min) ---
const userHits = new Map();
export function checkRagRateLimit(key = 'global', limit = 8, windowMs = 60_000) {
  const now = Date.now();
  const entry = userHits.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  userHits.set(key, entry);
  // Cleanup stale entries occasionally
  if (userHits.size > 2000) {
    for (const [k, v] of userHits.entries()) {
      if (now > v.resetAt) userHits.delete(k);
    }
  }
  return entry.count <= limit;
}

export function hashText(text) {
  return crypto.createHash('sha256').update(String(text || '')).digest('hex');
}

export function chunkText(text, chunkSize = 500, overlap = 80) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const chunks = [];
  let start = 0;
  while (start < clean.length) {
    const end = Math.min(clean.length, start + chunkSize);
    chunks.push(clean.slice(start, end));
    if (end >= clean.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks;
}

function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) {
    return 0;
  }
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return normA && normB ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0;
}

function keywordFuzzyScore(query, text) {
  const qTokens = String(query || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((t) => t.length >= 2);
  if (!qTokens.length) return 0;
  const hay = String(text || '').toLowerCase();
  const hTokens = hay.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((t) => t.length >= 2);

  let hits = 0;
  for (const qt of qTokens) {
    if (hay.includes(qt)) {
      hits += 1;
    } else if (qt.length >= 4 && hTokens.some((ht) => ht.startsWith(qt.slice(0, 3)) || qt.startsWith(ht.slice(0, 3)))) {
      hits += 0.5;
    }
  }
  return hits / qTokens.length;
}

async function normalizeQueryForSearch(question) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite').trim();
  if (!apiKey) return question;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [{
            text: `Fix spelling mistakes and translate Hinglish to a clean English search query (max 15 words). Return ONLY the rewritten query, nothing else.\n\nQuery: ${question}`,
          }],
        }],
        generationConfig: { temperature: 0 },
      }),
    });
    if (!res.ok) return question;
    const data = await res.json().catch(() => ({}));
    const rewritten = data?.candidates?.[0]?.content?.parts?.map((p) => p?.text || '').join('').trim();
    return rewritten || question;
  } catch {
    return question;
  }
}

export async function embedText(text) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_EMBED_MODEL || 'text-embedding-004').trim();
  if (!apiKey) return [];
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:embedContent?key=${encodeURIComponent(apiKey)}`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: { parts: [{ text: String(text || '').slice(0, 4000) }] } }),
    });
    if (!res.ok) return [];
    const data = await res.json().catch(() => ({}));
    return Array.isArray(data?.embedding?.values) ? data.embedding.values : [];
  } catch {
    return [];
  }
}

function formatTeamSource(m) {
  const parts = [
    `Name: ${m.name}`,
    `Designation: ${m.designation}`,
    `Category: ${m.category}`,
    m.roleType ? `Role: ${m.roleType}` : '',
    m.teamId ? `Team/Department ID: ${m.teamId}` : '',
    m.department ? `Department: ${m.department}` : '',
    m.year ? `Year: ${m.year}` : '',
    m.branch ? `Branch: ${m.branch}` : '',
    m.badge ? `Badge: ${m.badge}` : '',
    m.biography ? `Bio: ${m.biography}` : '',
    m.linkedIn ? `LinkedIn: ${m.linkedIn}` : '',
    m.email ? `Email: ${m.email}` : '',
  ].filter(Boolean);
  return {
    sourceKey: `team:${m._id}`,
    sourceType: 'team',
    title: `Team Member: ${m.name} (${m.designation})`,
    url: '/team',
    text: parts.join(' | '),
  };
}

function formatAchievementSource(a) {
  const dateStr = a.date ? new Date(a.date).toDateString() : '';
  const parts = [
    `Achievement: ${a.title}`,
    a.category ? `Category: ${a.category}` : '',
    dateStr ? `Date: ${dateStr}` : '',
    a.featured ? 'Featured Milestone' : '',
    a.description ? `Details: ${a.description}` : '',
  ].filter(Boolean);
  return {
    sourceKey: `achievement:${a._id}`,
    sourceType: 'achievement',
    title: `Achievement: ${a.title}`,
    url: '/achievements',
    text: parts.join(' | '),
  };
}

function formatGallerySource(g) {
  const parts = [
    `Gallery Album: ${g.title}`,
    g.category ? `Category: ${g.category}` : '',
    g.imageCount ? `Photos count: ${g.imageCount}` : '',
    g.description ? `Description: ${g.description}` : '',
  ].filter(Boolean);
  return {
    sourceKey: `gallery:${g._id}`,
    sourceType: 'gallery',
    title: `Gallery: ${g.title}`,
    url: '/gallery',
    text: parts.join(' | '),
  };
}

// Strictly excludes quiz questions & correct answers
function formatQuizSource(q) {
  const startStr = q.startAt ? new Date(q.startAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '';
  const endStr = q.endAt ? new Date(q.endAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '';
  const totalQ = Array.isArray(q.questions) ? q.questions.length : 0;
  const parts = [
    `Quiz: ${q.title}`,
    `Week: ${q.weekNumber}`,
    `Status: ${q.status}`,
    `Category: ${q.category || 'AWS Cloud Fundamentals'}`,
    `Difficulty: ${q.difficulty || 'Beginner'}`,
    `Duration: ${q.durationMinutes} minutes`,
    totalQ ? `Total Questions: ${totalQ}` : '',
    q.scoring ? `Marks: +${q.scoring.correctMarks} correct, -${q.scoring.negativeMarks} negative` : '',
    startStr ? `Starts: ${startStr} IST` : '',
    endStr ? `Ends: ${endStr} IST` : '',
    q.description ? `Description: ${q.description}` : '',
  ].filter(Boolean);
  return {
    sourceKey: `quiz:${q._id}`,
    sourceType: 'quiz',
    title: `Week ${q.weekNumber} Quiz: ${q.title}`,
    url: '/quizzes',
    text: parts.join(' | '),
  };
}

function formatSettingsSource(s) {
  const clean = {};
  for (const [k, v] of Object.entries(s || {})) {
    if (['_id', '__v', 'createdAt', 'updatedAt'].includes(k)) continue;
    if (v === null || v === undefined || v === '') continue;
    if (typeof v === 'object') {
      clean[k] = JSON.stringify(v);
    } else {
      clean[k] = String(v);
    }
  }
  const text = Object.entries(clean).map(([k, v]) => `${k}: ${v}`).join(' | ');
  if (!text) return null;
  return {
    sourceKey: `settings:${s._id}`,
    sourceType: 'settings',
    title: 'AWS-SBG Website Info & Settings',
    url: '/',
    text,
  };
}

async function upsertSource(source) {
  const chunks = chunkText(source.text);
  const activeKeys = [];
  let updated = 0;

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const contentHash = hashText(chunk);
    const existing = await RagChunk.findOne({ sourceKey: source.sourceKey, chunkIndex: i }).lean();

    let embedding = existing?.embedding || [];
    if (!existing || existing.contentHash !== contentHash || embedding.length === 0) {
      embedding = await embedText(chunk);
      await RagChunk.updateOne(
        { sourceKey: source.sourceKey, chunkIndex: i },
        {
          $set: {
            sourceKey: source.sourceKey,
            sourceType: source.sourceType,
            title: source.title,
            url: source.url || '',
            chunkIndex: i,
            contentHash,
            text: chunk,
            embedding,
          },
        },
        { upsert: true }
      );
      updated += 1;
    }
    activeKeys.push(i);
  }

  await RagChunk.deleteMany({ sourceKey: source.sourceKey, chunkIndex: { $nin: activeKeys } });
  return { totalChunks: chunks.length, updated };
}

export async function syncKnowledgeBase(models = {}, docsDir = DEFAULT_DOCS_DIR) {
  // Backward compatible if a single EventModel was passed
  const m = models?.find ? { Event: models } : (models || {});

  const [docs, events, team, achievements, gallery, quizzes, settings] = await Promise.all([
    loadDocsSources(docsDir),
    m.Event ? m.Event.find({ $or: [{ publicationStatus: 'published' }, { status: 'published' }] }).lean().catch(() => []) : [],
    m.TeamMember ? m.TeamMember.find({ isPublished: true }).select('-profileImage').lean().catch(() => []) : [],
    m.Achievement ? m.Achievement.find({ isPublished: true }).select('-image').lean().catch(() => []) : [],
    m.GalleryAlbum ? m.GalleryAlbum.find({ isPublished: true }).select('-coverImage').lean().catch(() => []) : [],
    m.Quiz ? m.Quiz.find({ status: { $in: ['scheduled', 'live', 'completed', 'closed'] } }).select('-questions.correctOption -questions.explanation').lean().catch(() => []) : [],
    m.WebsiteSettings ? m.WebsiteSettings.find({}).lean().catch(() => []) : [],
  ]);

  const sources = [
    ...docs,
    ...events.map(formatEventSource),
    ...team.map(formatTeamSource),
    ...achievements.map(formatAchievementSource),
    ...gallery.map(formatGallerySource),
    ...quizzes.map(formatQuizSource),
    ...settings.map(formatSettingsSource).filter(Boolean),
  ];

  const validSourceKeys = sources.map((s) => s.sourceKey);
  await RagChunk.deleteMany({ sourceKey: { $nin: validSourceKeys } });

  let updatedChunks = 0;
  for (const src of sources) {
    if (!src?.text) continue;
    const res = await upsertSource(src);
    updatedChunks += res.updated;
  }

  clearRagCache();
  return {
    sourcesCount: sources.length,
    updatedChunks,
    counts: {
      docs: docs.length,
      events: events.length,
      team: team.length,
      achievements: achievements.length,
      gallery: gallery.length,
      quizzes: quizzes.length,
      settings: settings.length,
    },
  };
}

export async function answerWithRag(question, topK = 10) {
  const cleanQ = String(question || '').trim().slice(0, 600);
  if (!cleanQ) return { answer: 'Please ask a question.', sources: [] };

  const searchQ = await normalizeQueryForSearch(cleanQ);
  const [qEmb, allChunks] = await Promise.all([
    embedText(searchQ),
    getCachedRagChunks(),
  ]);

  const scored = allChunks
    .map((c) => {
      const vec = qEmb.length && c.embedding?.length ? cosineSimilarity(qEmb, c.embedding) : 0;
      const kw = Math.max(keywordFuzzyScore(cleanQ, `${c.title} ${c.text}`), keywordFuzzyScore(searchQ, `${c.title} ${c.text}`));
      const score = vec > 0 ? vec * 0.72 + kw * 0.28 : kw;
      return { ...c, score };
    })
    .sort((a, b) => b.score - a.score);

  const lowerQ = `${cleanQ} ${searchQ}`.toLowerCase();
  const wantedTypes = new Set();
  if (/\b(team|member|members|head|heads|co-head|technical|lead|leads|faculty|mentor|hod|president)\b/.test(lowerQ)) wantedTypes.add('team');
  if (/\b(event|events|workshop|session|seminar|hackathon|bootcamp)\b/.test(lowerQ)) wantedTypes.add('event');
  if (/\b(achievement|achievements|milestone|award|win)\b/.test(lowerQ)) wantedTypes.add('achievement');
  if (/\b(gallery|photo|photos|album|image|images)\b/.test(lowerQ)) wantedTypes.add('gallery');
  if (/\b(quiz|quizzes|test|leaderboard|score|marks)\b/.test(lowerQ)) wantedTypes.add('quiz');
  if (/\b(contact|social|email|about|club|setting|settings)\b/.test(lowerQ)) wantedTypes.add('settings');

  let relevant = [];
  if (wantedTypes.size > 0) {
    relevant = allChunks.filter((c) => wantedTypes.has(c.sourceType));
  }
  const topScored = scored.filter((c) => c.score >= 0.12).slice(0, 18);
  const merged = new Map(relevant.map((c) => [String(c._id || `${c.sourceKey}:${c.chunkIndex}`), c]));
  for (const tc of topScored) {
    merged.set(String(tc._id || `${tc.sourceKey}:${tc.chunkIndex}`), tc);
  }
  relevant = [...merged.values()].slice(0, 40);
  const context = relevant.map((c, idx) => `[#${idx + 1} ${c.title}] ${c.text}`).join('\n');
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite').trim();

  if (!apiKey) {
    return {
      answer: 'AI service abhi configured nahi hai.',
      sources: [],
    };
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        role: 'user',
        parts: [{
          text: [
            'You are the friendly, smart AI assistant for the AWS Student Build Group (AWS-SBG).',
            'Understand spelling mistakes and Hinglish naturally. Reply in the same language/style (English or Hinglish) the user used.',
            'FORMAT RULE: Put each point on its OWN new line starting with "- ". Leave a blank line between headings/sections and bullet groups. Use **bold** only for short labels (2-3 words max). Never write long URLs inline without a label.',
            'COMPLETENESS RULE: Include EVERY relevant detail found in the AWS-SBG context (dates, times, venue/mode, speakers, topics, registration status, team roles, quiz duration/marks, rules, links). Do NOT skip, truncate, or summarize away ANY matching record or fact—even if the answer is long. List EVERY matching item completely.',
            'Prioritize the provided AWS-SBG context for all club events, team members, achievements, gallery albums, quizzes, rules, QR attendance, and certificates. Never invent names, dates, or rules.',
            'If the context does not contain a specific club fact, honestly say you do not have that exact club record yet—and if it is a general tech/AWS question, give a clear, point-wise helpful answer.',
            context ? `AWS-SBG Context:\n${context}` : 'AWS-SBG Context: (No matching club record found for this query.)',
            `User Question: ${cleanQ}`,
          ].join('\n\n'),
        }],
      }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 2048 },
    }),
  });

  if (res.status === 429) {
    return {
      answer: 'Abhi bahut log ek saath poochh rahe hain, please 10 second baad try karo.',
      sources: [],
    };
  }
  const data = await res.json().catch(() => ({}));
  const answer = data?.candidates?.[0]?.content?.parts?.map((p) => p?.text || '').join('').trim()
    || 'Sorry, abhi response generate nahi ho paya. Thodi der baad try karo.';

  const sources = [...new Map(relevant.map((s) => [s.sourceKey, { title: s.title, url: s.url, type: s.sourceType }])).values()];
  return { answer, sources };
}
