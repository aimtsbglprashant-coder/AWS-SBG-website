import mongoose from 'mongoose';

const spellingFixSchema = new mongoose.Schema(
  {
    original: { type: String, trim: true, default: '' },
    corrected: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const quizDraftQuestionSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      default: null,
      index: true,
    },
    questionNumber: {
      type: Number,
      default: 0,
    },
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
    },
    options: {
      type: [String],
      required: true,
      validate: [
        (val) => val && val.length >= 2,
        'Question must have at least 2 options',
      ],
    },
    correctOption: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
    },
    explanation: {
      type: String,
      default: '',
      trim: true,
    },
    needsReview: {
      type: Boolean,
      default: false,
    },
    confidence: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    reviewReasons: {
      type: [String],
      default: [],
    },
    spellingFixes: {
      type: [spellingFixSchema],
      default: [],
    },
    parserEngine: {
      type: String,
      enum: ['gemini-hybrid', 'rule-fallback', 'manual'],
      default: 'rule-fallback',
    },
    sourceFileName: {
      type: String,
      default: '',
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
    },
  },
  {
    timestamps: true,
  }
);

export const QuizDraftQuestion = mongoose.model(
  'QuizDraftQuestion',
  quizDraftQuestionSchema
);