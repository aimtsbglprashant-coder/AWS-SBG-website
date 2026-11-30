import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema({
  questionId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  selectedOption: {
    type: Number,
    default: -1, // -1 means unanswered
  },
  markedForReview: {
    type: Boolean,
    default: false,
  },
});

const quizAttemptSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: [true, 'Quiz ID is required'],
      index: true,
    },
    participantName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    rollNumber: {
      type: String,
      required: [true, 'College roll number is required'],
      trim: true,
    },
    normalizedRollNumber: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
    },
    normalizedEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    answers: [answerSchema],
    startedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    submittedAt: {
      type: Date,
    },
    score: {
      type: Number,
      default: 0,
    },
    correctCount: {
      type: Number,
      default: 0,
    },
    incorrectCount: {
      type: Number,
      default: 0,
    },
    unansweredCount: {
      type: Number,
      default: 0,
    },
    totalQuestions: {
      type: Number,
      default: 0,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    timeTaken: {
      type: Number, // in seconds
      default: 0,
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed', 'expired'],
      default: 'in_progress',
      index: true,
    },
    ipAddress: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index ensuring strictly ONE attempt per student roll number per quiz
quizAttemptSchema.index(
  { quiz: 1, normalizedRollNumber: 1 },
  { unique: true }
);

// Performance index for Live Leaderboard ranking
quizAttemptSchema.index({
  quiz: 1,
  status: 1,
  score: -1,
  timeTaken: 1,
  submittedAt: 1,
});

quizAttemptSchema.pre('validate', function (next) {
  if (this.email) {
    this.normalizedEmail = this.email.trim().toLowerCase();
  }
  if (this.rollNumber) {
    this.normalizedRollNumber = this.rollNumber.trim().toUpperCase();
  }
  next();
});

export const QuizAttempt = mongoose.model('QuizAttempt', quizAttemptSchema);
