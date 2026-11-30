import mongoose from 'mongoose';
import slugify from 'slugify';

const questionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true,
  },
  options: {
    type: [String],
    validate: [
      (val) => val && val.length >= 2,
      'A question must have at least 2 options',
    ],
    required: true,
  },
  correctOption: {
    type: Number,
    required: [true, 'Correct option index is required'],
    min: 0,
    max: 10,
  },
  explanation: {
    type: String,
    default: '',
    trim: true,
  },
  order: {
    type: Number,
    default: 0,
  },
});

const quizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Quiz title is required'],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    weekNumber: {
      type: Number,
      required: [true, 'Week number is required'],
      min: 1,
      index: true,
    },
    category: {
      type: String,
      default: 'AWS Cloud Fundamentals',
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    durationMinutes: {
      type: Number,
      required: [true, 'Duration is required'],
      default: 15,
      min: 1,
      max: 180,
    },
    questions: [questionSchema],
    status: {
      type: String,
      enum: ['draft', 'scheduled', 'live', 'completed', 'closed'],
      default: 'draft',
      index: true,
    },
    startAt: {
      type: Date,
    },
    endAt: {
      type: Date,
    },
    scoring: {
      correctMarks: {
        type: Number,
        default: 1,
        min: 0.1,
      },
      negativeMarks: {
        type: Number,
        default: 0,
        min: 0,
      },
    },
    resultVisibility: {
      type: Boolean,
      default: true,
    },
    answerReviewEnabled: {
      type: Boolean,
      default: false,
    },
    leaderboardVisibility: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
    },
    publishedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

quizSchema.pre('save', function (next) {
  if (this.isModified('title') || !this.slug) {
    const baseSlug = slugify(`week-${this.weekNumber}-${this.title}`, {
      lower: true,
      strict: true,
    });
    this.slug = baseSlug || `quiz-${this._id}`;
  }
  next();
});

quizSchema.virtual('totalQuestions').get(function () {
  return this.questions ? this.questions.length : 0;
});

quizSchema.virtual('maxScore').get(function () {
  const marks = this.scoring?.correctMarks || 1;
  return (this.questions ? this.questions.length : 0) * marks;
});

quizSchema.set('toJSON', { virtuals: true });
quizSchema.set('toObject', { virtuals: true });

export const Quiz = mongoose.model('Quiz', quizSchema);
