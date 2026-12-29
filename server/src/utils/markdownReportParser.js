/**
 * Deterministic Markdown-to-Blocks Parser & Sanitizer for Institutional Event Reports.
 * - Strips internal AI/editor instruction brackets (e.g. "[Manual Input Required: ...]")
 * - Escapes unsafe HTML tags
 * - Converts headings (#, ##, ###), bold (**text**), italic (*text*), links ([label](url)),
 *   bullet lists (-, *, •), nested lists, and numbered lists into structured blocks for PDF & HTML.
 */

export const stripInternalPromptNotes = (input = '') =>
  String(input || '')
    .replace(/\[Manual Input (?:Required|Note):[^\]]*\]/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

export const hasInternalPlaceholderText = (input = '') =>
  /\[Manual Input (?:Required|Note):/i.test(String(input || ''));

const sanitizeUnsafeHtml = (text = '') =>
  String(text || '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<\/?[^>]+(>|$)/g, '');

const normalizeMarkdownLinks = (text = '') =>
  String(text || '').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1 ($2)');

/**
 * Parses inline markdown formatting (**bold**, *italic*, `code`) into typed text runs
 */
export const parseInlineRuns = (rawLine = '') => {
  const cleaned = normalizeMarkdownLinks(sanitizeUnsafeHtml(rawLine))
    .replace(/^\s*#{1,6}\s+/, '')
    .trim();
  if (!cleaned) return [];

  const runs = [];
  const tokenRegex = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|`[^`]+`)/g;
  let lastIdx = 0;
  let match;

  while ((match = tokenRegex.exec(cleaned)) !== null) {
    if (match.index > lastIdx) {
      const plain = cleaned.slice(lastIdx, match.index).replace(/\*\*|__/g, '');
      if (plain) runs.push({ text: plain, bold: false, italic: false });
    }

    const token = match[0];
    if (token.startsWith('**') || token.startsWith('__')) {
      runs.push({ text: token.slice(2, -2), bold: true, italic: false });
    } else if (token.startsWith('*') || token.startsWith('_')) {
      runs.push({ text: token.slice(1, -1), bold: false, italic: true });
    } else if (token.startsWith('`')) {
      runs.push({ text: token.slice(1, -1), bold: false, italic: false, code: true });
    }
    lastIdx = tokenRegex.lastIndex;
  }

  if (lastIdx < cleaned.length) {
    const tail = cleaned.slice(lastIdx).replace(/\*\*|__/g, '');
    if (tail) runs.push({ text: tail, bold: false, italic: false });
  }

  return runs.length > 0 ? runs : [{ text: cleaned.replace(/\*\*|__/g, ''), bold: false, italic: false }];
};

/**
 * Converts a markdown string into structured document blocks:
 * - { type: 'heading', level: 1|2|3, runs }
 * - { type: 'list_item', ordered: boolean, indexLabel?: string, indentLevel: 0|1|2, runs }
 * - { type: 'paragraph', runs }
 */
export const parseMarkdownToBlocks = (rawInput = '') => {
  const cleanText = sanitizeUnsafeHtml(stripInternalPromptNotes(rawInput));
  if (!cleanText) return [];

  const lines = cleanText.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let paragraphLines = [];

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    const joined = paragraphLines.join(' ').replace(/\s+/g, ' ').trim();
    if (joined) {
      blocks.push({ type: 'paragraph', runs: parseInlineRuns(joined) });
    }
    paragraphLines = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushParagraph();
      continue;
    }

    // Markdown Heading (#, ##, ###, ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        runs: parseInlineRuns(headingMatch[2])
      });
      continue;
    }

    // Standalone bold heading line like "**Event Details**"
    if (/^\*\*[^*]{2,80}\*\*[:：]?$/.test(trimmed)) {
      flushParagraph();
      blocks.push({
        type: 'heading',
        level: 3,
        runs: [{ text: trimmed.replace(/\*\*/g, ''), bold: true, italic: false }]
      });
      continue;
    }

    // Bullet list item (-, *, •) with indentation depth
    const leadingSpaces = rawLine.match(/^(\s*)/)?.[1]?.length || 0;
    const bulletMatch = trimmed.match(/^(?:[-*•])\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      const indentLevel = leadingSpaces >= 4 ? 2 : leadingSpaces >= 2 ? 1 : 0;
      blocks.push({
        type: 'list_item',
        ordered: false,
        indentLevel,
        runs: parseInlineRuns(bulletMatch[1])
      });
      continue;
    }

    // Numbered list item (1., 2., ...)
    const orderedMatch = trimmed.match(/^(\d+)[.)]\s+(.+)$/);
    if (orderedMatch) {
      flushParagraph();
      const indentLevel = leadingSpaces >= 4 ? 2 : leadingSpaces >= 2 ? 1 : 0;
      blocks.push({
        type: 'list_item',
        ordered: true,
        indexLabel: `${orderedMatch[1]}.`,
        indentLevel,
        runs: parseInlineRuns(orderedMatch[2])
      });
      continue;
    }

    paragraphLines.push(trimmed);
  }

  flushParagraph();
  return blocks;
};

export const markdownToPlainText = (rawInput = '') =>
  parseMarkdownToBlocks(rawInput)
    .map((block) => block.runs.map((r) => r.text).join(''))
    .join('\n')
    .trim();
