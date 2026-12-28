import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import RagChunk from '../models/RagChunk.js';
import { loadDocsSources } from '../rag/sources/docsSource.js';
import { formatEventSource } from '../rag/sources/eventsSource.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DOCS_DIR = path.resolve(__dirname, '../rag/docs');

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

export async function embedText(text) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_EMBED_MODEL || 'text-embedding-004').trim();
  if (!apiKey) return [];
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:embedContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: { parts: [{ text: String(text || '').slice(0, 4000) }] } }),
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => ({}));
  return Array.isArray(data?.embedding?.values) ? data.embedding.values : [];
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

export async function syncKnowledgeBase(EventModel, docsDir = DEFAULT_DOCS_DIR) {
  const docs = await loadDocsSources(docsDir);
  const events = EventModel
    ? await EventModel.find({ status: 'published' }).lean().catch(() => [])
    : [];

  const sources = [
    ...docs,
    ...events.map(formatEventSource),
  ];

  const validSourceKeys = sources.map((s) => s.sourceKey);
  await RagChunk.deleteMany({ sourceKey: { $nin: validSourceKeys } });

  let updatedChunks = 0;
  for (const src of sources) {
    if (!src.text) continue;
    const res = await upsertSource(src);
    updatedChunks += res.updated;
  }

  return { sourcesCount: sources.length, updatedChunks };
}

export async function answerWithRag(question, topK = 4) {
  const cleanQ = String(question || '').trim().slice(0, 600);
  if (!cleanQ) return { answer: 'Please ask a question.', sources: [] };

  const qEmb = await embedText(cleanQ);
  const allChunks = await RagChunk.find({}).limit(400).lean();

  const scored = allChunks
    .map((c) => ({
      ...c,
      score: qEmb.length && c.embedding?.length
        ? cosineSimilarity(qEmb, c.embedding)
        : c.text.toLowerCase().includes(cleanQ.toLowerCase().split(/\s+/)[0] || '') ? 0.2 : 0,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  const context = scored.map((c, idx) => `[#${idx + 1} ${c.title}] ${c.text}`).join('\n');
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite').trim();

  if (!apiKey || !context) {
    return {
      answer: 'Is info ka record abhi knowledge base mein nahi hai.',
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
            'Answer ONLY using the provided AWS-SBG context. If not found, say you do not have that information in the knowledge base.',
            `Context:\n${context}`,
            `Question: ${cleanQ}`,
          ].join('\n\n'),
        }],
      }],
      generationConfig: { temperature: 0.2 },
    }),
  });

  const data = await res.json().catch(() => ({}));
  const answer = data?.candidates?.[0]?.content?.parts?.map((p) => p?.text || '').join('').trim()
    || 'Is info ka record abhi knowledge base mein nahi hai.';

  const sources = [...new Map(scored.map((s) => [s.sourceKey, { title: s.title, url: s.url, type: s.sourceType }])).values()];
  return { answer, sources };
}
