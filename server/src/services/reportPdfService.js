import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';
import SVGtoPDF from 'svg-to-pdfkit';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument as PdfLibDocument, rgb } from 'pdf-lib';
import { PDFParse } from 'pdf-parse';
import { WebsiteSettings } from '../models/WebsiteSettings.js';
import { storageService } from './storageService.js';
import {
  parseMarkdownToBlocks,
  parseInlineRuns,
  stripInternalPromptNotes
} from '../utils/markdownReportParser.js';
import {
  countWords,
  formatModeAndVenueClause,
  normalizeInstitutionalHeaders,
  normalizeTimeRange,
  normalizeVenueText,
  normalizeWhitespaceAndPunctuation,
  polishInstitutionalGrammar,
  trimToWordLimit
} from '../utils/reportNormalizer.js';
import {
  cleanupPdfTempWorkspace,
  computeTargetPixelsForDpi,
  createPdfTempWorkspace,
  processImageOneByOneForPdf
} from '../utils/pdfImageProcessor.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Bundled fonts & logos loaded exclusively via relative paths inside deployment bundle
const FONTS_DIR = path.resolve(__dirname, '../assets/fonts');
const LOGOS_DIR = path.resolve(__dirname, '../assets/logos');

const FONT_PATHS = {
  regular: path.join(FONTS_DIR, 'Inter-Regular.ttf'),
  semibold: path.join(FONTS_DIR, 'Inter-SemiBold.ttf'),
  bold: path.join(FONTS_DIR, 'Inter-Bold.ttf'),
  italic: path.join(FONTS_DIR, 'Inter-Italic.ttf'),
  boldItalic: path.join(FONTS_DIR, 'Inter-BoldItalic.ttf')
};

const AWS_SBG_LOGO_PATH = path.join(LOGOS_DIR, 'aws-builder-group-logo.png');
const OFFICIAL_AIMT_LOGO_PATH = path.join(LOGOS_DIR, 'aimt-logo.png');
const FALLBACK_AWS_LOGO_PATH = path.resolve(__dirname, '../../../client/public/aws-builder-group-logo.png');
const FALLBACK_AIMT_LOGO_PATH = path.resolve(__dirname, '../../../client/public/aimt-logo.png');

// A4 dimensions (210 x 297 mm) with exact 17 mm margins (~48.2 pt)
const MARGIN_PT = 48.2;
const PAGE = {
  width: 595.28,
  height: 841.89,
  marginLeft: MARGIN_PT,
  marginRight: MARGIN_PT,
  marginTop: MARGIN_PT,
  marginBottom: MARGIN_PT
};

const CONTENT_WIDTH = PAGE.width - PAGE.marginLeft - PAGE.marginRight; // ~498.88 pt
const MAX_Y = PAGE.height - PAGE.marginBottom; // ~793.69 pt
const USABLE_HEIGHT = MAX_Y - PAGE.marginTop; // ~745.49 pt
const TARGET_MAX_PDF_BYTES = 2 * 1024 * 1024; // Strictly under 2 MB target

const COLORS = {
  navy: '#0F172A',
  slate: '#1E293B',
  muted: '#475569',
  lightMuted: '#64748B',
  border: '#CBD5E1',
  surface: '#F1F5F9',
  surfaceSoft: '#F8FAFC',
  purple: '#7E22CE',
  white: '#FFFFFF'
};

const registerBundledFonts = (doc) => {
  doc.registerFont('Inter', FONT_PATHS.regular);
  doc.registerFont('Inter-SemiBold', FONT_PATHS.semibold);
  doc.registerFont('Inter-Bold', FONT_PATHS.bold);
  doc.registerFont('Inter-Italic', FONT_PATHS.italic);
  doc.registerFont('Inter-BoldItalic', FONT_PATHS.boldItalic);
  doc.font('Inter');
};

const getFontForRun = (run, forceBold = false) => {
  if (forceBold || run?.bold) {
    return run?.italic ? 'Inter-BoldItalic' : 'Inter-Bold';
  }
  if (run?.italic) return 'Inter-Italic';
  if (run?.code) return 'Inter-SemiBold';
  return 'Inter';
};

const cleanCaptionText = (raw = '') => {
  const val = polishInstitutionalGrammar(stripInternalPromptNotes(raw));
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

const getImagePixelDimensions = (buf) => {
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

const normalizeCloudinaryForPdf = (rawUrl = '') => {
  const url = String(rawUrl || '').trim();
  if (!url.includes('res.cloudinary.com/') || !url.includes('/image/upload/')) {
    return url;
  }
  if (/\/f_(auto|webp|avif)/i.test(url)) {
    return url.replace(/\/f_(auto|webp|avif)/i, '/f_jpg');
  }
  return url;
};

const isSvgBuffer = (buf) => {
  if (!buf || !Buffer.isBuffer(buf)) return false;
  const head = buf.subarray(0, 400).toString('utf8').trim().toLowerCase();
  return head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'));
};

const fetchRemoteAssetBuffer = async (url, { allowSvg = false } = {}) => {
  if (!url || typeof url !== 'string') return null;
  if (url.startsWith('data:image/')) {
    const isSvgData = url.startsWith('data:image/svg+xml');
    if (isSvgData && !allowSvg) return null;
    const commaIdx = url.indexOf(',');
    if (commaIdx === -1) return null;
    const meta = url.slice(0, commaIdx);
    const payload = url.slice(commaIdx + 1);
    return meta.includes(';base64')
      ? Buffer.from(payload, 'base64')
      : Buffer.from(decodeURIComponent(payload), 'utf8');
  }
  if (!/^https?:\/\//i.test(url)) return null;

  const targetUrl = normalizeCloudinaryForPdf(url);
  try {
    const res = await fetch(targetUrl, { signal: AbortSignal.timeout(12000) });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const isAllowedBitmap =
      contentType.includes('image/png') ||
      contentType.includes('image/jpeg') ||
      contentType.includes('image/jpg') ||
      contentType.includes('image/webp');
    const isSvg = allowSvg && contentType.includes('image/svg');
    if (!isAllowedBitmap && !isSvg) {
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 0 ? buf : null;
  } catch {
    return null;
  }
};

const loadAttachmentRawBuffer = async (attachment) => {
  if (!attachment) return null;
  if (attachment.gridFsFileId) {
    try {
      const mime = String(attachment.mimeType || '').toLowerCase();
      if (
        mime === 'image/png' ||
        mime === 'image/jpeg' ||
        mime === 'image/jpg' ||
        mime === 'image/webp'
      ) {
        return await storageService.readFileBuffer(attachment.gridFsFileId);
      }
    } catch {
      return null;
    }
  }
  if (attachment.url && !attachment.url.startsWith('/api/')) {
    return fetchRemoteAssetBuffer(attachment.url);
  }
  return null;
};

const loadFirstExistingBuffer = (...paths) => {
  for (const p of paths) {
    try {
      if (p && fs.existsSync(p)) {
        return fs.readFileSync(p);
      }
    } catch {
      // Ignore unreadable path
    }
  }
  return null;
};

function extractBrandingLogoGridId(url = '') {
  const match = String(url || '').match(/\/api\/reports\/branding\/logo\/([a-f0-9]{24})/i);
  return match ? match[1] : null;
}

const resolveInstituteLogoAsset = async (headerCfg, globalBranding, tempDir) => {
  const explicitlyPlaceholder =
    headerCfg.usePlaceholderSlot === true ||
    (headerCfg.usePlaceholderSlot === undefined && globalBranding?.usePlaceholderSlot === true);
  if (explicitlyPlaceholder) {
    return { buffer: null, isSvg: false, isPlaceholder: true };
  }

  let rawBuf = null;
  const gridId =
    headerCfg.instituteLogoGridFsId ||
    globalBranding?.instituteLogo?.gridFsFileId ||
    extractBrandingLogoGridId(headerCfg.instituteLogoUrl || globalBranding?.instituteLogo?.url);

  if (gridId) {
    try {
      const buf = await storageService.readFileBuffer(gridId);
      if (buf && buf.length > 0) rawBuf = buf;
    } catch {
      // Fallback below
    }
  }

  if (!rawBuf) {
    const candidateUrl = headerCfg.instituteLogoUrl || globalBranding?.instituteLogo?.url || '';
    if (candidateUrl && !candidateUrl.startsWith('/api/')) {
      rawBuf = await fetchRemoteAssetBuffer(candidateUrl, { allowSvg: true });
    }
  }

  if (rawBuf) {
    if (isSvgBuffer(rawBuf)) {
      return { buffer: rawBuf, isSvg: true, isPlaceholder: false };
    }
    const optimized = await processImageOneByOneForPdf(rawBuf, {
      tempDir,
      label: 'aimt-logo',
      maxWidth: 240,
      maxHeight: 240,
      quality: 90,
      preservePngTransparency: true
    });
    return {
      buffer: optimized?.buffer || rawBuf,
      isSvg: false,
      isPlaceholder: false
    };
  }

  const localAimt = loadFirstExistingBuffer(OFFICIAL_AIMT_LOGO_PATH, FALLBACK_AIMT_LOGO_PATH);
  if (localAimt) {
    const optimized =
      localAimt.length > 100000
        ? (
            await processImageOneByOneForPdf(localAimt, {
              tempDir,
              label: 'aimt-default-logo',
              maxWidth: 240,
              maxHeight: 240,
              quality: 90,
              preservePngTransparency: true
            })
          )?.buffer || localAimt
        : localAimt;
    return { buffer: optimized, isSvg: false, isPlaceholder: false };
  }

  return { buffer: null, isSvg: false, isPlaceholder: true };
};

const resolveSectionText = (report, sectionKey) => {
  const mode = report.pdfConfig?.sectionSourceMode?.[sectionKey] || 'manual';
  const aiText = polishInstitutionalGrammar(
    stripInternalPromptNotes(report.aiDrafts?.[sectionKey]?.content || '')
  );
  if (mode === 'ai' && aiText) {
    return { isAi: true, text: aiText };
  }
  return { isAi: false, text: '' };
};

const formatBytesLabel = (bytes = 0) => {
  const num = Number(bytes || 0);
  if (!num) return '—';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
};

const createDrawingHelpers = (doc) => {
  const ensureSpace = (minHeightNeeded = 55) => {
    if (doc.y + minHeightNeeded > MAX_Y) {
      doc.addPage();
    }
  };

  const renderRuns = (runs = [], x, width, opts = {}) => {
    const safeRuns = runs.length > 0 ? runs : [{ text: ' ', bold: false, italic: false }];
    const fontSize = opts.fontSize || 10.5;
    const color = opts.color || COLORS.slate;
    const lineGap = opts.lineGap ?? 2.1;
    const align = opts.align || 'left';

    for (let i = 0; i < safeRuns.length; i += 1) {
      const run = safeRuns[i];
      const isFirst = i === 0;
      const isLast = i === safeRuns.length - 1;
      doc
        .font(getFontForRun(run, opts.forceBold))
        .fontSize(fontSize)
        .fillColor(color);
      const textOpts = {
        width,
        lineGap,
        align,
        continued: !isLast
      };
      if (isFirst) {
        doc.text(run.text, x, doc.y, textOpts);
      } else {
        doc.text(run.text, textOpts);
      }
    }
  };

  const measureRunsHeight = (runs = [], width, opts = {}) => {
    const combined = runs.map((r) => r.text).join('') || ' ';
    doc
      .font(opts.forceBold ? 'Inter-Bold' : 'Inter')
      .fontSize(opts.fontSize || 10.5);
    return doc.heightOfString(combined, {
      width,
      lineGap: opts.lineGap ?? 2.1
    });
  };

  const measureTableRowHeight = (label, value, { labelColW = 158, fontSize = 10, minRowH = 20, padY = 4 } = {}) => {
    const valColW = CONTENT_WIDTH - labelColW;
    const valStr = polishInstitutionalGrammar(stripInternalPromptNotes(String(value || '')));
    doc.font('Inter').fontSize(fontSize);
    const textH = doc.heightOfString(valStr || ' ', { width: valColW - 14, lineGap: 1.6 });
    doc.font('Inter-Bold').fontSize(fontSize);
    const labelH = doc.heightOfString(String(label || ''), { width: labelColW - 12, lineGap: 1.6 });
    return Math.max(minRowH, Math.max(textH, labelH) + padY * 2);
  };

  const drawSectionHeading = (numLabel, title, firstBlockEstimate = 52, compactOpts = {}) => {
    const headingTopGap = compactOpts.headingTopGap ?? 0.24;
    const ruleGap = compactOpts.ruleGap ?? 5.5;
    ensureSpace(26 + firstBlockEstimate);
    doc.moveDown(headingTopGap);
    const startY = doc.y;
    doc.rect(PAGE.marginLeft, startY, 3.2, 14.5).fill(COLORS.purple);
    const prefix = numLabel !== '' && numLabel !== null && numLabel !== undefined ? `${numLabel}. ` : '';
    doc
      .font('Inter-Bold')
      .fontSize(compactOpts.headingSize || 11.25)
      .fillColor(COLORS.navy)
      .text(`${prefix}${title}`, PAGE.marginLeft + 9.5, startY + 0.5, {
        width: CONTENT_WIDTH - 9.5
      });
    const ruleY = doc.y + 2;
    doc
      .moveTo(PAGE.marginLeft, ruleY)
      .lineTo(PAGE.width - PAGE.marginRight, ruleY)
      .lineWidth(0.75)
      .strokeColor(COLORS.border)
      .stroke();
    doc.y = ruleY + ruleGap;
  };

  const drawPlainOrInlineParagraph = (text, opts = {}) => {
    const clean = polishInstitutionalGrammar(stripInternalPromptNotes(text));
    if (!clean) return;
    const runs = parseInlineRuns(clean);
    const indent = opts.indent || 0;
    const fontSize = opts.fontSize || 10.5;
    const lineGap = opts.lineGap ?? 2.1;
    const h = measureRunsHeight(runs, CONTENT_WIDTH - indent, { ...opts, fontSize, lineGap });
    ensureSpace(Math.min(h + 6, USABLE_HEIGHT - 20));
    renderRuns(runs, PAGE.marginLeft + indent, CONTENT_WIDTH - indent, { ...opts, fontSize, lineGap });
    doc.moveDown(opts.afterSpace ?? 0.22);
  };

  const drawBulletList = (items = [], baseIndent = 10, opts = {}) => {
    const fontSize = opts.fontSize || 10.5;
    const lineGap = opts.lineGap ?? 2.0;
    const afterBullet = opts.afterBullet ?? 0.14;
    for (const item of items) {
      const clean = polishInstitutionalGrammar(stripInternalPromptNotes(item));
      if (!clean) continue;
      const runs = parseInlineRuns(clean);
      const textW = CONTENT_WIDTH - baseIndent - 13;
      const h = measureRunsHeight(runs, textW, { fontSize, lineGap });
      // Never split an individual list item across pages
      ensureSpace(Math.min(h + 6, USABLE_HEIGHT - 20));
      const y = doc.y;
      doc
        .font('Inter-Bold')
        .fontSize(fontSize)
        .fillColor(COLORS.purple)
        .text('•', PAGE.marginLeft + baseIndent, y, { lineBreak: false });
      doc.y = y;
      renderRuns(runs, PAGE.marginLeft + baseIndent + 11, textW, { fontSize, lineGap });
      doc.moveDown(afterBullet);
    }
  };

  const renderMarkdownContent = (rawText, baseIndent = 0, opts = {}) => {
    const polished = polishInstitutionalGrammar(stripInternalPromptNotes(rawText));
    const blocks = parseMarkdownToBlocks(polished);
    if (blocks.length === 0) return false;
    const baseFontSize = opts.fontSize || 10.5;
    const baseLineGap = opts.lineGap ?? 2.0;
    const baseAfter = opts.afterSpace ?? 0.22;

    for (let bIdx = 0; bIdx < blocks.length; bIdx += 1) {
      const block = blocks[bIdx];
      if (block.type === 'heading') {
        const fontSize = block.level <= 2 ? baseFontSize + 0.75 : baseFontSize + 0.25;
        const h = measureRunsHeight(block.runs, CONTENT_WIDTH - baseIndent, {
          fontSize,
          forceBold: true
        });
        const nextBlock = blocks[bIdx + 1];
        const nextH = nextBlock
          ? measureRunsHeight(nextBlock.runs, CONTENT_WIDTH - baseIndent - 12, {
              fontSize: baseFontSize,
              lineGap: baseLineGap
            })
          : 28;
        ensureSpace(h + Math.min(nextH, 60) + 8);
        renderRuns(block.runs, PAGE.marginLeft + baseIndent, CONTENT_WIDTH - baseIndent, {
          fontSize,
          color: COLORS.navy,
          forceBold: true
        });
        doc.moveDown(0.14);
      } else if (block.type === 'list_item') {
        const extraIndent = (block.indentLevel || 0) * 13;
        const xBullet = PAGE.marginLeft + baseIndent + 9 + extraIndent;
        const xText = xBullet + 11;
        const textW = PAGE.width - PAGE.marginRight - xText;
        const h = measureRunsHeight(block.runs, textW, { fontSize: baseFontSize, lineGap: baseLineGap });
        // Never split a list item across pages
        ensureSpace(Math.min(h + 6, USABLE_HEIGHT - 20));
        const y = doc.y;
        const marker = block.ordered
          ? block.indexLabel || '•'
          : block.indentLevel >= 1
            ? '◦'
            : '•';
        doc
          .font('Inter-Bold')
          .fontSize(baseFontSize - 0.35)
          .fillColor(COLORS.purple)
          .text(marker, xBullet, y, { lineBreak: false });
        doc.y = y;
        renderRuns(block.runs, xText, textW, { fontSize: baseFontSize, lineGap: baseLineGap });
        doc.moveDown(0.12);
      } else {
        const h = measureRunsHeight(block.runs, CONTENT_WIDTH - baseIndent, {
          fontSize: baseFontSize,
          lineGap: baseLineGap
        });
        ensureSpace(Math.min(h + 6, USABLE_HEIGHT - 20));
        renderRuns(block.runs, PAGE.marginLeft + baseIndent, CONTENT_WIDTH - baseIndent, {
          fontSize: baseFontSize,
          lineGap: baseLineGap
        });
        doc.moveDown(baseAfter);
      }
    }
    return true;
  };

  const drawKeyValueTable = (
    rows = [],
    { labelColW = 158, fontSize = 10, minRowH = 20, padY = 4, afterSpace = 0.28 } = {}
  ) => {
    const validRows = rows.filter(
      (r) => r && r.label && r.value !== undefined && r.value !== null && String(r.value).trim() !== ''
    );
    if (validRows.length === 0) return;

    const valColW = CONTENT_WIDTH - labelColW;

    for (let i = 0; i < validRows.length; i += 1) {
      const row = validRows[i];
      const valStr = polishInstitutionalGrammar(stripInternalPromptNotes(String(row.value)));
      const rowH = measureTableRowHeight(row.label, valStr, { labelColW, fontSize, minRowH, padY });
      // Never split a table row across pages
      ensureSpace(rowH + 2);

      const y = doc.y;
      doc
        .rect(PAGE.marginLeft, y, labelColW, rowH)
        .fillAndStroke(COLORS.surface, COLORS.border);
      doc
        .rect(PAGE.marginLeft + labelColW, y, valColW, rowH)
        .fillAndStroke(COLORS.white, COLORS.border);

      doc
        .font('Inter-Bold')
        .fontSize(fontSize)
        .fillColor(COLORS.navy)
        .text(row.label, PAGE.marginLeft + 7, y + padY, { width: labelColW - 12, lineGap: 1.6 });
      doc
        .font('Inter')
        .fontSize(fontSize)
        .fillColor(COLORS.slate)
        .text(valStr, PAGE.marginLeft + labelColW + 7, y + padY, {
          width: valColW - 14,
          lineGap: 1.6
        });

      doc.y = y + rowH;
    }
    doc.moveDown(afterSpace);
  };

  return {
    ensureSpace,
    renderRuns,
    measureRunsHeight,
    measureTableRowHeight,
    drawSectionHeading,
    drawPlainOrInlineParagraph,
    drawBulletList,
    renderMarkdownContent,
    drawKeyValueTable
  };
};

const drawInstitutionalHeaderBlock = (
  doc,
  {
    instituteName,
    departmentName,
    chapterName,
    instituteLogoAsset,
    awsLogoBuf,
    logoW,
    logoH
  }
) => {
  const headerY = PAGE.marginTop - 4;
  const clampedW = Math.min(Math.max(Number(logoW) || 48, 28), 66);
  const clampedH = Math.min(Math.max(Number(logoH) || 48, 28), 56);
  const awsSize = Math.min(48, Math.max(42, clampedH));
  const headerH = Math.max(66, clampedH + 16);

  doc
    .rect(PAGE.marginLeft, headerY, CONTENT_WIDTH, headerH)
    .fillAndStroke(COLORS.white, COLORS.border);
  doc.rect(PAGE.marginLeft, headerY, CONTENT_WIDTH, 3.2).fill(COLORS.purple);

  // Left: Official AIMT Logo
  const leftBoxX = PAGE.marginLeft + 9;
  const leftLogoY = headerY + (headerH - clampedH) / 2 + 1;
  if (instituteLogoAsset?.buffer && !instituteLogoAsset.isPlaceholder) {
    try {
      if (instituteLogoAsset.isSvg) {
        SVGtoPDF(doc, instituteLogoAsset.buffer.toString('utf8'), leftBoxX, leftLogoY, {
          width: clampedW,
          height: clampedH,
          preserveAspectRatio: 'xMidYMid meet'
        });
      } else {
        doc.image(instituteLogoAsset.buffer, leftBoxX, leftLogoY, {
          fit: [clampedW, clampedH],
          align: 'center',
          valign: 'center'
        });
      }
    } catch {
      doc.rect(leftBoxX, leftLogoY, clampedW, clampedH).fillAndStroke(COLORS.surface, COLORS.border);
    }
  } else {
    doc.rect(leftBoxX, leftLogoY, clampedW, clampedH).fillAndStroke(COLORS.surface, COLORS.border);
    doc
      .font('Inter-Bold')
      .fontSize(7)
      .fillColor(COLORS.muted)
      .text('AIMT\nLOGO', leftBoxX, leftLogoY + clampedH / 2 - 8, {
        width: clampedW,
        align: 'center',
        lineBreak: false
      });
  }

  // Right: Official AWS SBG logo
  const rightBoxX = PAGE.width - PAGE.marginRight - awsSize - 9;
  const rightLogoY = headerY + (headerH - awsSize) / 2 + 1;
  if (awsLogoBuf) {
    try {
      doc.image(awsLogoBuf, rightBoxX, rightLogoY, {
        fit: [awsSize, awsSize],
        align: 'center',
        valign: 'center'
      });
    } catch {
      // Ignore logo embed failure
    }
  }

  // Center: Institutional Identity
  const sideMargin = Math.max(clampedW, awsSize) + 18;
  const centerX = PAGE.marginLeft + sideMargin;
  const centerW = CONTENT_WIDTH - sideMargin * 2;
  doc
    .font('Inter-Bold')
    .fontSize(9.75)
    .fillColor(COLORS.navy)
    .text(instituteName.toUpperCase(), centerX, headerY + 10, {
      width: centerW,
      align: 'center'
    });
  doc
    .font('Inter-Bold')
    .fontSize(9)
    .fillColor(COLORS.purple)
    .text(departmentName, centerX, doc.y + 1.5, {
      width: centerW,
      align: 'center'
    });
  doc
    .font('Inter')
    .fontSize(8.5)
    .fillColor(COLORS.muted)
    .text(chapterName, centerX, doc.y + 1.5, {
      width: centerW,
      align: 'center'
    });

  doc.y = headerY + headerH + 10;
};

/**
 * Segment 1: Main Event Report
 * Sections in exact order:
 * 1. Event Details
 * 2. Objective
 * 3. Event Structure
 * 4. Topics Covered (full topic list with descriptions — never repeated elsewhere)
 * 5. Session Highlights (what actually happened)
 * 6. Speaker / Resource Person(s) (listed separately from Organizing Team, full designation once)
 * 7. Organizing Team
 * 8. Learning Outcomes (plus optional verified Student Feedback)
 * 9. Key Takeaways (never attendance/certificate counts)
 * 10. Conclusion (concise formal past-tense summary, NO signatures)
 */
const renderMainReportSections = (doc, helpers, report, include, headerCtx, layoutProfile = {}) => {
  const {
    ensureSpace,
    measureTableRowHeight,
    drawSectionHeading,
    drawPlainOrInlineParagraph,
    drawBulletList,
    renderMarkdownContent,
    drawKeyValueTable
  } = helpers;

  const isCompact = Boolean(layoutProfile.compact);
  const bodySize = 10.5; // Design requirement: Body 10.5–11.5 pt
  const lineGap = isCompact ? 1.7 : 2.1;
  const afterPara = isCompact ? 0.14 : 0.22;
  const headingOpts = isCompact
    ? { headingTopGap: 0.16, ruleGap: 4.5, headingSize: 11.0 }
    : { headingTopGap: 0.24, ruleGap: 5.5, headingSize: 11.5 };
  const tblOpts = isCompact
    ? { fontSize: 9.75, minRowH: 18, padY: 3.0, afterSpace: 0.18 }
    : { fontSize: 10.0, minRowH: 20, padY: 3.8, afterSpace: 0.26 };

  let nextSec = 1;

  drawInstitutionalHeaderBlock(doc, headerCtx);

  doc
    .font('Inter-Bold')
    .fontSize(8.5)
    .fillColor(COLORS.purple)
    .text(
      `OFFICIAL EVENT REPORT  •  ${report.reportCode || ''}${report.overview?.eventDate ? `  •  ${report.overview.eventDate}` : ''}`,
      PAGE.marginLeft,
      doc.y,
      { width: CONTENT_WIDTH, align: 'center' }
    );
  doc
    .font('Inter-Bold')
    .fontSize(14.5)
    .fillColor(COLORS.navy)
    .text(
      polishInstitutionalGrammar(report.reportTitle || report.overview?.eventName || 'Event Report'),
      PAGE.marginLeft,
      doc.y + 3,
      { width: CONTENT_WIDTH, align: 'center' }
    );
  doc.moveDown(isCompact ? 0.24 : 0.35);

  // 1. EVENT DETAILS
  if (include.overview) {
    const ov = report.overview || {};
    const rows = [
      { label: 'Event Name', value: normalizeWhitespaceAndPunctuation(ov.eventName || '') },
      { label: 'Event Date', value: normalizeWhitespaceAndPunctuation(ov.eventDate || '') },
      { label: 'Event Time', value: normalizeTimeRange(ov.eventTime || '') },
      { label: 'Mode', value: ov.mode },
      { label: 'Platform / Venue', value: normalizeVenueText(ov.platformOrVenue || '') },
      { label: 'Duration', value: normalizeWhitespaceAndPunctuation(ov.duration || '') },
      { label: 'Organized By', value: normalizeWhitespaceAndPunctuation(ov.organizedBy || '') },
      ...(ov.chiefGuest
        ? [{ label: 'Chief Guest / Dignitary', value: normalizeWhitespaceAndPunctuation(ov.chiefGuest) }]
        : []),
      ...(typeof ov.seatLimit === 'number' && ov.seatLimit > 0
        ? [{ label: 'Event Seat Limit', value: String(ov.seatLimit) }]
        : []),
      {
        label: 'Confirmed Registrations',
        value: typeof ov.registeredCount === 'number' ? String(ov.registeredCount) : 'Not Recorded'
      },
      {
        label: 'Verified Attendance',
        value: typeof ov.attendedCount === 'number' ? String(ov.attendedCount) : 'Not Recorded'
      },
      {
        label: 'Certificates Issued',
        value: typeof ov.certificatesIssued === 'number' ? String(ov.certificatesIssued) : 'Not Recorded'
      }
    ];
    if (ov.metricsClarification && String(ov.metricsClarification).trim()) {
      rows.push({
        label: 'Metrics Clarification',
        value: normalizeWhitespaceAndPunctuation(ov.metricsClarification)
      });
    }
    const firstRowH = measureTableRowHeight(rows[0]?.label, rows[0]?.value, tblOpts);
    drawSectionHeading(nextSec++, 'EVENT DETAILS', firstRowH + 10, headingOpts);
    drawKeyValueTable(rows, tblOpts);
  }

  // 2. OBJECTIVE
  if (include.objective) {
    const aiObj = resolveSectionText(report, 'objective');
    const obj = report.objective || {};
    const hasManualObj = Boolean(
      String(obj.primaryObjective || '').trim() ||
        (Array.isArray(obj.additionalObjectives) && obj.additionalObjectives.some((s) => String(s || '').trim())) ||
        (Array.isArray(obj.expectedOutcomes) && obj.expectedOutcomes.some((s) => String(s || '').trim()))
    );
    if (aiObj.isAi || hasManualObj) {
      drawSectionHeading(nextSec++, 'OBJECTIVE', 52, headingOpts);
      if (aiObj.isAi) {
        renderMarkdownContent(aiObj.text, 0, { fontSize: bodySize, lineGap, afterSpace: afterPara });
      } else {
        if (obj.primaryObjective) {
          renderMarkdownContent(obj.primaryObjective, 0, { fontSize: bodySize, lineGap, afterSpace: afterPara });
        }
        if (Array.isArray(obj.additionalObjectives) && obj.additionalObjectives.length > 0) {
          drawPlainOrInlineParagraph('Objectives:', {
            forceBold: true,
            fontSize: bodySize,
            afterSpace: 0.08
          });
          drawBulletList(obj.additionalObjectives, 10, { fontSize: bodySize, lineGap, afterBullet: 0.1 });
        }
        if (Array.isArray(obj.expectedOutcomes) && obj.expectedOutcomes.length > 0) {
          drawPlainOrInlineParagraph('Expected Outcomes:', {
            forceBold: true,
            fontSize: bodySize,
            afterSpace: 0.08
          });
          drawBulletList(obj.expectedOutcomes, 10, { fontSize: bodySize, lineGap, afterBullet: 0.1 });
        }
      }
    }
  }

  // 3. EVENT STRUCTURE
  if (include.structure) {
    const st = report.structure || {};
    const structRows = [
      { label: 'Event Format', value: normalizeWhitespaceAndPunctuation(st.eventFormat || '') },
      { label: 'Eligible Participants', value: normalizeWhitespaceAndPunctuation(st.eligibleParticipants || '') },
      {
        label: 'Participating Departments',
        value: Array.isArray(st.participatingDepartments)
          ? st.participatingDepartments.filter(Boolean).map((d) => normalizeWhitespaceAndPunctuation(d)).join(', ')
          : normalizeWhitespaceAndPunctuation(st.participatingDepartments || '')
      },
      { label: 'Prerequisites', value: normalizeWhitespaceAndPunctuation(st.prerequisites || '') },
      { label: 'Certificate Information', value: normalizeWhitespaceAndPunctuation(st.certificateInformation || '') }
    ].filter((r) => r.value);

    if (structRows.length > 0) {
      const firstRowH = measureTableRowHeight(structRows[0]?.label, structRows[0]?.value, tblOpts);
      drawSectionHeading(nextSec++, 'EVENT STRUCTURE', firstRowH + 10, headingOpts);
      drawKeyValueTable(structRows, tblOpts);
    }
  }

  // 4. TOPICS COVERED (The ONLY full topic list)
  if (include.topicsCovered) {
    const evTitleLower = String(report.overview?.eventName || '').trim().toLowerCase();
    const topics = Array.isArray(report.topicsCovered)
      ? report.topicsCovered.filter((t) => {
          const ttl = String(t?.title || '').trim();
          return Boolean(ttl) && (!evTitleLower || ttl.toLowerCase() !== evTitleLower);
        })
      : [];
    if (topics.length > 0) {
      drawSectionHeading(nextSec++, 'TOPICS COVERED', 48, headingOpts);
      topics.forEach((topic, idx) => {
        ensureSpace(26);
        const subs = Array.isArray(topic.subtopics)
          ? topic.subtopics.map((s) => String(s || '').trim()).filter(Boolean)
          : [];
        if (subs.length === 1) {
          drawPlainOrInlineParagraph(`**${idx + 1}. ${topic.title}** — ${subs[0]}`, {
            fontSize: bodySize,
            lineGap,
            afterSpace: isCompact ? 0.08 : 0.12
          });
        } else {
          drawPlainOrInlineParagraph(`${idx + 1}. ${topic.title}`, {
            forceBold: true,
            fontSize: bodySize,
            color: COLORS.navy,
            afterSpace: 0.06
          });
          if (subs.length > 1) {
            drawBulletList(subs, 14, {
              fontSize: bodySize,
              lineGap,
              afterBullet: isCompact ? 0.06 : 0.09
            });
          }
        }
      });
    }
  }

  // 5. SESSION HIGHLIGHTS (What actually happened; omitted cleanly if no verified facts)
  if (include.sessionHighlights) {
    const ov = report.overview || {};
    const aiHi = resolveSectionText(report, 'sessionHighlights');
    const manualHighlights = Array.isArray(report.sessionHighlights)
      ? report.sessionHighlights.filter((h) => String(h?.title || h?.description || '').trim())
      : [];
    const activities = Array.isArray(ov.activitiesConducted)
      ? ov.activitiesConducted.map((a) => String(a || '').trim()).filter(Boolean)
      : [];
    const winners = Array.isArray(ov.quizWinners)
      ? ov.quizWinners.map((w) => String(w || '').trim()).filter(Boolean)
      : [];

    if (aiHi.isAi || manualHighlights.length > 0 || activities.length > 0 || winners.length > 0 || ov.chiefGuest) {
      drawSectionHeading(nextSec++, 'SESSION HIGHLIGHTS', 52, headingOpts);
      if (aiHi.isAi) {
        renderMarkdownContent(aiHi.text, 0, { fontSize: bodySize, lineGap, afterSpace: afterPara });
      } else {
        if (ov.chiefGuest) {
          drawPlainOrInlineParagraph(`**Guest / Dignitary Presence:** ${ov.chiefGuest}`, {
            fontSize: bodySize,
            afterSpace: 0.12
          });
        }
        manualHighlights.forEach((h, idx) => {
          ensureSpace(32);
          drawPlainOrInlineParagraph(`${idx + 1}. ${h.title || 'Session Activity'}`, {
            forceBold: true,
            fontSize: bodySize,
            color: COLORS.navy,
            afterSpace: 0.06
          });
          if (h.description) {
            renderMarkdownContent(h.description, 10, { fontSize: bodySize, lineGap, afterSpace: afterPara });
          }
        });
        if (activities.length > 0) {
          drawPlainOrInlineParagraph('Activities Conducted:', {
            forceBold: true,
            fontSize: bodySize,
            afterSpace: 0.08
          });
          drawBulletList(activities, 10, { fontSize: bodySize, lineGap, afterBullet: 0.1 });
        }
        if (winners.length > 0) {
          drawPlainOrInlineParagraph('Quiz & Recognition:', {
            forceBold: true,
            fontSize: bodySize,
            afterSpace: 0.08
          });
          drawBulletList(winners, 10, { fontSize: bodySize, lineGap, afterBullet: 0.1 });
        }
      }
    }
  }

  // 6. SPEAKER / RESOURCE PERSON(S) (Listed separately from Organizing Team, full designation shown once)
  const tm = report.organizingTeam || {};
  const presenters = Array.isArray(tm.sessionPresenters)
    ? tm.sessionPresenters.filter((p) => String(p?.name || '').trim())
    : [];
  if (presenters.length > 0) {
    const presenterRows = presenters.map((p, idx) => ({
      label: presenters.length === 1 ? 'Resource Person' : `Speaker ${idx + 1}`,
      value: normalizeWhitespaceAndPunctuation(
        [p.name, p.designation, p.organization, p.isExternal ? '(External Speaker)' : '']
          .filter(Boolean)
          .join(' — ')
      )
    }));
    const firstRowH = measureTableRowHeight(presenterRows[0]?.label, presenterRows[0]?.value, tblOpts);
    drawSectionHeading(nextSec++, 'SPEAKER / RESOURCE PERSON(S)', firstRowH + 10, headingOpts);
    drawKeyValueTable(presenterRows, tblOpts);
  }

  // 7. ORGANIZING TEAM
  if (include.organizingTeam) {
    const formatPerson = (p) =>
      p?.name
        ? normalizeWhitespaceAndPunctuation(
            [p.name, p.designation, p.year && p.branch ? `${p.year} (${p.branch})` : p.department]
              .filter(Boolean)
              .join(' — ')
          )
        : '';

    const teamRows = [
      { label: 'AWS SBG Leader', value: formatPerson(tm.awsSbgLeader) },
      { label: 'Faculty Advisor', value: formatPerson(tm.facultyAdvisor) },
      { label: 'Event & Management Head', value: formatPerson(tm.eventManagementHead) },
      { label: 'Technical Head', value: formatPerson(tm.technicalHead) },
      { label: 'Community & Outreach Head', value: formatPerson(tm.communityOutreachHead) },
      { label: 'Marketing & Sponsorship Head', value: formatPerson(tm.marketingSponsorshipHead) },
      { label: 'Content & Design Head', value: formatPerson(tm.contentDesignHead) }
    ].filter((r) => r.value);

    if (Array.isArray(tm.studentCoordinators) && tm.studentCoordinators.some((p) => p?.name)) {
      teamRows.push({
        label: 'Student Coordinators',
        value: tm.studentCoordinators
          .filter((p) => p?.name)
          .map((p) => normalizeWhitespaceAndPunctuation([p.name, p.role].filter(Boolean).join(' — ')))
          .join(', ')
      });
    }

    if (Array.isArray(tm.volunteers) && tm.volunteers.some((p) => p?.name)) {
      teamRows.push({
        label: 'Volunteers',
        value: tm.volunteers
          .filter((p) => p?.name)
          .map((p) => normalizeWhitespaceAndPunctuation([p.name, p.role].filter(Boolean).join(' — ')))
          .join(', ')
      });
    }

    if (Array.isArray(tm.additionalContributors) && tm.additionalContributors.some((p) => p?.name)) {
      teamRows.push({
        label: 'Additional Contributors',
        value: tm.additionalContributors
          .filter((p) => p?.name)
          .map((p) =>
            normalizeWhitespaceAndPunctuation([p.name, p.role, p.organization].filter(Boolean).join(' — '))
          )
          .join('\n')
      });
    }

    if (teamRows.length > 0) {
      const firstRowH = measureTableRowHeight(teamRows[0]?.label, teamRows[0]?.value, tblOpts);
      drawSectionHeading(nextSec++, 'ORGANIZING TEAM', firstRowH + 10, headingOpts);
      drawKeyValueTable(teamRows, tblOpts);
    }
  }

  // 8 & 9. LEARNING OUTCOMES, KEY TAKEAWAYS & FEEDBACK (Never invent feedback; no metrics in Key Takeaways)
  const fb = report.feedbackAndTakeaways || {};
  const studentFbText = polishInstitutionalGrammar(String(fb.studentFeedback || '').trim());
  const learningOutcomesList = (Array.isArray(fb.learningOutcomes) ? fb.learningOutcomes : [])
    .map((s) => String(s || '').trim())
    .filter(Boolean);
  const keyTakeawaysList = (Array.isArray(fb.keyTakeaways) ? fb.keyTakeaways : [])
    .map((s) => String(s || '').trim())
    .filter(Boolean);
  const aiFbText = polishInstitutionalGrammar(
    stripInternalPromptNotes(report.aiDrafts?.feedbackAndTakeaways?.content || '')
  );
  const useAiFeedback =
    Boolean(aiFbText) &&
    (report.pdfConfig?.sectionSourceMode?.feedbackAndTakeaways === 'ai' ||
      (!studentFbText && learningOutcomesList.length === 0 && keyTakeawaysList.length === 0));

  if (include.feedbackAndTakeaways !== false) {
    if (useAiFeedback) {
      drawSectionHeading(nextSec++, 'LEARNING OUTCOMES & FEEDBACK', 52, headingOpts);
      renderMarkdownContent(aiFbText, 0, { fontSize: bodySize, lineGap, afterSpace: afterPara });
    } else {
      if (learningOutcomesList.length > 0 || studentFbText) {
        drawSectionHeading(nextSec++, 'LEARNING OUTCOMES', 50, headingOpts);
        if (studentFbText) {
          drawPlainOrInlineParagraph(`**Student Feedback:** ${studentFbText}`, {
            fontSize: bodySize,
            lineGap,
            afterSpace: afterPara
          });
        }
        if (learningOutcomesList.length > 0) {
          drawBulletList(learningOutcomesList, 10, { fontSize: bodySize, lineGap, afterBullet: 0.1 });
        }
      }
      if (keyTakeawaysList.length > 0) {
        drawSectionHeading(nextSec++, 'KEY TAKEAWAYS', 46, headingOpts);
        drawBulletList(keyTakeawaysList, 10, { fontSize: bodySize, lineGap, afterBullet: 0.1 });
      }
    }
  }

  // 10. CONCLUSION (Concise past-tense summary paragraph, NO signatures)
  if (include.conclusion) {
    const aiConcl = resolveSectionText(report, 'conclusion');
    const conclSource = polishInstitutionalGrammar(
      aiConcl.isAi ? aiConcl.text : fb.conclusion || fb.overallOutcome || ''
    );
    if (conclSource) {
      drawSectionHeading(nextSec++, 'CONCLUSION', 46, headingOpts);
      renderMarkdownContent(conclSource, 0, { fontSize: bodySize, lineGap, afterSpace: afterPara });
    }
  }
};

/**
 * Segment 2: Automatically Generated Pre-Event Proposal Letter
 * Requirements:
 * - Strictly ONE FULL A4 PAGE filling ~90-95% of printable vertical height.
 * - Body 10.5-11.5 pt.
 * - Keep college letterhead ONLY; NO "OFFICIAL EVENT PROPOSAL LETTER" label and NO large title below letterhead.
 * - Exact order: Ref. No. & letter date, recipient, subject, salutation, introduction (~60w), purpose (~60w),
 *   event overview table, 4 objectives, 3 expected outcomes, support required, closing request.
 * - End ONLY with "Yours sincerely," and "AWS Student Builder Group, AIMT" (NO signatures/lines/names).
 */
const PROPOSAL_STYLE_TIERS = [
  // Expanded tier for lighter events -> targets 90-95% fill with comfortable readability (11.5 pt body)
  { name: 'airy', bodySize: 11.5, bodyGap: 2.8, tableSize: 10.5, rowH: 22, rowPadY: 4.5, headGap: 0.36, blockGap: 0.36, logo: 48 },
  // Comfortable default tier (11.0 pt body)
  { name: 'standard', bodySize: 11.0, bodyGap: 2.2, tableSize: 10.2, rowH: 19.5, rowPadY: 3.6, headGap: 0.28, blockGap: 0.26, logo: 46 },
  // Balanced tier (10.75 pt body)
  { name: 'balanced', bodySize: 10.75, bodyGap: 1.9, tableSize: 9.8, rowH: 18.0, rowPadY: 3.0, headGap: 0.22, blockGap: 0.2, logo: 42 },
  // Compact minimum readable tier (10.5 pt body)
  { name: 'compact', bodySize: 10.5, bodyGap: 1.6, tableSize: 9.5, rowH: 16.5, rowPadY: 2.4, headGap: 0.16, blockGap: 0.14, logo: 38 }
];

const renderProposalPageWithTier = (doc, helpers, report, headerCtx, propData, tier) => {
  const { drawPlainOrInlineParagraph, drawBulletList, renderMarkdownContent, drawKeyValueTable } =
    helpers;

  const bodySize = tier.bodySize;
  const bodyGap = tier.bodyGap;
  const eventTitle = normalizeWhitespaceAndPunctuation(
    report.overview?.eventName || report.reportTitle || 'Proposed Technical Event'
  );

  // College letterhead ONLY (NO "OFFICIAL EVENT PROPOSAL LETTER" label and NO large title below it)
  drawInstitutionalHeaderBlock(doc, {
    ...headerCtx,
    logoW: Math.min(tier.logo, headerCtx.logoW),
    logoH: Math.min(tier.logo, headerCtx.logoH)
  });

  // Reference Number (left) & Letter Date (right)
  const refSuffix = (report.reportCode || 'PROP').replace(/^REP-/, '');
  const refNumber = propData.referenceNumber?.trim() || `AIMT/AWS-SBG/${new Date().getFullYear()}/${refSuffix}`;
  const refY = doc.y;
  doc
    .font('Inter-Bold')
    .fontSize(bodySize - 0.5)
    .fillColor(COLORS.navy)
    .text(`Ref. No.: ${refNumber}`, PAGE.marginLeft, refY, { lineBreak: false });
  if (propData.letterDate) {
    doc
      .font('Inter-Bold')
      .fontSize(bodySize - 0.5)
      .fillColor(COLORS.navy)
      .text(`Date: ${propData.letterDate}`, PAGE.width - PAGE.marginRight - 190, refY, {
        width: 190,
        align: 'right',
        lineBreak: false
      });
  }
  doc.y = refY + (bodySize + 5);

  // Recipient block
  doc.font('Inter-Bold').fontSize(bodySize).fillColor(COLORS.navy).text('To,', PAGE.marginLeft, doc.y);
  doc
    .font('Inter')
    .fontSize(bodySize)
    .fillColor(COLORS.slate)
    .text(propData.recipientTitle || 'Faculty Coordinator / Head of Department (CSE)', PAGE.marginLeft, doc.y + 1, {
      width: CONTENT_WIDTH
    });
  const instLine = [propData.institutionName, propData.institutionAddress].filter(Boolean).join(', ');
  if (instLine) {
    doc.text(instLine, PAGE.marginLeft, doc.y + 1, { width: CONTENT_WIDTH });
  }
  doc.moveDown(tier.blockGap);

  // Subject box
  const subjectText = polishInstitutionalGrammar(
    propData.subject || `Request for Permission to Organize ${eventTitle}`
  );
  doc.font('Inter-Bold').fontSize(bodySize);
  const subH = doc.heightOfString(`Subject: ${subjectText}`, { width: CONTENT_WIDTH - 14, lineGap: 1.5 }) + 9;
  const subY = doc.y;
  doc.rect(PAGE.marginLeft, subY, CONTENT_WIDTH, subH).fillAndStroke(COLORS.surface, COLORS.border);
  doc
    .font('Inter-Bold')
    .fontSize(bodySize)
    .fillColor(COLORS.navy)
    .text(`Subject: ${subjectText}`, PAGE.marginLeft + 7, subY + 4.5, {
      width: CONTENT_WIDTH - 14,
      lineGap: 1.5
    });
  doc.y = subY + subH + (tier.name === 'compact' ? 5 : 8);

  // Salutation
  drawPlainOrInlineParagraph(propData.salutation || 'Respected Sir/Madam,', {
    forceBold: true,
    fontSize: bodySize,
    color: COLORS.navy,
    afterSpace: tier.blockGap * 0.75
  });

  // Introduction (~60 words, future tense)
  if (propData.introductionPurpose) {
    renderMarkdownContent(propData.introductionPurpose, 0, {
      fontSize: bodySize,
      lineGap: bodyGap,
      afterSpace: tier.blockGap * 0.85
    });
  }

  // Purpose (~60 words, future tense)
  if (propData.purpose && String(propData.purpose).trim()) {
    renderMarkdownContent(propData.purpose, 0, {
      fontSize: bodySize,
      lineGap: bodyGap,
      afterSpace: tier.blockGap * 0.9
    });
  }

  // Event Overview Table (Pre-event fields ONLY — NO post-event attendance/certificates)
  const po = propData.proposedOverview || {};
  const proposedRows = [
    { label: 'Event Name', value: eventTitle },
    {
      label: 'Proposed Date & Time',
      value: [po.proposedDate, normalizeTimeRange(po.proposedTime || '')].filter(Boolean).join(' • ')
    },
    {
      label: 'Mode & Venue / Platform',
      value: [po.proposedMode, normalizeVenueText(po.proposedVenueOrPlatform || '')]
        .filter(Boolean)
        .join(' — ')
    },
    { label: 'Target Audience', value: normalizeWhitespaceAndPunctuation(po.targetAudience || '') },
    { label: 'Expected Participants', value: normalizeWhitespaceAndPunctuation(po.expectedParticipants || '') },
    { label: 'Proposed Speaker', value: normalizeWhitespaceAndPunctuation(po.proposedSpeaker || '') }
  ].filter((r) => r.value && String(r.value).trim() !== '');

  if (proposedRows.length > 0) {
    drawPlainOrInlineParagraph('Proposed Event Overview', {
      forceBold: true,
      fontSize: bodySize,
      color: COLORS.navy,
      afterSpace: 0.1
    });
    drawKeyValueTable(proposedRows, {
      labelColW: 158,
      fontSize: tier.tableSize,
      minRowH: tier.rowH,
      padY: tier.rowPadY,
      afterSpace: tier.blockGap
    });
  }

  // 4 Objectives
  if (propData.proposedObjectives.length > 0) {
    drawPlainOrInlineParagraph('Objectives', {
      forceBold: true,
      fontSize: bodySize,
      color: COLORS.navy,
      afterSpace: 0.08
    });
    drawBulletList(propData.proposedObjectives.slice(0, 4), 10, {
      fontSize: bodySize,
      lineGap: bodyGap,
      afterBullet: tier.blockGap * 0.35
    });
    doc.moveDown(tier.blockGap * 0.25);
  }

  // 3 Expected Outcomes
  if (propData.expectedOutcomes.length > 0) {
    drawPlainOrInlineParagraph('Expected Outcomes', {
      forceBold: true,
      fontSize: bodySize,
      color: COLORS.navy,
      afterSpace: 0.08
    });
    drawBulletList(propData.expectedOutcomes.slice(0, 3), 10, {
      fontSize: bodySize,
      lineGap: bodyGap,
      afterBullet: tier.blockGap * 0.35
    });
    doc.moveDown(tier.blockGap * 0.25);
  }

  // Support Required (and optional Rewards)
  if (propData.resourcesRequired.length > 0) {
    drawPlainOrInlineParagraph('Support Required', {
      forceBold: true,
      fontSize: bodySize,
      color: COLORS.navy,
      afterSpace: 0.08
    });
    drawBulletList(propData.resourcesRequired.slice(0, 5), 10, {
      fontSize: bodySize,
      lineGap: bodyGap,
      afterBullet: tier.blockGap * 0.35
    });
    doc.moveDown(tier.blockGap * 0.25);
  }

  if (propData.proposedRewards && String(propData.proposedRewards).trim()) {
    drawPlainOrInlineParagraph(`**Rewards & Recognition:** ${propData.proposedRewards}`, {
      fontSize: bodySize,
      lineGap: bodyGap,
      afterSpace: tier.blockGap * 0.5
    });
  }

  // Closing Request
  if (propData.approvalRequestClosing && String(propData.approvalRequestClosing).trim()) {
    renderMarkdownContent(propData.approvalRequestClosing, 0, {
      fontSize: bodySize,
      lineGap: bodyGap,
      afterSpace: tier.blockGap * 0.8
    });
  }

  // End ONLY with "Yours sincerely," and "AWS Student Builder Group, AIMT" (NO signatures/lines/names)
  doc.moveDown(tier.blockGap * 0.45);
  doc
    .font('Inter')
    .fontSize(bodySize)
    .fillColor(COLORS.slate)
    .text('Yours sincerely,', PAGE.marginLeft, doc.y, { width: CONTENT_WIDTH });
  doc
    .font('Inter-Bold')
    .fontSize(bodySize)
    .fillColor(COLORS.navy)
    .text('AWS Student Builder Group, AIMT', PAGE.marginLeft, doc.y + 3, { width: CONTENT_WIDTH });
};

/**
 * Builds normalized pre-event Proposal Letter copy and dynamically measures + tunes height
 * to fill ~90-95% of 1 A4 page cleanly without overflowing to page 2 or using tiny text.
 */
const buildAutoFittedProposalSegment = async (report, headerCtx, docTitle, chapterName, docSubject) => {
  const prop = report.proposalLetter || {};
  const po = prop.proposedOverview || {};
  const ov = report.overview || {};
  const st = report.structure || {};
  const fb = report.feedbackAndTakeaways || {};
  const tm = report.organizingTeam || {};
  const eventTitle = normalizeWhitespaceAndPunctuation(ov.eventName || report.reportTitle || 'Technical Session');

  const proposedDate = po.proposedDate || ov.eventDate || '';
  const proposedTime = normalizeTimeRange(po.proposedTime || ov.eventTime || '');
  const proposedMode = po.proposedMode || ov.mode || '';
  const proposedVenue = normalizeVenueText(po.proposedVenueOrPlatform || ov.platformOrVenue || '');
  const targetAudience = normalizeWhitespaceAndPunctuation(
    po.targetAudience || st.eligibleParticipants || ''
  );
  const expectedParticipants = normalizeWhitespaceAndPunctuation(po.expectedParticipants || '');
  const speakersList = Array.isArray(tm.sessionPresenters) ? tm.sessionPresenters.filter((p) => p?.name) : [];
  const proposedSpeaker = normalizeWhitespaceAndPunctuation(
    po.proposedSpeaker ||
      speakersList.map((p) => [p.name, p.designation, p.organization].filter(Boolean).join(', ')).join('; ') ||
      ''
  );

  // Pull up to 4 verified objectives & 3 verified expected outcomes from existing data (without fabricating facts)
  const rawObjs = (
    Array.isArray(prop.proposedObjectives) && prop.proposedObjectives.some((s) => String(s || '').trim())
      ? prop.proposedObjectives
      : Array.isArray(report.objective?.additionalObjectives) && report.objective.additionalObjectives.length > 0
        ? report.objective.additionalObjectives
        : []
  )
    .map((s) => polishInstitutionalGrammar(String(s || '').trim()))
    .filter(Boolean)
    .slice(0, 4);

  const rawOutcomes = (
    Array.isArray(prop.expectedOutcomes) && prop.expectedOutcomes.some((s) => String(s || '').trim())
      ? prop.expectedOutcomes
      : Array.isArray(report.objective?.expectedOutcomes) && report.objective.expectedOutcomes.length > 0
        ? report.objective.expectedOutcomes
        : Array.isArray(fb.learningOutcomes)
          ? fb.learningOutcomes
          : []
  )
    .map((s) => polishInstitutionalGrammar(String(s || '').trim()))
    .filter(Boolean)
    .slice(0, 3);

  const rawResources = (Array.isArray(prop.resourcesRequired) ? prop.resourcesRequired : [])
    .map((s) => polishInstitutionalGrammar(String(s || '').trim()))
    .filter(Boolean)
    .slice(0, 5);

  const modeVenueClause = formatModeAndVenueClause(proposedMode, proposedVenue);
  const defaultIntro = `On behalf of the AWS Student Builder Group (AIMT), we submit this formal proposal requesting permission to organize "${eventTitle}"${proposedDate ? ` on ${proposedDate}` : ''}${proposedTime ? ` (${proposedTime})` : ''}${modeVenueClause ? ` ${modeVenueClause}` : ''}${proposedSpeaker ? `, with technical guidance from ${proposedSpeaker}` : ''}. The program will bring structured cloud and engineering mentorship to interested students under departmental supervision.`;

  const defaultPurpose = `This upcoming session will help AIMT students connect academic fundamentals with industry cloud workflows through guided demonstrations and interactive Q&A. Participants will gain clarity on practical deployment concepts, architectural decision-making, and foundational engineering habits prepared specifically for collegiate learners.`;

  const defaultClosing =
    'We kindly request your approval and institutional support so that the chapter can complete logistical arrangements and conduct this academic session smoothly.';

  let introText = polishInstitutionalGrammar(String(prop.introductionPurpose || '').trim() || defaultIntro);
  let purposeText = polishInstitutionalGrammar(String(prop.purpose || '').trim() || defaultPurpose);
  let closingText = polishInstitutionalGrammar(
    String(prop.approvalRequestClosing || '').trim() || defaultClosing
  );

  // Enforce ~60-word target baseline while leaving room to expand if short
  if (countWords(introText) > 75) introText = trimToWordLimit(introText, 65);
  if (countWords(purposeText) > 75) purposeText = trimToWordLimit(purposeText, 65);
  if (countWords(closingText) > 48) closingText = trimToWordLimit(closingText, 40);

  const buildPropPayload = (overrides = {}) => ({
    referenceNumber: prop.referenceNumber || '',
    letterDate: prop.letterDate || '',
    recipientTitle: prop.recipientTitle || 'Faculty Coordinator / Head of Department (CSE)',
    institutionName: normalizeWhitespaceAndPunctuation(
      prop.institutionName || 'Ambalika Institute of Management and Technology (AIMT)'
    ),
    institutionAddress: normalizeWhitespaceAndPunctuation(
      prop.institutionAddress || 'Mohanlalganj, Raebareli Road, Lucknow, Uttar Pradesh'
    ),
    subject: prop.subject || `Request for Permission to Organize ${eventTitle}`,
    salutation: prop.salutation || 'Respected Sir/Madam,',
    introductionPurpose: overrides.introText ?? introText,
    purpose: overrides.purposeText ?? purposeText,
    proposedOverview: {
      proposedDate,
      proposedTime,
      proposedMode,
      proposedVenueOrPlatform: proposedVenue,
      targetAudience,
      expectedParticipants,
      proposedSpeaker
    },
    proposedObjectives: rawObjs,
    expectedOutcomes: rawOutcomes,
    resourcesRequired: rawResources,
    proposedRewards: polishInstitutionalGrammar(prop.proposedRewards || ''),
    approvalRequestClosing: overrides.closingText ?? closingText
  });

  const renderAttempt = async (payload, tier) =>
    renderPdfSegmentBuffer(
      (doc, helpers) => {
        renderProposalPageWithTier(doc, helpers, report, headerCtx, payload, tier);
      },
      `${docTitle} - Proposal Letter`,
      chapterName,
      docSubject
    );

  // Pass 1: Measure comfortable tiers from standard -> compact to pick highest quality fit >= 88% & <= 100%
  const results = [];
  for (const tier of PROPOSAL_STYLE_TIERS) {
    const seg = await renderAttempt(buildPropPayload(), tier);
    const fillRatio = (seg.finalY - PAGE.marginTop) / USABLE_HEIGHT;
    results.push({ tier, seg, fillRatio });
  }

  // Pick a single-page candidate closest to 92.5% fill (preferring >= 0.88 and <= 0.985)
  const cleanSinglePages = results.filter((r) => r.seg.pageCount === 1 && r.seg.finalY <= MAX_Y - 4);
  if (cleanSinglePages.length > 0) {
    const inIdealBand = cleanSinglePages.filter((r) => r.fillRatio >= 0.88 && r.fillRatio <= 0.975);
    if (inIdealBand.length > 0) {
      inIdealBand.sort((a, b) => Math.abs(a.fillRatio - 0.925) - Math.abs(b.fillRatio - 0.925));
      return inIdealBand[0].seg.buffer;
    }

    // If tallest comfortable tier has a noticeable gap (< 88%), gently enrich stored details & spacing
    const airiest = cleanSinglePages[0];
    if (airiest.fillRatio < 0.88) {
      let enrichedIntro = introText;
      let enrichedPurpose = purposeText;
      let enrichedClosing = closingText;

      const extraFacts = [];
      if (ov.duration) extraFacts.push(`has a planned duration of ${ov.duration}`);
      if (st.eventFormat) extraFacts.push(`is structured as a ${st.eventFormat}`);
      if (st.prerequisites && !/none required/i.test(st.prerequisites)) {
        extraFacts.push(`has recommended prerequisites (${st.prerequisites})`);
      }
      if (extraFacts.length > 0 && countWords(enrichedIntro) < 75) {
        enrichedIntro = polishInstitutionalGrammar(
          `${enrichedIntro} The planned session ${extraFacts.join(' and ')}.`
        );
      }
      if (countWords(enrichedPurpose) < 70) {
        enrichedPurpose = polishInstitutionalGrammar(
          `${enrichedPurpose} Emphasis will be placed on conceptual clarity, interactive faculty-student engagement, and practical technical literacy relevant to ongoing coursework.`
        );
      }
      if (countWords(enrichedClosing) < 42) {
        enrichedClosing =
          'We kindly request your official permission and institutional support so that the organizing coordinators can prepare the schedule, communicate guidelines to eligible learners, and conduct the session in an orderly manner.';
      }

      const gap = MAX_Y - 36 - airiest.seg.finalY;
      const tunedTier = {
        ...airiest.tier,
        bodyGap: Math.min(3.5, airiest.tier.bodyGap + Math.max(0.2, gap / 160)),
        blockGap: Math.min(0.55, airiest.tier.blockGap + Math.max(0.04, gap / 420))
      };

      const enrichedSeg = await renderAttempt(
        buildPropPayload({ introText: enrichedIntro, purposeText: enrichedPurpose, closingText: enrichedClosing }),
        tunedTier
      );
      if (enrichedSeg.pageCount === 1 && enrichedSeg.finalY <= MAX_Y - 4) {
        return enrichedSeg.buffer;
      }
      return airiest.seg.buffer;
    }

    // Closest under-max single-page candidate
    cleanSinglePages.sort((a, b) => b.fillRatio - a.fillRatio);
    return cleanSinglePages[0].seg.buffer;
  }

  // Pass 2: Content overflowed even at compact 10.5 pt tier -> shorten paragraphs progressively while keeping >= 10.5 pt
  const compactTier = PROPOSAL_STYLE_TIERS[PROPOSAL_STYLE_TIERS.length - 1];
  for (const [introW, purposeW, closingW] of [
    [52, 52, 32],
    [42, 42, 26],
    [32, 30, 20]
  ]) {
    const trimmedSeg = await renderAttempt(
      buildPropPayload({
        introText: trimToWordLimit(introText, introW),
        purposeText: trimToWordLimit(purposeText, purposeW),
        closingText: trimToWordLimit(closingText, closingW)
      }),
      compactTier
    );
    if (trimmedSeg.pageCount === 1 && trimmedSeg.finalY <= MAX_Y - 4) {
      return trimmedSeg.buffer;
    }
  }

  throw createPdfError(
    'Proposal Letter content exceeds 1 A4 page even after compact formatting and paragraph trimming. Shorten extra objective/resource bullets slightly so the entire letter stays on one page.'
  );
};

/**
 * Segment 3 (Image Poster Fallback): One dedicated A4 page, centered and as large as margins allow
 */
const renderFallbackPosterImagePage = (doc, helpers, posterImgMeta) => {
  const { drawPlainOrInlineParagraph } = helpers;
  if (!posterImgMeta?.buffer) {
    drawPlainOrInlineParagraph('No Official Event Poster provided.', { color: COLORS.lightMuted });
    return;
  }

  const availW = CONTENT_WIDTH;
  const availH = USABLE_HEIGHT - 12;
  doc.image(posterImgMeta.buffer, PAGE.marginLeft, PAGE.marginTop, {
    fit: [availW, availH],
    align: 'center',
    valign: 'center'
  });
};

/**
 * Segment 4: Dedicated Final Event Gallery Page (equal-sized grid, no stretching, every photo captioned)
 */
const renderSinglePageGallery = (doc, helpers, loadedPhotos) => {
  const { drawSectionHeading } = helpers;
  const count = loadedPhotos.length;
  drawSectionHeading('', 'GLIMPSES FROM THE EVENT', 200, { headingTopGap: 0.08, ruleGap: 6 });

  if (count === 0) return;

  const gridPhotos = loadedPhotos.slice(0, 6);
  const startY = doc.y + 4;
  const bottomLimit = MAX_Y - 6;
  const availableH = Math.max(460, bottomLimit - startY);
  const capH = 28;
  const rowGap = 12;

  const drawCard = (photo, x, y, cardW, imgBoxH, cardH) => {
    doc.rect(x, y, cardW, cardH).fillAndStroke(COLORS.surfaceSoft, COLORS.border);
    doc
      .rect(x + 5, y + 5, cardW - 10, imgBoxH)
      .fillAndStroke(COLORS.white, COLORS.border);

    try {
      doc.image(photo.buffer, x + 7, y + 7, {
        fit: [cardW - 14, imgBoxH - 4],
        align: 'center',
        valign: 'center'
      });
    } catch {
      doc
        .font('Inter')
        .fontSize(8.5)
        .fillColor(COLORS.lightMuted)
        .text('Image unavailable', x + 10, y + imgBoxH / 2, {
          width: cardW - 20,
          align: 'center',
          lineBreak: false
        });
    }

    if (photo.caption) {
      doc
        .font('Inter-Bold')
        .fontSize(8.25)
        .fillColor(COLORS.navy)
        .text(photo.caption, x + 6, y + imgBoxH + 9, {
          width: cardW - 12,
          height: capH - 4,
          lineGap: 1.3,
          ellipsis: true,
          align: 'center'
        });
    }
  };

  if (gridPhotos.length <= 4) {
    const colGap = 14;
    const cardW = (CONTENT_WIDTH - colGap) / 2;
    const rows = gridPhotos.length <= 2 ? 1 : 2;
    const maxRowH = Math.floor((availableH - (rows - 1) * rowGap) / rows);
    const imgBoxH = Math.min(285, Math.max(195, maxRowH - capH - 10));
    const cardH = imgBoxH + capH + 10;

    for (let i = 0; i < gridPhotos.length; i += 2) {
      const rIdx = Math.floor(i / 2);
      const y = startY + rIdx * (cardH + rowGap);
      if (gridPhotos[i]) drawCard(gridPhotos[i], PAGE.marginLeft, y, cardW, imgBoxH, cardH);
      if (gridPhotos[i + 1]) {
        drawCard(gridPhotos[i + 1], PAGE.marginLeft + cardW + colGap, y, cardW, imgBoxH, cardH);
      }
    }
  } else {
    const colGap = 10;
    const cardW = (CONTENT_WIDTH - colGap * 2) / 3;
    const maxRowH = Math.floor((availableH - rowGap) / 2);
    const imgBoxH = Math.min(205, Math.max(155, maxRowH - capH - 10));
    const cardH = imgBoxH + capH + 10;

    for (let c = 0; c < 3; c += 1) {
      const photo = gridPhotos[c];
      if (!photo) continue;
      drawCard(photo, PAGE.marginLeft + c * (cardW + colGap), startY, cardW, imgBoxH, cardH);
    }

    const row2Items = gridPhotos.slice(3);
    const row2Y = startY + cardH + rowGap;
    const row2TotalW = row2Items.length * cardW + (row2Items.length - 1) * colGap;
    const row2StartX = PAGE.marginLeft + (CONTENT_WIDTH - row2TotalW) / 2;

    row2Items.forEach((photo, idx) => {
      drawCard(photo, row2StartX + idx * (cardW + colGap), row2Y, cardW, imgBoxH, cardH);
    });
  }
};

const renderPdfSegmentBuffer = (renderFn, infoTitle, author, subject) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: {
        top: PAGE.marginTop,
        bottom: PAGE.marginBottom,
        left: PAGE.marginLeft,
        right: PAGE.marginRight
      },
      bufferPages: true,
      info: {
        Title: infoTitle,
        Author: author,
        Subject: subject
      }
    });
    registerBundledFonts(doc);
    const chunks = [];
    let endFinalY = 0;
    let endPageCount = 1;
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () =>
      resolve({
        buffer: Buffer.concat(chunks),
        finalY: endFinalY,
        pageCount: endPageCount
      })
    );
    doc.on('error', reject);

    const helpers = createDrawingHelpers(doc);
    renderFn(doc, helpers);
    endFinalY = doc.y;
    endPageCount = doc.bufferedPageRange().count;
    doc.end();
  });

const createPdfError = (message, statusCode = 400) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const validateAssembledPdf = async (
  finalPdfBuffer,
  {
    mainPageCount,
    proposalPageCount,
    posterPageCount,
    galleryPageCount,
    expectedGalleryCount,
    includeProposal
  }
) => {
  const loaded = await PdfLibDocument.load(finalPdfBuffer);
  const totalPages = loaded.getPageCount();
  const expectedTotal = mainPageCount + proposalPageCount + posterPageCount + galleryPageCount;

  if (totalPages !== expectedTotal) {
    throw createPdfError(`PDF validation failed: page count mismatch (${totalPages} vs ${expectedTotal}).`);
  }
  if (mainPageCount < 1 || mainPageCount > 3) {
    throw createPdfError(`PDF validation failed: Main Event Report must fit within 1–3 pages (got ${mainPageCount}).`);
  }
  if (includeProposal && proposalPageCount !== 1) {
    throw createPdfError(`PDF validation failed: Proposal Letter must occupy strictly 1 page (got ${proposalPageCount}).`);
  }
  if (expectedGalleryCount > 0 && galleryPageCount !== 1) {
    throw createPdfError('PDF validation failed: Event Gallery must occupy strictly 1 page.');
  }

  for (let p = 0; p < totalPages; p += 1) {
    const sz = loaded.getPage(p).getSize();
    if (Math.abs(sz.width - PAGE.width) > 2 || Math.abs(sz.height - PAGE.height) > 2) {
      throw createPdfError(`PDF validation failed: Page ${p + 1} is not A4 (${Math.round(sz.width)}x${Math.round(sz.height)}).`);
    }
  }

  const parser = new PDFParse({ data: finalPdfBuffer });
  try {
    const parsed = await parser.getText();
    const pages = parsed?.pages || [];

    for (let i = 0; i < pages.length; i += 1) {
      const text = pages[i]?.text || '';
      if (/localhost:\d+|\/admin\/reports\/|Summarize\s*45%|1\s*\/\s*1\s*45%/i.test(text)) {
        throw createPdfError(`PDF validation failed: Forbidden browser UI or URL string found on page ${i + 1}.`);
      }
      if (/\[Manual Input (?:Required|Note):/i.test(text)) {
        throw createPdfError(`PDF validation failed: Internal manual input note leaked onto page ${i + 1}.`);
      }
      if (/^#{1,4}\s+\w/m.test(text)) {
        throw createPdfError(`PDF validation failed: Raw markdown heading detected on page ${i + 1}.`);
      }
      if (/\b(?:concluded cleanly|verified session domains|a Offline|for Open to)\b/i.test(text)) {
        throw createPdfError(`PDF validation failed: Grammar or phrase error detected on page ${i + 1}.`);
      }
      if (!new RegExp(`Page\\s+${i + 1}\\s+of\\s+${totalPages}`).test(text)) {
        throw createPdfError(`PDF validation failed: Missing accurate page number footer on page ${i + 1}.`);
      }
    }

    if (includeProposal && proposalPageCount === 1) {
      const propText = pages[mainPageCount]?.text || '';
      if (/OFFICIAL EVENT PROPOSAL LETTER/i.test(propText)) {
        throw createPdfError('PDF validation failed: Proposal Letter must not contain OFFICIAL EVENT PROPOSAL LETTER label.');
      }
      if (/Faculty Advisor|HOD,\s*CSE/i.test(propText)) {
        throw createPdfError('PDF validation failed: Proposal Letter must not contain signature/designation blocks.');
      }
      if (!/Yours sincerely,/i.test(propText) || !/AWS Student Builder Group,\s*AIMT/i.test(propText)) {
        throw createPdfError(
          'PDF validation failed: Proposal Letter must end with "Yours sincerely," and "AWS Student Builder Group, AIMT".'
        );
      }
    }
  } finally {
    await parser.destroy().catch(() => {});
  }

  return {
    passed: true,
    totalPages,
    mainPageCount,
    proposalPageCount,
    posterPageCount,
    galleryPageCount,
    galleryPhotoCount: expectedGalleryCount
  };
};

const assembleFinalDocument = async ({
  mainBuf,
  proposalBuf,
  posterPdfBuffer,
  fallbackPosterBuf,
  galleryBuf,
  reportTitle,
  chapterName,
  reportCode,
  reportVersion,
  departmentName
}) => {
  const mergedDoc = await PdfLibDocument.create();
  mergedDoc.registerFontkit(fontkit);
  const pageMetaList = [];

  const mainDoc = await PdfLibDocument.load(mainBuf);
  const mainPageCount = mainDoc.getPageCount();
  for (let i = 0; i < mainPageCount; i += 1) {
    const [copied] = await mergedDoc.copyPages(mainDoc, [i]);
    mergedDoc.addPage(copied);
    pageMetaList.push({ stampHeader: i > 0, stampFooter: true });
  }

  let proposalPageCount = 0;
  if (proposalBuf) {
    const propDoc = await PdfLibDocument.load(proposalBuf);
    const [copiedProp] = await mergedDoc.copyPages(propDoc, [0]);
    mergedDoc.addPage(copiedProp);
    pageMetaList.push({ stampHeader: false, stampFooter: true });
    proposalPageCount = 1;
  }

  let posterPageCount = 0;
  if (posterPdfBuffer) {
    const posterSrc = await PdfLibDocument.load(posterPdfBuffer);
    const embeddedPosterPage = await mergedDoc.embedPage(posterSrc.getPage(0));
    const posterA4Page = mergedDoc.addPage([PAGE.width, PAGE.height]);
    const availW = CONTENT_WIDTH;
    const availH = USABLE_HEIGHT - 6;
    const dims = embeddedPosterPage.size();
    const scale = Math.min(availW / dims.width, availH / dims.height);
    const drawW = dims.width * scale;
    const drawH = dims.height * scale;
    const drawX = PAGE.marginLeft + (availW - drawW) / 2;
    const drawY = PAGE.marginBottom + (availH - drawH) / 2 + 4;
    posterA4Page.drawPage(embeddedPosterPage, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH
    });
    pageMetaList.push({ stampHeader: false, stampFooter: true });
    posterPageCount = 1;
  } else if (fallbackPosterBuf) {
    const fbPosterDoc = await PdfLibDocument.load(fallbackPosterBuf);
    const [copiedFb] = await mergedDoc.copyPages(fbPosterDoc, [0]);
    mergedDoc.addPage(copiedFb);
    pageMetaList.push({ stampHeader: false, stampFooter: true });
    posterPageCount = 1;
  }

  let galleryPageCount = 0;
  if (galleryBuf) {
    const galDoc = await PdfLibDocument.load(galleryBuf);
    const [copiedGal] = await mergedDoc.copyPages(galDoc, [0]);
    mergedDoc.addPage(copiedGal);
    pageMetaList.push({ stampHeader: true, stampFooter: true });
    galleryPageCount = 1;
  }

  const interRegularBytes = fs.readFileSync(FONT_PATHS.regular);
  const interBoldBytes = fs.readFileSync(FONT_PATHS.bold);
  const interFont = await mergedDoc.embedFont(interRegularBytes, { subset: true });
  const interBold = await mergedDoc.embedFont(interBoldBytes, { subset: true });

  const pages = mergedDoc.getPages();
  const total = pages.length;
  const verLabel = `v${reportVersion || 1}`;
  const leftFooter = `${reportCode || 'AWS-SBG'} (${verLabel})  •  ${departmentName}, AIMT`;
  const maxHeaderTitleW = Math.max(160, CONTENT_WIDTH - interFont.widthOfTextAtSize(`  •  ${chapterName}`, 7.75));
  let safeHdrTitle = String(reportTitle || '');
  while (
    safeHdrTitle.length > 18 &&
    interFont.widthOfTextAtSize(`${safeHdrTitle}…`, 7.75) > maxHeaderTitleW
  ) {
    safeHdrTitle = safeHdrTitle.slice(0, -1).trimEnd();
  }
  const runningHeader =
    interFont.widthOfTextAtSize(`${reportTitle}  •  ${chapterName}`, 7.75) > CONTENT_WIDTH
      ? `${safeHdrTitle}…  •  ${chapterName}`
      : `${reportTitle}  •  ${chapterName}`;

  pages.forEach((p, idx) => {
    const meta = pageMetaList[idx] || { stampHeader: false, stampFooter: true };
    const { width, height } = p.getSize();

    if (meta.stampHeader) {
      const hdrW = interFont.widthOfTextAtSize(runningHeader, 7.75);
      p.drawText(runningHeader, {
        x: Math.max(PAGE.marginLeft, width - PAGE.marginRight - hdrW),
        y: height - 25,
        size: 7.75,
        font: interFont,
        color: rgb(0.39, 0.45, 0.55)
      });
      p.drawLine({
        start: { x: PAGE.marginLeft, y: height - 31 },
        end: { x: width - PAGE.marginRight, y: height - 31 },
        thickness: 0.5,
        color: rgb(0.8, 0.84, 0.88)
      });
    }

    if (meta.stampFooter) {
      p.drawLine({
        start: { x: PAGE.marginLeft, y: 34 },
        end: { x: width - PAGE.marginRight, y: 34 },
        thickness: 0.5,
        color: rgb(0.8, 0.84, 0.88)
      });
      p.drawText(leftFooter, {
        x: PAGE.marginLeft,
        y: 21,
        size: 8,
        font: interFont,
        color: rgb(0.39, 0.45, 0.55)
      });
      const pageLabel = `Page ${idx + 1} of ${total}`;
      const labelW = interBold.widthOfTextAtSize(pageLabel, 8);
      p.drawText(pageLabel, {
        x: width - PAGE.marginRight - labelW,
        y: 21,
        size: 8,
        font: interBold,
        color: rgb(0.06, 0.09, 0.16)
      });
    }
  });

  const finalBuffer = Buffer.from(await mergedDoc.save());
  return {
    finalBuffer,
    mainPageCount,
    proposalPageCount,
    posterPageCount,
    galleryPageCount
  };
};

export const reportPdfService = {
  async buildPdfBuffer(report) {
    const tempDir = createPdfTempWorkspace();

    try {
      const include = {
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
        glimpsesGallery: true,
        ...(report.pdfConfig?.includeSections?.toObject
          ? report.pdfConfig.includeSections.toObject()
          : report.pdfConfig?.includeSections || {})
      };

      const settingsDoc =
        mongoose.connection.readyState === 1
          ? await WebsiteSettings.findOne().select('reportBranding').lean().catch(() => null)
          : null;
      const globalBranding = settingsDoc?.reportBranding || {};
      const headerCfg = report.pdfConfig?.instituteHeader || {};

      const normalizedHdr = normalizeInstitutionalHeaders({
        instituteName: headerCfg.instituteName || globalBranding.instituteName,
        departmentName: headerCfg.departmentName || globalBranding.departmentName,
        chapterName: headerCfg.chapterName || globalBranding.chapterName
      });
      const instituteName = normalizedHdr.instituteName;
      const departmentName = normalizedHdr.departmentName;
      const chapterName = normalizedHdr.chapterName;

      const awsLogoBuf = loadFirstExistingBuffer(AWS_SBG_LOGO_PATH, FALLBACK_AWS_LOGO_PATH);
      const instituteLogoAsset = await resolveInstituteLogoAsset(headerCfg, globalBranding, tempDir);
      const logoW = Number(headerCfg.instituteLogoWidth || globalBranding.instituteLogoWidth || 48);
      const logoH = Number(headerCfg.instituteLogoHeight || globalBranding.instituteLogoHeight || 48);

      const headerCtx = {
        instituteName,
        departmentName,
        chapterName,
        instituteLogoAsset,
        awsLogoBuf,
        logoW,
        logoH
      };

      // Validate 1-page Official Event Poster PDF if attached
      let posterPdfBuffer = null;
      if (include.supportingDocuments && report.documents?.eventPosterPdf?.gridFsFileId) {
        try {
          posterPdfBuffer = await storageService.readFileBuffer(
            report.documents.eventPosterPdf.gridFsFileId
          );
        } catch (err) {
          throw createPdfError(
            `Official Event Poster PDF could not be read from storage: ${err.message}. Re-upload the 1-page poster PDF.`
          );
        }
        let checkPosterDoc;
        try {
          checkPosterDoc = await PdfLibDocument.load(posterPdfBuffer);
        } catch {
          throw createPdfError('Official Event Poster file is corrupted or not a valid PDF.');
        }
        if (checkPosterDoc.getPageCount() !== 1) {
          throw createPdfError(
            `Official Event Poster PDF must contain strictly 1 page (found ${checkPosterDoc.getPageCount()}).`
          );
        }
      }

      const selectedGalleryPhotos = (() => {
        if (!include.glimpsesGallery) return [];
        const sortedPhotos = [...(report.documents?.photographs || [])].sort(
          (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
        );
        const explicitSelected = sortedPhotos.filter((p) => p?.selectedForReport === true);
        const pool = explicitSelected.length > 0 ? explicitSelected : sortedPhotos;
        const seenKeys = new Set();
        const result = [];
        for (const p of pool) {
          const dedupKey = p?.gridFsFileId ? String(p.gridFsFileId) : String(p?.url || '').trim();
          if (!dedupKey || seenKeys.has(dedupKey)) continue;
          seenKeys.add(dedupKey);
          result.push(p);
          if (result.length >= 6) break;
        }
        return result;
      })();

      const docTitle = polishInstitutionalGrammar(report.reportTitle || 'AWS SBG Event Report');
      const docSubject = `${departmentName} - ${instituteName}`;

      // 1. Main Event Report Segment (fit comfortably in 2 pages when feasible, max 3)
      let mainSeg = await renderPdfSegmentBuffer(
        (doc, helpers) => {
          renderMainReportSections(doc, helpers, report, include, headerCtx, { compact: false });
        },
        docTitle,
        chapterName,
        docSubject
      );

      if (mainSeg.pageCount === 3 && mainSeg.finalY < 340) {
        const compactMainSeg = await renderPdfSegmentBuffer(
          (doc, helpers) => {
            renderMainReportSections(doc, helpers, report, include, headerCtx, { compact: true });
          },
          docTitle,
          chapterName,
          docSubject
        );
        if (compactMainSeg.pageCount <= 2 || compactMainSeg.finalY > mainSeg.finalY + 40) {
          mainSeg = compactMainSeg;
        }
      }

      // 2. Auto-Fitted Single-Page Pre-Event Proposal Letter Segment
      let proposalBuf = null;
      if (include.proposalLetter) {
        proposalBuf = await buildAutoFittedProposalSegment(
          report,
          headerCtx,
          docTitle,
          chapterName,
          docSubject
        );
      }

      // Helper to process poster image + gallery images sequentially one-at-a-time at given DPI/quality
      const prepareSequentialImages = async (dpi, quality) => {
        let processedPoster = null;
        if (include.supportingDocuments && !posterPdfBuffer && report.documents?.eventPoster?.url) {
          const rawPoster = await loadAttachmentRawBuffer(report.documents.eventPoster);
          if (!rawPoster) {
            throw createPdfError(
              'Official Event Poster image could not be loaded from storage. Upload a 1-page Poster PDF or replace the poster image.'
            );
          }
          const posterPx = computeTargetPixelsForDpi(CONTENT_WIDTH, USABLE_HEIGHT - 12, dpi);
          processedPoster = await processImageOneByOneForPdf(rawPoster, {
            tempDir,
            label: 'poster',
            maxWidth: posterPx.maxWidth,
            maxHeight: posterPx.maxHeight,
            quality
          });
          if (!processedPoster?.buffer) {
            throw createPdfError('Official Event Poster image could not be processed for PDF output.');
          }
        }

        const galleryBoxW = selectedGalleryPhotos.length <= 4 ? 235 : 152;
        const galleryBoxH = 265;
        const photoPx = computeTargetPixelsForDpi(galleryBoxW, galleryBoxH, dpi);
        const preparedPhotos = [];

        // Strictly process one photograph at a time to keep memory footprint minimal
        for (let i = 0; i < selectedGalleryPhotos.length; i += 1) {
          const photo = selectedGalleryPhotos[i];
          const rawBuf = await loadAttachmentRawBuffer(photo);
          const dims = getImagePixelDimensions(rawBuf);
          const processed = rawBuf
            ? await processImageOneByOneForPdf(rawBuf, {
                tempDir,
                label: `photo-${i + 1}`,
                maxWidth: photoPx.maxWidth,
                maxHeight: photoPx.maxHeight,
                quality
              })
            : null;
          if (!processed?.buffer || (!dims && !processed.width)) {
            const label =
              cleanCaptionText(photo.caption || '') || photo.originalName || photo.url || `#${i + 1}`;
            throw createPdfError(
              `Event Gallery photo #${i + 1} (${label}) could not be loaded or decoded cleanly. Replace or deselect it before generating the PDF.`
            );
          }
          preparedPhotos.push({
            buffer: processed.buffer,
            caption: cleanCaptionText(photo.caption || '')
          });
        }

        return { processedPoster, preparedPhotos };
      };

      // Compression pass starting at ~200 DPI; step down smoothly if assembled PDF > 2 MB
      const compressionTiers = [
        { dpi: 200, quality: 82 },
        { dpi: 175, quality: 70 },
        { dpi: 150, quality: 58 }
      ];

      let assembled = null;
      let loadedPhotoCount = 0;
      for (let tIdx = 0; tIdx < compressionTiers.length; tIdx += 1) {
        const tier = compressionTiers[tIdx];
        const { processedPoster, preparedPhotos } = await prepareSequentialImages(tier.dpi, tier.quality);
        loadedPhotoCount = preparedPhotos.length;

        let fallbackPosterSeg = null;
        if (processedPoster) {
          fallbackPosterSeg = await renderPdfSegmentBuffer(
            (doc, helpers) => {
              renderFallbackPosterImagePage(doc, helpers, processedPoster);
            },
            `${docTitle} - Official Event Poster`,
            chapterName,
            docSubject
          );
        }

        let gallerySeg = null;
        if (include.glimpsesGallery && preparedPhotos.length > 0) {
          gallerySeg = await renderPdfSegmentBuffer(
            (doc, helpers) => {
              renderSinglePageGallery(doc, helpers, preparedPhotos);
            },
            `${docTitle} - Event Gallery`,
            chapterName,
            docSubject
          );
        }

        assembled = await assembleFinalDocument({
          mainBuf: mainSeg.buffer,
          proposalBuf,
          posterPdfBuffer,
          fallbackPosterBuf: fallbackPosterSeg?.buffer || null,
          galleryBuf: gallerySeg?.buffer || null,
          reportTitle: docTitle,
          chapterName,
          reportCode: report.reportCode,
          reportVersion: report.version,
          departmentName
        });

        if (
          assembled.finalBuffer.length <= TARGET_MAX_PDF_BYTES ||
          (!processedPoster && preparedPhotos.length === 0) ||
          tIdx === compressionTiers.length - 1
        ) {
          break;
        }
      }

      await validateAssembledPdf(assembled.finalBuffer, {
        mainPageCount: assembled.mainPageCount,
        proposalPageCount: assembled.proposalPageCount,
        posterPageCount: assembled.posterPageCount,
        galleryPageCount: assembled.galleryPageCount,
        expectedGalleryCount: loadedPhotoCount,
        includeProposal: Boolean(include.proposalLetter)
      });

      return assembled.finalBuffer;
    } finally {
      cleanupPdfTempWorkspace(tempDir);
    }
  },

  async generateAndStoreReportPdf(report, admin) {
    const pdfBuffer = await this.buildPdfBuffer(report);
    const nextPdfVersion =
      (report.pdfHistory?.length || 0) > 0
        ? Math.max(report.version || 1, ...report.pdfHistory.map((h) => h.version || 1)) +
          (report.currentPdf?.gridFsFileId ? 1 : 0)
        : report.version || 1;

    const cleanSlug = (report.reportTitle || report.reportCode || 'event-report')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);
    const filename = `${cleanSlug || 'event-report'}-v${nextPdfVersion}.pdf`;

    const gridFsFileId = await storageService.uploadPDF(pdfBuffer, filename, {
      reportId: report._id.toString(),
      reportCode: report.reportCode,
      version: nextPdfVersion,
      generatedBy: admin._id.toString()
    });

    const versionEntry = {
      version: nextPdfVersion,
      gridFsFileId,
      filename,
      generatedAt: new Date(),
      generatedBy: admin._id,
      statusAtGeneration: report.status,
      sizeBytes: pdfBuffer.length,
      includeProposalLetter: Boolean(report.pdfConfig?.includeSections?.proposalLetter !== false)
    };

    report.pdfHistory.push(versionEntry);
    report.currentPdf = {
      gridFsFileId,
      filename,
      generatedAt: versionEntry.generatedAt,
      generatedBy: admin._id,
      version: nextPdfVersion,
      sizeBytes: pdfBuffer.length
    };
    report.version = nextPdfVersion;
    report.status = 'Generated';
    report.lastModifiedBy = admin._id;
    report.revisionHistory.push({
      version: nextPdfVersion,
      action: 'PDF_GENERATED',
      summary: `Generated PDF ${filename} (${formatBytesLabel(pdfBuffer.length)})`,
      performedBy: admin._id,
      performedAt: new Date()
    });

    await report.save();
    return {
      versionEntry,
      pdfBuffer
    };
  }
};
