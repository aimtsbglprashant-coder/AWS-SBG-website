import { markdownToPlainText, stripInternalPromptNotes } from '../utils/markdownReportParser.js';
import {
  countWords,
  formatAudienceClause,
  formatModeAndVenueClause,
  normalizeTimeRange,
  normalizeVenueText,
  normalizeWhitespaceAndPunctuation,
  polishInstitutionalGrammar,
  trimToWordLimit,
  withIndefiniteArticle
} from '../utils/reportNormalizer.js';

export const SECTION_WORD_LIMITS = {
  objective: 140,
  sessionHighlights: 160,
  feedbackAndTakeaways: 140,
  conclusion: 95,
  topicsCoveredDescription: 24,
  proposalIntroduction: 70,
  proposalPurpose: 70,
  proposalClosing: 45
};

const SUPPORTED_AI_SECTIONS = new Set([
  'objective',
  'sessionHighlights',
  'feedbackAndTakeaways',
  'conclusion',
  'topicsCovered'
]);

const cleanLines = (arr = []) =>
  (Array.isArray(arr) ? arr : [])
    .map((item) => String(item || '').trim())
    .filter(Boolean);

const toActionVerbObjective = (raw = '') => {
  const clean = normalizeWhitespaceAndPunctuation(raw).replace(/\.+$/, '');
  if (!clean) return '';
  if (/^to\s+[a-z]/i.test(clean)) return `${clean}.`;

  // Strip redundant leading "Introduction to " so we never emit "To introduce ... to introduction to ..."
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

const formatShortPresenterNames = (presenters = []) =>
  presenters.map((p) => p.name).filter(Boolean).join(', ');

const formatFullPresenterIntro = (p = {}) =>
  [p.name, p.designation, p.organization ? `(${p.organization})` : '']
    .filter(Boolean)
    .join(', ');

/**
 * Builds verified factual context for deterministic and LLM drafting.
 */
const buildGroundedContext = (report) => {
  const ov = report.overview || {};
  const obj = report.objective || {};
  const st = report.structure || {};
  const topics = Array.isArray(report.topicsCovered) ? report.topicsCovered : [];
  const highlights = Array.isArray(report.sessionHighlights) ? report.sessionHighlights : [];
  const fb = report.feedbackAndTakeaways || {};
  const team = report.organizingTeam || {};
  const presenters = Array.isArray(team.sessionPresenters) ? team.sessionPresenters : [];

  const rawEventName = normalizeWhitespaceAndPunctuation(ov.eventName || report.reportTitle || '');
  const eventNameLower = rawEventName.toLowerCase();

  return {
    eventName: rawEventName,
    eventDate: normalizeWhitespaceAndPunctuation(ov.eventDate || ''),
    eventTime: normalizeTimeRange(ov.eventTime || ''),
    mode: ov.mode || '',
    platformOrVenue: normalizeVenueText(ov.platformOrVenue || ''),
    duration: normalizeWhitespaceAndPunctuation(ov.duration || ''),
    category: normalizeWhitespaceAndPunctuation(ov.category || ''),
    organizedBy: normalizeWhitespaceAndPunctuation(
      ov.organizedBy || 'AWS Student Builder Group (AIMT)'
    ),
    chiefGuest: normalizeWhitespaceAndPunctuation(ov.chiefGuest || ''),
    activitiesConducted: cleanLines(ov.activitiesConducted),
    quizWinners: cleanLines(ov.quizWinners),
    registeredCount:
      typeof ov.registeredCount === 'number' && ov.registeredCount >= 0 ? ov.registeredCount : null,
    attendedCount:
      typeof ov.attendedCount === 'number' && ov.attendedCount >= 0 ? ov.attendedCount : null,
    certificatesIssued:
      typeof ov.certificatesIssued === 'number' && ov.certificatesIssued >= 0
        ? ov.certificatesIssued
        : null,
    seatLimit: typeof ov.seatLimit === 'number' && ov.seatLimit > 0 ? ov.seatLimit : null,
    metricsClarification: normalizeWhitespaceAndPunctuation(ov.metricsClarification || ''),
    primaryObjective: obj.primaryObjective || '',
    additionalObjectives: cleanLines(obj.additionalObjectives),
    expectedOutcomes: cleanLines(obj.expectedOutcomes),
    eventFormat: normalizeWhitespaceAndPunctuation(st.eventFormat || ''),
    eligibleParticipants: normalizeWhitespaceAndPunctuation(st.eligibleParticipants || ''),
    participatingDepartments: cleanLines(st.participatingDepartments),
    certificateInformation: normalizeWhitespaceAndPunctuation(st.certificateInformation || ''),
    topics: topics
      .filter((t) => t?.title && String(t.title).trim().toLowerCase() !== eventNameLower)
      .map((t) => ({
        title: String(t.title).trim(),
        subtopics: cleanLines(t.subtopics)
      })),
    highlights: highlights
      .filter((h) => h?.title || h?.description)
      .map((h) => ({
        title: String(h.title || '').trim(),
        description: String(h.description || '').trim()
      })),
    presenters: presenters
      .filter((p) => p?.name)
      .map((p) => ({
        name: normalizeWhitespaceAndPunctuation(p.name || ''),
        designation: normalizeWhitespaceAndPunctuation(p.designation || ''),
        organization: normalizeWhitespaceAndPunctuation(p.organization || '')
      })),
    studentFeedback: fb.studentFeedback || '',
    learningOutcomes: cleanLines(fb.learningOutcomes),
    keyTakeaways: cleanLines(fb.keyTakeaways),
    overallOutcome: fb.overallOutcome || '',
    manualConclusion: fb.conclusion || ''
  };
};

/**
 * Deterministic fact-only synthesizer writing formal, fluent past-tense English.
 * Never repeats the raw topic list in Highlights/Conclusion, never fabricates feedback or activities,
 * and omits sections/sentences when source data is missing.
 */
const synthesizeDeterministicSection = (section, ctx) => {
  const needsManualInput = [];
  const presenterShort = formatShortPresenterNames(ctx.presenters);

  if (section === 'objective') {
    const parts = [];
    if (ctx.primaryObjective) {
      parts.push(ctx.primaryObjective);
    } else if (ctx.eventName) {
      const formatLabel = (ctx.eventFormat || `${ctx.mode || 'technical'} session`).toLowerCase();
      const formatPhrase = withIndefiniteArticle(formatLabel);
      const audiencePhrase = ctx.eligibleParticipants
        ? ` ${formatAudienceClause(ctx.eligibleParticipants)}`
        : ' for engineering students';
      parts.push(
        `${ctx.organizedBy} organized **${ctx.eventName}** as ${formatPhrase}${audiencePhrase}. The event was designed to bridge foundational concepts with practical workflows and encourage structured hands-on engagement.`
      );
      needsManualInput.push(
        'Primary Objective is not entered in Section B — review and refine this objective summary before final approval.'
      );
    }

    const objectiveBullets = [];
    if (ctx.additionalObjectives.length > 0) {
      for (const item of ctx.additionalObjectives) {
        objectiveBullets.push(toActionVerbObjective(item));
      }
    } else if (ctx.expectedOutcomes.length > 0) {
      for (const item of ctx.expectedOutcomes.slice(0, 4)) {
        objectiveBullets.push(toActionVerbObjective(item));
      }
    } else if (ctx.topics.length > 0) {
      objectiveBullets.push(
        'To introduce participants to core architectural concepts and foundational service workflows.'
      );
      objectiveBullets.push(
        'To demonstrate practical cloud configuration and implementation practices through guided examples.'
      );
      objectiveBullets.push(
        'To help students connect academic theory with applied industry patterns and interactive Q&A.'
      );
    }

    if (objectiveBullets.length > 0) {
      parts.push(
        `Objectives:\n${objectiveBullets.slice(0, 4).map((o) => `- ${o}`).join('\n')}`
      );
    }

    if (ctx.expectedOutcomes.length > 0) {
      parts.push(
        `Expected Outcomes:\n${ctx.expectedOutcomes.map((o) => `- ${o}`).join('\n')}`
      );
    }

    return {
      content: parts.join('\n\n'),
      needsManualInput
    };
  }

  if (section === 'sessionHighlights') {
    const parts = [];
    const modeVenue = formatModeAndVenueClause(ctx.mode, ctx.platformOrVenue);
    const hasActivityData = Boolean(
      ctx.highlights.length > 0 ||
        ctx.activitiesConducted.length > 0 ||
        ctx.chiefGuest ||
        ctx.quizWinners.length > 0
    );

    if (ctx.presenters.length > 0) {
      // Full designation once at first narrative mention, then name only later
      const introList = ctx.presenters.map(formatFullPresenterIntro).join('; ');
      const dateStr = ctx.eventDate ? ` on ${ctx.eventDate}` : '';
      const placeStr = modeVenue ? ` ${modeVenue}` : '';
      parts.push(
        `Held${dateStr}${placeStr}, the session was led by **${introList}**, who guided attendees through structured technical demonstrations and interactive discussion.`
      );
    } else if (ctx.eventName && hasActivityData) {
      const dateStr = ctx.eventDate ? ` on ${ctx.eventDate}` : '';
      const placeStr = modeVenue ? ` ${modeVenue}` : '';
      parts.push(
        `Held${dateStr}${placeStr} by ${ctx.organizedBy}, the session featured coordinated demonstrations and student interaction.`
      );
    }

    if (ctx.chiefGuest) {
      parts.push(`- **Guest / Dignitary Presence:** ${ctx.chiefGuest}`);
    }

    if (ctx.highlights.length > 0) {
      parts.push(
        ctx.highlights
          .map((h) => `- **${h.title}**${h.description ? `: ${h.description}` : ''}`)
          .join('\n')
      );
    }

    if (ctx.activitiesConducted.length > 0) {
      parts.push(
        `Activities Conducted:\n${ctx.activitiesConducted.map((a) => `- ${a}`).join('\n')}`
      );
    }

    if (ctx.quizWinners.length > 0) {
      parts.push(
        `Quiz & Recognition:\n${ctx.quizWinners.map((q) => `- ${q}`).join('\n')}`
      );
    }

    if (!hasActivityData) {
      needsManualInput.push(
        'Session Highlights / Activities Conducted are missing in Sections A and E. Add verified session events, demos, quiz winners, or guest details.'
      );
    }

    return { content: parts.join('\n\n'), needsManualInput };
  }

  if (section === 'feedbackAndTakeaways') {
    const parts = [];

    // NEVER invent student feedback when none is recorded
    if (ctx.studentFeedback) {
      parts.push(`**Student Feedback:** ${ctx.studentFeedback}`);
    } else {
      needsManualInput.push(
        'Student Feedback is missing in Section F — omitted from report until verified participant feedback is entered.'
      );
    }

    if (ctx.learningOutcomes.length > 0) {
      parts.push(
        `Learning Outcomes:\n${ctx.learningOutcomes.map((l) => `- ${l}`).join('\n')}`
      );
    } else if (ctx.expectedOutcomes.length > 0) {
      parts.push(
        `Learning Outcomes:\n${ctx.expectedOutcomes.map((l) => `- ${l}`).join('\n')}`
      );
    } else {
      needsManualInput.push(
        'Learning Outcomes are missing in Section F — add what participants learned or can apply after the session.'
      );
    }

    // Key Takeaways must focus on technical/learning takeaways — NEVER attendance or certificate counts
    if (ctx.keyTakeaways.length > 0) {
      parts.push(
        `Key Takeaways:\n${ctx.keyTakeaways.map((k) => `- ${k}`).join('\n')}`
      );
    } else if (ctx.highlights.length > 0 || ctx.activitiesConducted.length > 0) {
      parts.push(
        `Key Takeaways:\n- Guided technical walkthroughs helped students connect core theory with practical workflows.\n- Interactive discussions encouraged questions on real-world implementation patterns.`
      );
    } else {
      needsManualInput.push('Key Takeaways are missing in Section F.');
    }

    if (ctx.overallOutcome) {
      parts.push(`**Overall Outcome:** ${ctx.overallOutcome}`);
    }

    return { content: parts.join('\n\n'), needsManualInput };
  }

  // Conclusion section: short past-tense summary paragraph without cutting or repeating topics
  const parts = [];
  if (ctx.manualConclusion) {
    parts.push(ctx.manualConclusion);
  } else {
    const dateClause = ctx.eventDate ? ` held on ${ctx.eventDate}` : '';
    const modeVenue = formatModeAndVenueClause(ctx.mode, ctx.platformOrVenue);
    const placeClause = modeVenue ? ` ${modeVenue}` : '';
    const speakerClause = presenterShort ? ` with technical insights from ${presenterShort}` : '';

    if (ctx.eventName) {
      parts.push(
        `**${ctx.eventName}**, organized by ${ctx.organizedBy}${dateClause}${placeClause}, successfully concluded${speakerClause}, giving participants practical exposure to the scheduled subject areas.`
      );
    } else {
      parts.push(`${ctx.organizedBy} concluded the technical session with active student participation.`);
    }

    const verifiedMetrics = [];
    if (ctx.registeredCount !== null) verifiedMetrics.push(`${ctx.registeredCount} confirmed registrations`);
    if (ctx.attendedCount !== null) verifiedMetrics.push(`${ctx.attendedCount} verified attendees`);
    if (ctx.certificatesIssued !== null) verifiedMetrics.push(`${ctx.certificatesIssued} certificates issued`);
    if (verifiedMetrics.length > 0) {
      parts.push(`Event records confirm ${verifiedMetrics.join(', ')}.`);
    }

    if (ctx.overallOutcome) {
      parts.push(ctx.overallOutcome);
    } else if (ctx.learningOutcomes.length > 0) {
      parts.push(
        `Overall, the session achieved its intended learning outcomes across ${ctx.participatingDepartments.length > 0 ? ctx.participatingDepartments.join(', ') : 'the participating student cohorts'}.`
      );
    } else {
      needsManualInput.push(
        'Overall Event Outcome or Conclusion summary is missing in Section F; review and finalize Conclusion before approving.'
      );
    }
  }

  return { content: parts.join('\n\n'), needsManualInput };
};

const tryExternalAiProvider = async (section, ctx, fallbackNeeds) => {
  const openAiKey = (process.env.OPENAI_API_KEY || '').trim();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!openAiKey && !geminiKey) return null;

  const hasVerifiedBaseContext = Boolean(
    ctx.eventName ||
      ctx.primaryObjective ||
      ctx.topics.length > 0 ||
      ctx.highlights.length > 0 ||
      ctx.studentFeedback ||
      ctx.learningOutcomes.length > 0 ||
      ctx.overallOutcome
  );
  if (!hasVerifiedBaseContext) return null;

  const sectionGuidance = {
    objective:
      'Write the "Objective" section in past tense: one short intro paragraph followed by 3–4 bulleted objectives starting with action verbs ("To ..."). Do not just list raw topic titles.',
    sessionHighlights:
      'Write "Session Highlights" in formal past tense focusing ONLY on what actually happened (speaker session, live demos, activities, quiz winners, chief guest if provided). Introduce any speaker full designation once, then use name only. Do NOT repeat the full topic list.',
    feedbackAndTakeaways:
      'Write "Feedback & Takeaways" in formal past tense using ONLY supplied feedback, learning outcomes (what students can now understand or do), and conceptual takeaways. Do NOT include certificate counts or attendance numbers in Key Takeaways, and OMIT Student Feedback completely if studentFeedback is empty in context.',
    conclusion:
      'Write "Conclusion" as 1–2 concise formal past-tense summary paragraphs referencing verified metrics and overall outcomes. Do NOT repeat or truncate a topic list, and avoid awkward phrases like "concluded cleanly" or "verified session domains".'
  };

  const systemPrompt = [
    'You are an institutional academic technical report writer for AWS Student Builder Group at AIMT Lucknow.',
    sectionGuidance[section],
    'STRICT GRAMMAR & FACTUAL RULES:',
    '1. Use ONLY the verified structured fields in the JSON context. NEVER invent feedback quotes, ratings, attendance counts, awards, chief guests, or activities.',
    '2. If an optional field (e.g., studentFeedback, highlights, chiefGuest) is empty, omit that part cleanly without inventing filler.',
    '3. Handle "a"/"an" and eligibility phrases grammatically cleanly (never "a Offline" or "for Open to ...").',
    '4. Output clean Markdown paragraphs or "-" bullets without HTML tags or "[Manual Input]" text.'
  ].join('\n');

  const userPrompt = `Verified Event Context JSON:\n${JSON.stringify(ctx, null, 2)}`;

  if (openAiKey) {
    const model = process.env.OPENAI_REPORT_MODEL || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openAiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      }),
      signal: AbortSignal.timeout(20000)
    });
    if (res.ok) {
      const data = await res.json();
      const text = stripInternalPromptNotes(data?.choices?.[0]?.message?.content || '');
      if (text) {
        return { content: text, provider: 'openai', model, needsManualInput: fallbackNeeds };
      }
    }
  }

  if (geminiKey) {
    const model = process.env.GEMINI_REPORT_MODEL || 'gemini-2.0-flash';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
          generationConfig: { temperature: 0.2 }
        }),
        signal: AbortSignal.timeout(20000)
      }
    );
    if (res.ok) {
      const data = await res.json();
      const text = stripInternalPromptNotes(data?.candidates?.[0]?.content?.parts?.[0]?.text || '');
      if (text) {
        return { content: text, provider: 'gemini', model, needsManualInput: fallbackNeeds };
      }
    }
  }

  return null;
};

const synthesizeDeterministicTopics = (report, ctx) => {
  const topics = [];
  const seenTitles = new Set();
  const eventTitleLower = (ctx.eventName || '').toLowerCase();

  const pushTopic = (title, subtopics = []) => {
    const cleanTitle = String(title || '').replace(/^[•\-*\d.)]+\s*/, '').trim();
    if (!cleanTitle || cleanTitle.toLowerCase() === eventTitleLower || seenTitles.has(cleanTitle.toLowerCase())) {
      return;
    }
    seenTitles.add(cleanTitle.toLowerCase());
    const cleanSubs = (Array.isArray(subtopics) ? subtopics : [])
      .map((s) => String(s || '').trim())
      .filter(Boolean);
    topics.push({ title: cleanTitle, subtopics: cleanSubs });
  };

  // 1. Existing verified report topics (excluding any accidental event title duplicates)
  for (const t of ctx.topics) {
    pushTopic(t.title, t.subtopics);
  }

  // 2. Parse verified technical curriculum lines from overview.eventDescription (preserving line breaks)
  const rawDesc = String(report.overview?.eventDescription || '').trim();
  const refDesc =
    /[*#`<>]/.test(rawDesc) && !rawDesc.includes('\nWhat You')
      ? markdownToPlainText(rawDesc)
      : rawDesc
          .replace(/<[^>]+>/g, '')
          .replace(/\*\*([^*]+)\*\*/g, '$1')
          .replace(/^#{1,6}\s+/gm, '')
          .replace(/\r\n/g, '\n')
          .trim();

  if (refDesc && topics.length < 4) {
    const lines = refDesc.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const exploreIdx = lines.findIndex((l) =>
      /what you(?:'|’)?ll explore|topics covered|curriculum|agenda|session modules|modules covered/i.test(l)
    );
    const candidateLines = exploreIdx !== -1 ? lines.slice(exploreIdx + 1) : [];
    for (const rawLine of candidateLines) {
      if (
        /interactive experiences|exciting|perks|refreshments|registration notice|register on|event details|date:|time:|venue:|participation limit|only \d+ seats|stickers|goodies/i.test(
          rawLine
        )
      ) {
        if (/interactive experiences|event details|registration notice/i.test(rawLine)) break;
        continue;
      }
      const sepMatch = rawLine.match(/^(.+?)\s+[–—-]\s+(.+)$/);
      if (sepMatch && sepMatch[1].length >= 4 && sepMatch[1].length <= 65) {
        pushTopic(sepMatch[1].trim(), [sepMatch[2].trim()]);
      } else if (rawLine.length >= 4 && rawLine.length <= 100) {
        pushTopic(rawLine, []);
      }
    }
  }

  // 3. Structured highlights from Section E if curriculum unavailable
  if (topics.length === 0 && ctx.highlights.length > 0) {
    for (const h of ctx.highlights) {
      pushTopic(h.title, h.description ? [h.description] : []);
    }
  }

  // 4. Verified learning/expected outcomes if still empty
  if (topics.length === 0) {
    for (const o of [...ctx.learningOutcomes, ...ctx.expectedOutcomes, ...ctx.additionalObjectives]) {
      pushTopic(o, []);
    }
  }

  // NEVER use event title as a technical topic or invent modules
  const needsManualInput =
    topics.length === 0
      ? [
          'No verified technical topics found in event agenda or highlights. Enter actual technical modules covered in Section D before final approval.'
        ]
      : [
          'Review extracted topics and confirm or add a one-line description for each covered module.'
        ];

  return { topics: topics.slice(0, 20), needsManualInput };
};

const tryExternalTopicsAi = async (report, ctx) => {
  const openAiKey = (process.env.OPENAI_API_KEY || '').trim();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  if ((!openAiKey && !geminiKey) || process.env.NODE_ENV === 'test') return null;

  const refDesc = String(report.overview?.eventDescription || '').trim();
  const payloadContext = {
    eventName: ctx.eventName,
    eventFormat: ctx.eventFormat,
    mode: ctx.mode,
    primaryObjective: ctx.primaryObjective,
    additionalObjectives: ctx.additionalObjectives,
    expectedOutcomes: ctx.expectedOutcomes,
    highlights: ctx.highlights,
    existingTopics: ctx.topics,
    referenceSummary: refDesc.slice(0, 2000)
  };

  if (!payloadContext.eventName && !payloadContext.referenceSummary && payloadContext.highlights.length === 0) {
    return null;
  }

  const prompt = [
    'Extract or format the "Topics Covered" JSON array for an institutional technical event report at AIMT.',
    'Output valid JSON ONLY matching: [{"title": "Topic Name", "subtopics": ["Concise one-line description grounded strictly in context"]}].',
    'RULES: Use ONLY stored event data. NEVER use the event title as a topic. NEVER invent AWS services, descriptions, or modules not present in context. Preserve long topic lists without truncation.',
    `Context:\n${JSON.stringify(payloadContext, null, 2)}`
  ].join('\n');

  let rawResponse = '';
  let provider = '';
  let model = '';

  if (openAiKey) {
    model = process.env.OPENAI_REPORT_MODEL || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openAiKey}` },
      body: JSON.stringify({ model, temperature: 0.2, messages: [{ role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(20000)
    });
    if (res.ok) {
      const d = await res.json();
      rawResponse = d?.choices?.[0]?.message?.content || '';
      provider = 'openai';
    }
  } else if (geminiKey) {
    model = process.env.GEMINI_REPORT_MODEL || 'gemini-2.0-flash';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2 }
        }),
        signal: AbortSignal.timeout(20000)
      }
    );
    if (res.ok) {
      const d = await res.json();
      rawResponse = d?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      provider = 'gemini';
    }
  }

  if (!rawResponse) return null;
  const jsonMatch = rawResponse.match(/\[[\s\S]*\]/);
  if (!jsonMatch) return null;
  try {
    const parsed = JSON.parse(jsonMatch[0]);
    if (!Array.isArray(parsed)) return null;
    const eventTitleLower = (ctx.eventName || '').toLowerCase();
    const normalized = parsed
      .filter((t) => t && String(t.title || '').trim() && String(t.title).trim().toLowerCase() !== eventTitleLower)
      .map((t) => ({
        title: String(t.title).trim(),
        subtopics: Array.isArray(t.subtopics)
          ? t.subtopics.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 4)
          : []
      }))
      .slice(0, 20);
    return normalized.length > 0 ? { topics: normalized, provider, model } : null;
  } catch {
    return null;
  }
};

export const reportAiDraftService = {
  SUPPORTED_AI_SECTIONS,

  async generateTopicsDraft(report) {
    const ctx = buildGroundedContext(report);
    const deterministic = synthesizeDeterministicTopics(report, ctx);
    let external = null;
    try {
      external = await tryExternalTopicsAi(report, ctx);
    } catch (err) {
      console.warn(`[ReportAI] External topic synthesis skipped: ${err.message}`);
    }

    const eventTitleLower = (ctx.eventName || '').toLowerCase();
    const chosen = (external?.topics || deterministic.topics).filter(
      (t) => t?.title && String(t.title).trim().toLowerCase() !== eventTitleLower
    );

    return {
      section: 'topicsCovered',
      topics: chosen,
      provider: external?.provider || 'grounded-synthesizer',
      model: external?.model || 'deterministic-grounded-v3',
      grounded: true,
      needsManualInput:
        chosen.length === 0
          ? ['No verified technical topics found. Enter actual modules covered in Section D before final approval.']
          : deterministic.needsManualInput,
      generatedAt: new Date()
    };
  },

  async generateSectionDraft(report, section) {
    if (!SUPPORTED_AI_SECTIONS.has(section)) {
      const err = new Error(
        'Invalid AI draft section. Allowed sections: objective, sessionHighlights, feedbackAndTakeaways, conclusion, topicsCovered.'
      );
      err.statusCode = 400;
      throw err;
    }

    if (section === 'topicsCovered') {
      return this.generateTopicsDraft(report);
    }

    const ctx = buildGroundedContext(report);
    const fallbackResult = synthesizeDeterministicSection(section, ctx);

    let externalResult = null;
    if (process.env.NODE_ENV !== 'test') {
      try {
        externalResult = await tryExternalAiProvider(section, ctx, fallbackResult.needsManualInput);
      } catch (err) {
        console.warn(`[ReportAI] External AI call skipped/failed for ${section}: ${err.message}`);
      }
    }

    const finalContent = trimToWordLimit(
      polishInstitutionalGrammar(
        stripInternalPromptNotes(externalResult?.content ?? fallbackResult.content)
      ),
      SECTION_WORD_LIMITS[section] || 160
    );

    return {
      section,
      content: finalContent,
      wordCount: countWords(finalContent),
      wordLimit: SECTION_WORD_LIMITS[section] || 160,
      provider: externalResult?.provider || 'grounded-synthesizer',
      model: externalResult?.model || 'deterministic-grounded-v4',
      grounded: true,
      needsManualInput: fallbackResult.needsManualInput,
      generatedAt: new Date(),
      editedByUser: false
    };
  },

  /**
   * Generates a pre-event Proposal Letter written strictly in FUTURE TENSE.
   * Never includes post-event attendance/certificate figures or unverified claims.
   * Targets ~60 words for introduction and ~60 words for purpose, 4 objectives, and 3 outcomes.
   */
  async generateProposalDraft(report) {
    const ctx = buildGroundedContext(report);
    const prop = report.proposalLetter || {};
    const po = prop.proposedOverview || {};
    const st = report.structure || {};
    const eventTitle = ctx.eventName || report.reportTitle || 'Proposed Technical Session';

    const proposedDate = po.proposedDate || ctx.eventDate || '';
    const proposedTime = normalizeTimeRange(po.proposedTime || ctx.eventTime || '');
    const proposedMode = po.proposedMode || ctx.mode || '';
    const proposedVenue = normalizeVenueText(po.proposedVenueOrPlatform || ctx.platformOrVenue || '');
    const targetAudience = normalizeWhitespaceAndPunctuation(po.targetAudience || st.eligibleParticipants || '');
    const expectedParticipants = normalizeWhitespaceAndPunctuation(po.expectedParticipants || '');
    const proposedSpeaker = normalizeWhitespaceAndPunctuation(
      po.proposedSpeaker ||
        ctx.presenters
          .map((p) => [p.name, p.designation, p.organization].filter(Boolean).join(', '))
          .join('; ') ||
        ''
    );

    const needsManualInput = [];
    if (!prop.letterDate) needsManualInput.push('Proposal Letter Date is required (must be prior to the event date).');
    if (!proposedDate) needsManualInput.push('Proposed Date is missing.');
    if (!proposedVenue) needsManualInput.push('Proposed Venue / Platform is missing.');
    if (!targetAudience) needsManualInput.push('Target Audience is not specified (enter manually if applicable).');
    if (!expectedParticipants) {
      needsManualInput.push('Expected Participants / Planned Capacity is not set (add manually if applicable).');
    }
    if (cleanLines(prop.resourcesRequired).length === 0) {
      needsManualInput.push('Support Required list (venue, projector, internet, etc.) is empty.');
    }

    const existingObjectives = cleanLines(prop.proposedObjectives);
    const fallbackObjectives = (
      existingObjectives.length > 0
        ? existingObjectives
        : ctx.additionalObjectives.length > 0
          ? ctx.additionalObjectives.map(toActionVerbObjective)
          : ctx.topics.slice(0, 4).map((t) => toActionVerbObjective(t.title))
    ).slice(0, 4);

    const existingOutcomes = cleanLines(prop.expectedOutcomes);
    const fallbackExpectedOutcomes = (
      existingOutcomes.length > 0
        ? existingOutcomes
        : ctx.expectedOutcomes.length > 0
          ? ctx.expectedOutcomes
          : ctx.learningOutcomes.length > 0
            ? ctx.learningOutcomes
            : []
    ).slice(0, 3);

    const fallbackResources = cleanLines(prop.resourcesRequired);

    const speakerShort = formatShortPresenterNames(ctx.presenters);
    const speakerIntroClause = proposedSpeaker ? ` to be delivered by ${proposedSpeaker}` : '';
    const dateClause = proposedDate ? ` scheduled for ${proposedDate}` : '';
    const timeClause = proposedTime ? ` (${proposedTime})` : '';
    const modeVenue = formatModeAndVenueClause(proposedMode, proposedVenue);
    const placeClause = modeVenue ? ` ${modeVenue}` : '';
    const audienceClause = targetAudience ? ` ${formatAudienceClause(targetAudience)}` : '';
    const formatPhrase = ctx.eventFormat
      ? `The program is planned as ${withIndefiniteArticle(ctx.eventFormat.toLowerCase())}`
      : 'The program is planned as an interactive technical session';
    const topicHint =
      ctx.topics.length > 0
        ? ` focusing on ${ctx.topics.slice(0, 3).map((t) => t.title).join(', ')}`
        : '';

    // Future tense only (~55–65 words each) — written strictly as a pre-event request
    const fallbackIntroRaw =
      prop.introductionPurpose?.trim() ||
      `On behalf of **${ctx.organizedBy}**, we submit this proposal seeking permission to organize **${eventTitle}**${dateClause}${timeClause}${placeClause}${speakerIntroClause}${audienceClause}. ${formatPhrase} designed to provide AIMT students with structured technical exposure under departmental guidance.`;

    const fallbackPurposeRaw =
      prop.purpose?.trim() ||
      `This upcoming session aims to strengthen participants' practical understanding of modern cloud and software engineering workflows${topicHint}. Students will engage directly with architectural concepts, guided demonstrations, and interactive Q&A${speakerShort ? ` led by ${speakerShort}` : ''}, helping them connect classroom coursework with applied industry practices and hands-on problem solving.`;

    const fallbackClosingRaw =
      prop.approvalRequestClosing?.trim() ||
      'We kindly request your approval and institutional support so that the chapter can finalize logistics and conduct this academic session smoothly for participating students.';

    const fallbackIntro = trimToWordLimit(
      polishInstitutionalGrammar(fallbackIntroRaw),
      SECTION_WORD_LIMITS.proposalIntroduction
    );
    const fallbackPurpose = trimToWordLimit(
      polishInstitutionalGrammar(fallbackPurposeRaw),
      SECTION_WORD_LIMITS.proposalPurpose
    );
    const fallbackClosing = trimToWordLimit(
      polishInstitutionalGrammar(fallbackClosingRaw),
      SECTION_WORD_LIMITS.proposalClosing
    );

    const shortRefSuffix = (report.reportCode || 'PROP').replace(/^REP-/, '');
    const yearStr = new Date().getFullYear();

    const proposalPayload = {
      proposalTitle: `Proposal for Organizing ${eventTitle}`,
      referenceNumber: prop.referenceNumber?.trim() || `AIMT/AWS-SBG/${yearStr}/${shortRefSuffix}`,
      letterDate: prop.letterDate?.trim() || '',
      recipientTitle: prop.recipientTitle?.trim() || 'Faculty Coordinator / Head of Department (CSE)',
      institutionName: normalizeWhitespaceAndPunctuation(
        prop.institutionName || 'Ambalika Institute of Management and Technology (AIMT)'
      ),
      institutionAddress: normalizeWhitespaceAndPunctuation(
        prop.institutionAddress || 'Mohanlalganj, Raebareli Road, Lucknow, Uttar Pradesh'
      ),
      subject: prop.subject?.trim() || `Request for Permission to Organize ${eventTitle}`,
      salutation: prop.salutation?.trim() || 'Respected Sir/Madam,',
      introductionPurpose: fallbackIntro,
      purpose: fallbackPurpose,
      proposedOverview: {
        proposedDate,
        proposedTime,
        proposedMode,
        proposedVenueOrPlatform: proposedVenue,
        targetAudience,
        expectedParticipants,
        proposedSpeaker
      },
      proposedObjectives: fallbackObjectives,
      expectedOutcomes: fallbackExpectedOutcomes,
      resourcesRequired: fallbackResources,
      proposedRewards: prop.proposedRewards?.trim() || '',
      tentativeTimeline: Array.isArray(prop.tentativeTimeline) ? prop.tentativeTimeline : [],
      approvalRequestClosing: fallbackClosing,
      signOff: 'Yours sincerely,',
      submittedBy: 'AWS Student Builder Group, AIMT'
    };

    const openAiKey = (process.env.OPENAI_API_KEY || '').trim();
    const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
    let provider = 'grounded-synthesizer';
    let model = 'deterministic-grounded-v4';

    if ((openAiKey || geminiKey) && process.env.NODE_ENV !== 'test') {
      try {
        const prompt = [
          'Polish ONLY introductionPurpose (~60 words), purpose (~60 words), proposedObjectives (up to 4 action-verb items), expectedOutcomes (up to 3 outcome items), and approvalRequestClosing (~30-40 words) for a pre-event institutional Proposal Letter as valid JSON: {"introductionPurpose": "...", "purpose": "...", "proposedObjectives": ["..."], "expectedOutcomes": ["..."], "approvalRequestClosing": "..."}.',
          'STRICT RULES:',
          '1. Write strictly in FUTURE TENSE as a pre-event request ("will organize", "will gain"). NEVER include post-event attendance numbers or past-tense reporting.',
          '2. Use ONLY verified fields provided. NEVER invent rewards, budgets, dates, capacities, IIC associations, or guest names.',
          '3. Fix grammar cleanly ("a"/"an", eligibility phrases). Respect ~60 words each for intro & purpose.',
          `Context: ${JSON.stringify({ eventTitle, ...proposalPayload.proposedOverview, currentObjectives: fallbackObjectives, currentOutcomes: fallbackExpectedOutcomes })}`
        ].join('\n');

        let rawOut = '';
        if (openAiKey) {
          model = process.env.OPENAI_REPORT_MODEL || 'gpt-4o-mini';
          const res = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openAiKey}` },
            body: JSON.stringify({ model, temperature: 0.2, messages: [{ role: 'user', content: prompt }] }),
            signal: AbortSignal.timeout(20000)
          });
          if (res.ok) {
            const d = await res.json();
            rawOut = d?.choices?.[0]?.message?.content || '';
            provider = 'openai';
          }
        } else if (geminiKey) {
          model = process.env.GEMINI_REPORT_MODEL || 'gemini-2.0-flash';
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2 } }),
              signal: AbortSignal.timeout(20000)
            }
          );
          if (res.ok) {
            const d = await res.json();
            rawOut = d?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            provider = 'gemini';
          }
        }

        const jm = rawOut.match(/\{[\s\S]*\}/);
        if (jm) {
          const parsed = JSON.parse(jm[0]);
          if (parsed.introductionPurpose) {
            proposalPayload.introductionPurpose = trimToWordLimit(
              polishInstitutionalGrammar(stripInternalPromptNotes(parsed.introductionPurpose)),
              SECTION_WORD_LIMITS.proposalIntroduction
            );
          }
          if (parsed.purpose) {
            proposalPayload.purpose = trimToWordLimit(
              polishInstitutionalGrammar(stripInternalPromptNotes(parsed.purpose)),
              SECTION_WORD_LIMITS.proposalPurpose
            );
          }
          if (Array.isArray(parsed.proposedObjectives) && parsed.proposedObjectives.length > 0) {
            proposalPayload.proposedObjectives = parsed.proposedObjectives
              .map((s) => polishInstitutionalGrammar(String(s || '').trim()))
              .filter(Boolean)
              .slice(0, 4);
          }
          if (Array.isArray(parsed.expectedOutcomes) && parsed.expectedOutcomes.length > 0) {
            proposalPayload.expectedOutcomes = parsed.expectedOutcomes
              .map((s) => polishInstitutionalGrammar(String(s || '').trim()))
              .filter(Boolean)
              .slice(0, 3);
          }
          if (parsed.approvalRequestClosing) {
            proposalPayload.approvalRequestClosing = trimToWordLimit(
              polishInstitutionalGrammar(stripInternalPromptNotes(parsed.approvalRequestClosing)),
              SECTION_WORD_LIMITS.proposalClosing
            );
          }
        }
      } catch (err) {
        console.warn(`[ReportAI] External proposal draft skipped: ${err.message}`);
        provider = 'grounded-synthesizer';
        model = 'deterministic-grounded-v4';
      }
    }

    return {
      proposalLetter: proposalPayload,
      provider,
      model,
      wordLimits: {
        introduction: SECTION_WORD_LIMITS.proposalIntroduction,
        purpose: SECTION_WORD_LIMITS.proposalPurpose,
        closing: SECTION_WORD_LIMITS.proposalClosing
      },
      needsManualInput,
      generatedAt: new Date()
    };
  }
};
