import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

/**
 * Parses raw text extracted from a PDF to find MCQs, options, answer keys, and explanations.
 * @param {Buffer} pdfBuffer
 * @returns {Promise<{questions: Array, rawText: string, totalExtracted: number, needsReviewCount: number}>}
 */
export async function extractQuestionsFromPdf(pdfBuffer) {
  if (!pdfBuffer || !Buffer.isBuffer(pdfBuffer)) {
    throw new Error('A valid PDF buffer is required for extraction.');
  }

  const pdfData = await pdfParse(pdfBuffer);
  const rawText = pdfData.text || '';

  if (!rawText.trim()) {
    throw new Error('The uploaded PDF does not contain extractable text. Please ensure it is not a scanned image.');
  }

  // 1. Check for separate Answer Key section at the bottom
  const answerKeyMap = extractSeparateAnswerKey(rawText);

  // 2. Parse individual question blocks
  const questions = parseQuestionBlocks(rawText, answerKeyMap);

  const needsReviewCount = questions.filter((q) => q.needsReview).length;

  return {
    questions,
    rawText,
    totalExtracted: questions.length,
    needsReviewCount,
  };
}

/**
 * Searches for a dedicated Answer Key section at the end of the text
 * e.g., "Answer Key", "Answers:", "Solutions:"
 */
function extractSeparateAnswerKey(text) {
  const answerKeyMap = new Map(); // questionNumber (int) -> optionIndex (0-3)

  const keySectionRegex = /(?:answer\s*keys?|answers?:|solutions?:|answer\s*sheet)[\s\S]*$/i;
  const match = text.match(keySectionRegex);

  if (!match) return answerKeyMap;

  const keyText = match[0];
  // Match lines like: 1. A, 1: B, 1 - C, Q1: D, 1) A, 1. (B)
  const lineRegex = /(?:Q\s*)?(\d+)[\.\s:\-\)]+\s*(?:\(?\s*([A-Da-d])\s*\)?)/g;
  let lineMatch;
  while ((lineMatch = lineRegex.exec(keyText)) !== null) {
    const qNum = parseInt(lineMatch[1], 10);
    const letter = lineMatch[2].toUpperCase();
    const optIndex = letter.charCodeAt(0) - 65; // A=0, B=1, C=2, D=3
    if (optIndex >= 0 && optIndex <= 3) {
      answerKeyMap.set(qNum, optIndex);
    }
  }

  return answerKeyMap;
}

/**
 * Breaks the document into distinct question blocks and extracts question, options, answers.
 */
function parseQuestionBlocks(text, answerKeyMap) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  // Regex to detect start of a question:
  // "1.", "1)", "Q1.", "Q1:", "Question 1:", "1 - ", etc.
  const questionStartRegex = /^(?:(?:Q(?:uestion)?\s*(\d+)[\.:\-\)]?)|(?:(\d+)[\.\)]))\s*(.*)$/i;

  // Regex to detect an option:
  // "(A)", "A)", "A.", "[A]", "A -", etc.
  const optionRegex = /^(?:\(?\s*([A-Da-d])\s*[\)\.\-\]]|\b([A-Da-d])[\.\)])\s*(.*)$/;

  // Regex for inline answers:
  // "Answer: A", "Ans: (B)", "Correct Answer: C", "Option: D"
  const inlineAnswerRegex = /(?:correct\s*answer|answer|ans)\s*[:=\-]?\s*(?:option\s*)?\(?\s*([A-Da-d])\s*\)?/i;

  // Regex for explanations:
  // "Explanation: ...", "Explain: ..."
  const explanationRegex = /(?:explanation|explain)\s*[:=\-]?\s*(.*)$/i;

  const questionBlocks = [];
  let currentBlock = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check if line indicates Answer Key section starts - stop question parsing if so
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

      // Only treat as a new question if qNum is sensible (e.g. > 0 and <= 500)
      if (!isNaN(qNum) && qNum > 0 && qNum <= 500) {
        if (currentBlock) {
          questionBlocks.push(currentBlock);
        }
        currentBlock = {
          number: qNum,
          questionLines: rest ? [rest] : [],
          rawLines: [line],
        };
        continue;
      }
    }

    if (currentBlock) {
      currentBlock.rawLines.push(line);
    }
  }

  if (currentBlock) {
    questionBlocks.push(currentBlock);
  }

  // If no standard numbering found, fallback to parsing by option clustering
  if (questionBlocks.length === 0) {
    return parseUnnumberedQuestions(lines);
  }

  const parsedQuestions = [];

  for (const block of questionBlocks) {
    let questionText = block.questionLines.join(' ');
    const options = [];
    let detectedAnswer = null;
    let detectedExplanation = '';
    let currentOptIndex = -1;

    for (let i = 1; i < block.rawLines.length; i++) {
      const line = block.rawLines[i];

      // Check inline answer
      const ansMatch = line.match(inlineAnswerRegex);
      if (ansMatch) {
        const letter = ansMatch[1].toUpperCase();
        detectedAnswer = letter.charCodeAt(0) - 65;
        continue;
      }

      // Check explanation
      const expMatch = line.match(explanationRegex);
      if (expMatch) {
        detectedExplanation = expMatch[1].trim();
        continue;
      }

      // Check option
      const optMatch = line.match(optionRegex);
      if (optMatch) {
        const letter = (optMatch[1] || optMatch[2]).toUpperCase();
        const text = (optMatch[3] || '').trim();
        currentOptIndex = letter.charCodeAt(0) - 65;
        options.push({ index: currentOptIndex, text });
        continue;
      }

      // Continuation line
      if (detectedExplanation) {
        detectedExplanation += ' ' + line;
      } else if (options.length > 0) {
        // Appends to the latest option
        options[options.length - 1].text += ' ' + line;
      } else {
        // Appends to question text
        questionText = questionText ? `${questionText} ${line}` : line;
      }
    }

    // Standardize options into an array of strings [A, B, C, D]
    const finalOptions = [];
    for (let o = 0; o < Math.max(4, options.length); o++) {
      const found = options.find((item) => item.index === o) || options[o];
      if (found && found.text) {
        finalOptions.push(found.text.trim());
      } else if (o < 4) {
        finalOptions.push(`Option ${String.fromCharCode(65 + o)}`);
      }
    }

    // Determine correct option
    let correctOption = 0;
    let needsReview = false;

    if (detectedAnswer !== null && detectedAnswer >= 0 && detectedAnswer < finalOptions.length) {
      correctOption = detectedAnswer;
    } else if (answerKeyMap.has(block.number)) {
      correctOption = answerKeyMap.get(block.number);
    } else {
      needsReview = true;
      correctOption = 0; // Default to A, marked for review
    }

    if (questionText.trim()) {
      parsedQuestions.push({
        questionNumber: block.number,
        questionText: questionText.trim(),
        options: finalOptions.slice(0, 4),
        correctOption,
        explanation: detectedExplanation.trim(),
        needsReview,
      });
    }
  }

  return parsedQuestions;
}

/**
 * Fallback parser for unnumbered question formats
 */
function parseUnnumberedQuestions(lines) {
  const questions = [];
  let currentQ = null;
  const optionRegex = /^(?:\(?\s*([A-Da-d])\s*[\)\.\-\]]|\b([A-Da-d])[\.\)])\s*(.*)$/;
  const inlineAnswerRegex = /(?:correct\s*answer|answer|ans)\s*[:=\-]?\s*(?:option\s*)?\(?\s*([A-Da-d])\s*\)?/i;

  for (const line of lines) {
    const optMatch = line.match(optionRegex);
    const ansMatch = line.match(inlineAnswerRegex);

    if (ansMatch && currentQ) {
      const letter = ansMatch[1].toUpperCase();
      currentQ.correctOption = letter.charCodeAt(0) - 65;
      continue;
    }

    if (optMatch) {
      if (!currentQ) {
        currentQ = {
          questionText: 'Untitled Question',
          options: [],
          correctOption: 0,
          explanation: '',
          needsReview: true,
        };
      }
      currentQ.options.push((optMatch[3] || '').trim());
      if (currentQ.options.length === 4) {
        questions.push(currentQ);
        currentQ = null;
      }
      continue;
    }

    if (!currentQ) {
      currentQ = {
        questionText: line,
        options: [],
        correctOption: 0,
        explanation: '',
        needsReview: true,
      };
    } else if (currentQ.options.length === 0) {
      currentQ.questionText += ' ' + line;
    }
  }

  if (currentQ && currentQ.options.length >= 2) {
    while (currentQ.options.length < 4) {
      currentQ.options.push(`Option ${String.fromCharCode(65 + currentQ.options.length)}`);
    }
    questions.push(currentQ);
  }

  return questions;
}
