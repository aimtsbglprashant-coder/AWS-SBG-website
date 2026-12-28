// Multi-Provider AI Round-Robin + Fallback + 10-min Question Cache

const QUESTION_CACHE = new Map();
const QUESTION_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
let rrIndex = 0;

function normalizeQuestion(q) {
  return String(q || '').toLowerCase().trim().replace(/\s+/g, ' ');
}

export function getCachedAnswer(question) {
  const key = normalizeQuestion(question);
  if (!key) return null;
  const hit = QUESTION_CACHE.get(key);
  if (hit && Date.now() < hit.expiresAt) {
    return hit.value;
  }
  if (hit) QUESTION_CACHE.delete(key);
  return null;
}

export function setCachedAnswer(question, value) {
  const key = normalizeQuestion(question);
  if (!key || !value?.answer) return;
  QUESTION_CACHE.set(key, {
    value,
    expiresAt: Date.now() + QUESTION_CACHE_TTL_MS,
  });
  if (QUESTION_CACHE.size > 1000) {
    const now = Date.now();
    for (const [k, v] of QUESTION_CACHE.entries()) {
      if (now > v.expiresAt) QUESTION_CACHE.delete(k);
    }
  }
}

export function clearQuestionCache() {
  QUESTION_CACHE.clear();
}

function buildProviders() {
  const list = [];

  if (process.env.GROQ_API_KEY) {
    list.push({
      name: 'groq-8b',
      type: 'openai',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: process.env.GROQ_API_KEY,
      model: 'llama-3.1-8b-instant',
    });
    list.push({
      name: 'groq-70b',
      type: 'openai',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: process.env.GROQ_API_KEY,
      model: 'llama-3.3-70b-versatile',
    });
  }

  if (process.env.MISTRAL_API_KEY) {
    list.push({
      name: 'mistral-small',
      type: 'openai',
      url: 'https://api.mistral.ai/v1/chat/completions',
      apiKey: process.env.MISTRAL_API_KEY,
      model: 'mistral-small-latest',
    });
  }

  if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
    list.push({
      name: 'cloudflare-llama-8b',
      type: 'openai',
      url: `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions`,
      apiKey: process.env.CLOUDFLARE_API_TOKEN,
      model: '@cf/meta/llama-3.1-8b-instruct',
    });
  }

  if (process.env.OPENROUTER_API_KEY) {
    list.push({
      name: 'openrouter-llama',
      type: 'openai',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey: process.env.OPENROUTER_API_KEY,
      model: 'meta-llama/llama-3.3-70b-instruct:free',
    });
    list.push({
      name: 'openrouter-gemma',
      type: 'openai',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey: process.env.OPENROUTER_API_KEY,
      model: 'google/gemma-3-27b-it:free',
    });
  }

  if (process.env.GEMINI_API_KEY) {
    list.push({
      name: 'gemini-2.5-flash',
      type: 'gemini',
      apiKey: process.env.GEMINI_API_KEY,
      model: 'gemini-2.5-flash',
    });
    list.push({
      name: 'gemini-2.0-flash',
      type: 'gemini',
      apiKey: process.env.GEMINI_API_KEY,
      model: 'gemini-2.0-flash',
    });
  }

  return list;
}

async function callOpenAIProvider(provider, prompt, maxTokens = 2048) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(provider.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify({
        model: provider.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: maxTokens,
        temperature: 0.3,
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiProvider(provider, prompt, maxTokens = 2048) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${provider.model}:generateContent?key=${provider.apiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: maxTokens, temperature: 0.3 },
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return data?.candidates?.[0]?.content?.parts?.map((p) => p?.text || '').join('').trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateWithMultiAI(prompt, maxTokens = 2048) {
  const providers = buildProviders();
  if (providers.length === 0) return null;

  const start = rrIndex % providers.length;
  rrIndex = (rrIndex + 1) % providers.length;

  for (let i = 0; i < providers.length; i++) {
    const provider = providers[(start + i) % providers.length];
    const answer =
      provider.type === 'openai'
        ? await callOpenAIProvider(provider, prompt, maxTokens)
        : await callGeminiProvider(provider, prompt, maxTokens);

    if (answer) {
      return { answer, provider: provider.name };
    }
  }
  return null;
}
