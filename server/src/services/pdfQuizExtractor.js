import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

const DEFAULT_TIMEOUT_MS = 20000;

function normalizeOptionArray(options) {
  const cleaned = Array.isArray(options)
    ? options.map((o) => String(o ?? '').trim()).filter(Boolean)
    : [];
  const out = cleaned.slice(0, 4);
  while (out.length < 4 && out.length >= 2) {
    out.push(`Option ${String.fromCharCode(65 + out.length)}`);
  }
  return out;
}

function auditQuestion(q, engine) {
  const reviewReasons = Array.isArray(q.reviewReasons) ? [...q.reviewReasons] : [];
  const options = normalizeOptionArray(q.options);
  const questionText = String(q.questionText || '').trim();

  const lowerOpts = options.map((o) => o.toLowerCase());
  const uniqueOpts = new Set(lowerOpts);
  if (uniqueOpts.size < options.length) {
    reviewReasons.push('Duplicate or near-duplicate options');
  }

  if (options.some((o) => /^option\s+[a-d]$/i.test(o))) {
    reviewReasons.push('Missing option text (placeholder inserted)');
  }

  if (!questionText || questionText.length < 8) {
    reviewReasons.push('Question text looks incomplete');
  }

  const rawCorrect = q.correctOption;
  const hasValidAnswer =
    typeof rawCorrect === 'number' &&
    Number.isInteger(rawCorrect) &&
    rawCorrect >= 0 &&
    rawCorrect < options.length;

  if (!hasValidAnswer) {
    reviewReasons.push('Answer key missing — verify before publishing');
  }

  const spellingFixes = Array.isArray(q.spellingFixes)
    ? q.spellingFixes
        .filter((f) => f && f.original && f.corrected && f.original !== f.corrected)
        .slice(0, 10)
    : [];

  if (spellingFixes.length > 0) {
    reviewReasons.push(`Auto-corrected ${spellingFixes.length} spelling/OCR typo(s)`);
  }

  const needsReview = Boolean(q.needsReview) || reviewReasons.length > 0 || !hasValidAnswer;
  const confidence =
    q.confidence === 'high' || q.confidence === 'medium' || q.confidence === 'low'
      ? q.confidence
      : needsReview
        ? 'low'
        : 'high';

  return {
    questionNumber: Number(q.questionNumber) || 0,
    questionText,
    options,
    correctOption: hasValidAnswer ? rawCorrect : 0,
    explanation: String(q.explanation || '').trim(),
    needsReview,
    confidence,
    reviewReasons: [...new Set(reviewReasons)],
    spellingFixes,
    parserEngine: engine,
  };
}

function stripJsonFence(text) {
  const trimmed = String(text || '').trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

async function extractWithGemini(fileBuffer, mimeType, rawTextHint = '') {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || '').trim();
  if (!apiKey || !model) {
    throw new Error('GEMINI_API_KEY or GEMINI_MODEL not configured.');
  }

  const timeoutMs = Number(process.env.QUIZ_AI_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const prompt = [
    'You are a strict MCQ parser for live AWS seminars.',
    'Extract all multiple-choice questions from the attached file.',
    'Rules:',
    '1. Preserve exact AWS/technical terms (EC2, IAM, S3, VPC, KMS, Lambda, DynamoDB, CloudFront).',
    '2. Fix obvious OCR/spelling typos ONLY in spellingFixes + clean text; do NOT invent facts.',
    '3. If the answer key is NOT clearly present in the document, set correctOption to null and needsReview to true. NEVER guess silently.',
    '4. Return ONLY valid JSON matching this schema:',
    '{"questions":[{"questionNumber":1,"questionText":"...","options":["...","...","...","..."],"correctOption":0,"explanation":"","confidence":"high","needsReview":false,"reviewReasons":[],"spellingFixes":[{"original":"","corrected":""}]}]}',
    rawTextHint ? `Reference extracted text hint (may be incomplete):\n${rawTextHint.slice(0, 6000)}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: mimeType || 'application/pdf',
                  data: fileBuffer.toString('base64'),
                },
              },
              { text: prompt },
            ],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Gemini API HTTP ${res.status}: ${errBody.slice(0, 200)}`);
    }

    const data = await res.json();
    const candidateText =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || '')
        .join('') || '';

    const parsed = JSON.parse(stripJsonFence(candidateText));
    if (!Array.isArray(parsed?.questions) || parsed.questions.length === 0) {
      throw new Error('Gemini returned empty questions list.');
    }

    return parsed.questions.map((q, idx) =>
      auditQuestion(
        { ...q, questionNumber: q.questionNumber || idx + 1 },
        'gemini-hybrid'
      )
    );
  } finally {
    clearTimeout(timer);
  }
}

function extractSeparateAnswerKey(text) {
  const answerKeyMap = new Map();
  const keySectionRegex = /(?:answer\s*keys?|answers?:|solutions?:|answer\s*sheet)[\s\S]*$/i;
  const match = text.match(keySectionRegex);
  if (!match) return answerKeyMap;

  const keyText = match[0];
  const lineRegex = /(?:Q\s*)?(\d+)[\.\s:\-\)]+\s*(?:\(?\s*([A-Da-d])\s*\)?)/g;
  let lineMatch;
  while ((lineMatch = lineRegex.exec(keyText)) !== null) {
    const qNum = parseInt(lineMatch[1], 10);
    const optIndex = lineMatch[2].toUpperCase().charCodeAt(0) - 65;
    if (optIndex >= 0 && optIndex <= 3) {
      answerKeyMap.set(qNum, optIndex);
    }
  }
  return answerKeyMap;
}

function parseQuestionBlocks(text, answerKeyMap) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const questionStartRegex = /^(?:(?:Q(?:uestion)?\s*(\d+)[\.:\-\)]?)|(?:(\d+)[\.\)]))\s*(.*)$/i;
  const optionRegex = /^(?:\(?\s*([A-Da-d])\s*[\)\.\-\]]|\b([A-Da-d])[\.\)])\s*(.*)$/;
  const inlineAnswerRegex = /(?:correct\s*answer|answer|ans)\s*[:=\-]?\s*(?:option\s*)?\(?\s*([A-Da-d])\s*\)?/i;
  const explanationRegex = /(?:explanation|explain)\s*[:=\-]?\s*(.*)$/i;

  const questionBlocks = [];
  let currentBlock = null;

  for (const line of lines) {
    if (/^(?:answer\s*keys?|solutions?|answers?:)\s*$/i.test(line)) {
      if (currentBlock) {
        questionBlocks.push(currentBlock);
        currentBlock = null;
      }
      break;
    }

    const qMatch = line.match(questionStartRegex);
    if (qMatch) {
      const qNum = parseInt(qMatch[1] || qMatch[2], 10);
      const rest = (qMatch[3] || '').trim();
      if (!Number.isNaN(qNum) && qNum > 0 && qNum <= 500) {
        if (currentBlock) questionBlocks.push(currentBlock);
        currentBlock = {
          number: qNum,
          questionLines: rest ? [rest] : [],
          rawLines: [line],
        };
        continue;
      }
    }

    if (currentBlock) currentBlock.rawLines.push(line);
  }
  if (currentBlock) questionBlocks.push(currentBlock);

  const parsedQuestions = [];
  for (const block of questionBlocks) {
    let questionText = block.questionLines.join(' ');
    const options = [];
    let detectedAnswer = null;
    let detectedExplanation = '';

    for (let i = 1; i < block.rawLines.length; i++) {
      const line = block.rawLines[i];
      const ansMatch = line.match(inlineAnswerRegex);
      if (ansMatch) {
        detectedAnswer = ansMatch[1].toUpperCase().charCodeAt(0) - 65;
        continue;
      }
      const expMatch = line.match(explanationRegex);
      if (expMatch) {
        detectedExplanation = expMatch[1].trim();
        continue;
      }
      const optMatch = line.match(optionRegex);
      if (optMatch) {
        const idx = (optMatch[1] || optMatch[2]).toUpperCase().charCodeAt(0) - 65;
        options.push({ index: idx, text: (optMatch[3] || '').trim() });
        continue;
      }
      if (detectedExplanation) {
        detectedExplanation += ' ' + line;
      } else if (options.length > 0) {
        options[options.length - 1].text += ' ' + line;
      } else {
        questionText = questionText ? `${questionText} ${line}` : line;
      }
    }

    const finalOptions = [];
    for (let o = 0; o < 4; o++) {
      const found = options.find((item) => item.index === o) || options[o];
      finalOptions.push(found && found.text ? found.text.trim() : `Option ${String.fromCharCode(65 + o)}`);
    }

    const keyAnswer =
      detectedAnswer !== null && detectedAnswer >= 0 && detectedAnswer < 4
        ? detectedAnswer
        : answerKeyMap.has(block.number)
          ? answerKeyMap.get(block.number)
          : null;

    if (questionText.trim()) {
      parsedQuestions.push(
        auditQuestion(
          {
            questionNumber: block.number,
            questionText: questionText.trim(),
            options: finalOptions,
            correctOption: keyAnswer,
            explanation: detectedExplanation.trim(),
            needsReview: keyAnswer === null,
            confidence: keyAnswer === null ? 'low' : 'medium',
          },
          'rule-fallback'
        )
      );
    }
  }

  return parsedQuestions;
}

async function parsePdfTextSafely(pdfBuffer) {
  let mod = pdfParse;
  if (mod && typeof mod === 'object' && typeof mod.default === 'function') {
    mod = mod.default;
  }

  if (typeof mod === 'function') {
    const res = await mod(pdfBuffer);
    return res?.text || '';
  }

  const ParserClass = pdfParse?.PDFParse || mod?.PDFParse;
  if (typeof ParserClass === 'function') {
    const parser = new ParserClass({ data: pdfBuffer });
    try {
      if (typeof parser.getText === 'function') {
        const res = await parser.getText();
        return typeof res === 'string' ? res : res?.text || '';
      }
      if (typeof parser.load === 'function' && typeof parser.getText === 'function') {
        await parser.load();
        const res = await parser.getText();
        return typeof res === 'string' ? res : res?.text || '';
      }
    } finally {
      if (typeof parser.destroy === 'function') {
        await parser.destroy().catch(() => {});
      }
    }
  }

  throw new Error('Incompatible pdf-parse export: neither function nor PDFParse class found.');
}

async function extractRuleFallback(fileBuffer, mimeType) {
  if (mimeType && mimeType.startsWith('image/')) {
    return { questions: [], rawText: '', engine: 'rule-fallback' };
  }
  try {
    const rawText = await parsePdfTextSafely(fileBuffer);
    if (!rawText.trim()) {
      return { questions: [], rawText: '', engine: 'rule-fallback' };
    }
    const answerKeyMap = extractSeparateAnswerKey(rawText);
    const questions = parseQuestionBlocks(rawText, answerKeyMap);
    return { questions, rawText, engine: 'rule-fallback' };
  } catch (err) {
    console.warn('[pdfQuizExtractor] Rule fallback skipped:', err?.message || err);
    return { questions: [], rawText: '', engine: 'rule-fallback' };
  }
}

/**
 * Hybrid MCQ extractor:
 * 1. Tries Gemini multimodal JSON extraction (with timeout) when mode !== 'rule'
 * 2. Automatically falls back to upgraded pdf-parse rule extractor on error/timeout
 * @param {Buffer} fileBuffer
 * @param {{ mimeType?: string, fileName?: string }} [meta]
 */
export async function extractQuestionsFromPdf(fileBuffer, meta = {}) {
  if (!fileBuffer || !Buffer.isBuffer(fileBuffer)) {
    throw new Error('A valid file buffer is required for extraction.');
  }

  const mimeType = meta?.mimeType || 'application/pdf';
  const mode = (process.env.QUIZ_PARSER_MODE || 'hybrid').toLowerCase();

  let fallbackResult = null;
  if (mimeType === 'application/pdf') {
    fallbackResult = await extractRuleFallback(fileBuffer, mimeType);
  }

  let questions = [];
  let usedEngine = 'rule-fallback';
  let fallbackReason = '';

  if (mode !== 'rule') {
    try {
      questions = await extractWithGemini(
        fileBuffer,
        mimeType,
        fallbackResult?.rawText || ''
      );
      usedEngine = 'gemini-hybrid';
    } catch (err) {
      fallbackReason = err?.message || 'Gemini extraction failed';
      console.warn('[pdfQuizExtractor] Falling back to rule parser:', fallbackReason);
      questions = fallbackResult?.questions || [];
      usedEngine = 'rule-fallback';
    }
  } else {
    questions = fallbackResult?.questions || [];
  }

  if (!questions.length) {
    throw new Error(
      fallbackReason
        ? `Could not extract MCQs (${fallbackReason}). Please check the file or enter questions manually.`
        : 'Could not detect MCQ questions in the uploaded file. Please verify the format or enter questions manually.'
    );
  }

  const needsReviewCount = questions.filter((q) => q.needsReview).length;

  return {
    questions,
    rawText: fallbackResult?.rawText || '',
    totalExtracted: questions.length,
    needsReviewCount,
    parserEngine: usedEngine,
    fallbackReason,
  };
}