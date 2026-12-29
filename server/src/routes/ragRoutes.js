import { Router } from 'express';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { ragChatController, ragSyncController } from '../controllers/ragController.js';
import { getCachedAnswer, setCachedAnswer, clearQuestionCache } from '../services/multiAiService.js';

const router = Router();

// Per-IP Rate Limiter (8 requests / minute)
const userHits = new Map();
function ragRateLimiter(req, res, next) {
  const clientKey =
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.ip ||
    'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const limit = 8;

  const entry = userHits.get(clientKey) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  userHits.set(clientKey, entry);

  if (userHits.size > 2000) {
    for (const [k, v] of userHits.entries()) {
      if (now > v.resetAt) userHits.delete(k);
    }
  }

  if (entry.count > limit) {
    return res.status(429).json({
      answer: 'Thoda slow poochho bhai 🙂 1 minute mein max 8 sawal allowed hain. Kuch seconds baad try karo.',
      sources: [],
    });
  }
  return next();
}

// Keep only unique URLs and max 3 clean source chips
function cleanSources(sources) {
  if (!Array.isArray(sources)) return [];
  const seenUrls = new Set();
  const cleaned = [];

  for (const s of sources) {
    const url = s?.url || '';
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);

    let title = s?.title || 'View details';
    if (url === '/team') {
      title = 'Our Team';
    }

    cleaned.push({ title, url, type: s?.type });
    if (cleaned.length >= 3) break;
  }
  return cleaned;
}

// Safe 10-minute Question Cache Middleware (Zero Recursion)
function ragQuestionCache(req, res, next) {
  const question = String(req.body?.question || req.body?.message || '').trim();
  const cached = getCachedAnswer(question);
  if (cached) {
    return res.json(cached);
  }

  // Guard: wrap res.json only once per request
  if (res.locals.__ragCacheWrapped) {
    return next();
  }
  res.locals.__ragCacheWrapped = true;

  const origJson = res.json.bind(res);
  res.json = function safeRagJson(body) {
    res.json = origJson; // Immediately restore to prevent any recursion

    let payload = body;
    if (payload && typeof payload === 'object') {
      if (Array.isArray(payload.sources)) {
        payload = { ...payload, sources: cleanSources(payload.sources) };
      }
      if (
        res.statusCode === 200 &&
        payload.answer &&
        !String(payload.answer).includes('Maximum call stack') &&
        !String(payload.answer).includes('bahut log ek saath')
      ) {
        setCachedAnswer(question, payload);
      }
    }
    return origJson(payload);
  };

  return next();
}

router.post('/chat', ragRateLimiter, ragQuestionCache, ragChatController);
router.post('/sync', requireAdmin, (req, res, next) => {
  clearQuestionCache();
  return ragSyncController(req, res, next);
});

export default router;
