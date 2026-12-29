import { Quiz } from '../models/Quiz.js';
import { QuizAttempt } from '../models/QuizAttempt.js';
import { QuizDraftQuestion } from '../models/QuizDraftQuestion.js';
import { extractQuestionsFromPdf } from '../services/pdfQuizExtractor.js';
import mongoose from 'mongoose';
import { sendTabularExport } from '../utils/exportHelper.js';

/**
 * Mask roll number for participant privacy on public leaderboard
 * e.g. "2100520100045" -> "2100•••045"
 */
function maskRollNumber(rollNumber) {
  if (!rollNumber) return '••••';
  const str = String(rollNumber).trim();
  if (str.length <= 4) return str.slice(0, 1) + '••' + str.slice(-1);
  if (str.length <= 7) return str.slice(0, 2) + '•••' + str.slice(-2);
  return str.slice(0, 4) + '••••' + str.slice(-3);
}

/**
 * Strips correct answer and explanation from quiz questions
 */
function sanitizeQuestions(questions) {
  if (!questions) return [];
  return questions.map((q) => ({
    _id: q._id,
    questionText: q.questionText,
    options: q.options,
    order: q.order,
  }));
}

const GMAIL_REGEX = /^[a-z0-9._%+-]+@gmail\.com$/i;
const ROLL_NUMBER_REGEX = /^\d{13}$/;

export const quizController = {
  // ==========================================
  // PUBLIC CONTROLLER ACTIONS
  // ==========================================

  /**
   * Get all published quizzes (live, scheduled, completed, closed)
   * Also returns community challenge statistics
   */
  async getPublicQuizzes(req, res) {
    try {
      const now = new Date();

      const quizzes = await Quiz.find({
        status: { $in: ['live', 'scheduled', 'completed', 'closed'] },
      })
        .select('-questions.correctOption -questions.explanation')
        .sort({ weekNumber: -1, createdAt: -1 })
        .lean();

      // Dynamically compute status for scheduled quizzes that reached startAt
      const formattedQuizzes = quizzes.map((q) => {
        let currentStatus = q.status;
        if (q.status === 'scheduled' && q.startAt && new Date(q.startAt) <= now) {
          currentStatus = 'live';
        }
        if (q.status === 'live' && q.endAt && new Date(q.endAt) < now) {
          currentStatus = 'completed';
        }

        return {
          ...q,
          status: currentStatus,
          totalQuestions: q.questions ? q.questions.length : 0,
          maxScore: (q.questions ? q.questions.length : 0) * (q.scoring?.correctMarks || 1),
        };
      });

      // Overall stats
      const totalQuizzes = formattedQuizzes.length;
      const totalAttempts = await QuizAttempt.countDocuments({ status: 'completed' });
      const activeQuiz = formattedQuizzes.find((q) => q.status === 'live') || null;

      return res.status(200).json({
        success: true,
        data: {
          quizzes: formattedQuizzes,
          stats: {
            totalQuizzes,
            totalParticipants: totalAttempts,
            activeQuiz,
          },
        },
      });
    } catch (error) {
      console.error('getPublicQuizzes error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve quizzes. Please try again later.',
      });
    }
  },

  /**
   * Get a single quiz's public details by ID or slug
   */
  async getPublicQuizDetails(req, res) {
    try {
      const { idOrSlug } = req.params;
      const isObjectId = mongoose.Types.ObjectId.isValid(idOrSlug);

      const query = isObjectId ? { _id: idOrSlug } : { slug: idOrSlug };
      const quiz = await Quiz.findOne(query)
        .select('-questions.correctOption -questions.explanation')
        .lean();

      if (!quiz || quiz.status === 'draft') {
        return res.status(404).json({
          success: false,
          message: 'Quiz not found or is currently not published.',
        });
      }

      const totalAttempts = await QuizAttempt.countDocuments({
        quiz: quiz._id,
        status: 'completed',
      });

      return res.status(200).json({
        success: true,
        data: {
          ...quiz,
          totalQuestions: quiz.questions ? quiz.questions.length : 0,
          maxScore: (quiz.questions ? quiz.questions.length : 0) * (quiz.scoring?.correctMarks || 1),
          totalAttempts,
        },
      });
    } catch (error) {
      console.error('getPublicQuizDetails error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve quiz details.',
      });
    }
  },

  /**
   * Register a student and begin an attempt
   * Strictly enforces:
   * - No student accounts
   * - ONE attempt per student per quiz (quiz + normalizedRollNumber)
   * - Never send correct answers to the student
   */
  async registerAndStartAttempt(req, res) {
    try {
      const { quizId } = req.params;
      const { fullName, rollNumber, email } = req.body;

      if (!fullName || !rollNumber || !email) {
        return res.status(400).json({
          success: false,
          message: 'Full name, college roll number, and email address are required.',
        });
      }

      const trimmedName = fullName.trim();
      const normalizedRoll = rollNumber.trim().toUpperCase();
      const normalizedEmail = email.trim().toLowerCase();

      // Email format check
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid email address.',
        });
      }

      // Check quiz existence and live status
      const quiz = await Quiz.findById(quizId);
      if (!quiz) {
        return res.status(404).json({
          success: false,
          message: 'Quiz not found.',
        });
      }

      const now = new Date();
      let isLive = quiz.status === 'live';
      if (quiz.status === 'scheduled' && quiz.startAt && new Date(quiz.startAt) <= now) {
        isLive = true;
      }
      if (quiz.endAt && new Date(quiz.endAt) < now) {
        isLive = false;
      }

      if (!isLive) {
        return res.status(403).json({
          success: false,
          message: 'This quiz is not currently accepting attempts.',
        });
      }

      if (!quiz.questions || quiz.questions.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'This quiz does not have any questions configured yet.',
        });
      }

      // STRICT ONE-ATTEMPT + EMAIL/ROLL PAIRING CHECK
      const normalizedDigitsRoll = String(rollNumber).replace(/\D/g, '').trim();
      if (!GMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Please use a valid @gmail.com email address.',
        });
      }
      if (!ROLL_NUMBER_REGEX.test(normalizedDigitsRoll)) {
        return res.status(400).json({
          success: false,
          message: 'College roll number must be exactly 13 numeric digits.',
        });
      }

      const [attemptByRoll, attemptByEmail] = await Promise.all([
        QuizAttempt.findOne({ quiz: quiz._id, normalizedRollNumber: normalizedDigitsRoll }),
        QuizAttempt.findOne({ quiz: quiz._id, normalizedEmail }),
      ]);

      if (attemptByRoll && attemptByEmail && String(attemptByRoll._id) !== String(attemptByEmail._id)) {
        return res.status(409).json({
          success: false,
          message: 'This @gmail.com address and roll number belong to different quiz attempts.',
          attemptId: attemptByRoll._id,
          status: attemptByRoll.status,
          completed: attemptByRoll.status === 'completed',
        });
      }

      const existingAttempt = attemptByRoll || attemptByEmail;
      if (existingAttempt) {
        const isEmailMismatch = existingAttempt.normalizedEmail && existingAttempt.normalizedEmail !== normalizedEmail;
        const isRollMismatch = existingAttempt.normalizedRollNumber && existingAttempt.normalizedRollNumber !== normalizedDigitsRoll;
        return res.status(409).json({
          success: false,
          message: isEmailMismatch
            ? 'This roll number is already linked to a different @gmail.com address for this quiz.'
            : isRollMismatch
              ? 'This @gmail.com address is already linked to a different roll number for this quiz.'
              : 'You have already submitted this quiz. You cannot attempt it again.',
          attemptId: existingAttempt._id,
          status: existingAttempt.status,
          completed: existingAttempt.status === 'completed',
        });
      }

      // Calculate server-authoritative timestamps with 30s network grace period
      const durationMs = quiz.durationMinutes * 60 * 1000;
      const startedAt = new Date();
      const expiresAt = new Date(startedAt.getTime() + durationMs + 30000);

      // Initialize empty answers map
      const initialAnswers = quiz.questions.map((q) => ({
        questionId: q._id,
        selectedOption: -1,
        markedForReview: false,
      }));

      const newAttempt = new QuizAttempt({
        quiz: quiz._id,
        participantName: trimmedName,
        rollNumber: rollNumber.trim(),
        normalizedRollNumber: normalizedRoll,
        email: email.trim(),
        normalizedEmail: normalizedEmail,
        answers: initialAnswers,
        startedAt,
        expiresAt,
        totalQuestions: quiz.questions.length,
        status: 'in_progress',
        ipAddress: req.ip || req.headers['x-forwarded-for'] || '',
        userAgent: req.headers['user-agent'] || '',
      });

      await newAttempt.save();

      // Return sanitized questions (NO answer keys or explanations)
      return res.status(201).json({
        success: true,
        message: 'Quiz attempt started successfully.',
        data: {
          attemptId: newAttempt._id,
          quizId: quiz._id,
          quizTitle: quiz.title,
          weekNumber: quiz.weekNumber,
          category: quiz.category,
          durationMinutes: quiz.durationMinutes,
          startedAt: newAttempt.startedAt,
          expiresAt: newAttempt.expiresAt,
          serverTime: new Date(),
          questions: sanitizeQuestions(quiz.questions),
          answers: newAttempt.answers,
          participantName: newAttempt.participantName,
          rollNumber: newAttempt.rollNumber,
        },
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'You have already submitted this quiz. You cannot attempt it again.',
        });
      }
      console.error('registerAndStartAttempt error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to initiate quiz attempt. Please try again.',
      });
    }
  },

  /**
   * Resume / Retrieve active attempt session
   */
  async getAttempt(req, res) {
    try {
      const { attemptId } = req.params;

      const attempt = await QuizAttempt.findById(attemptId).populate('quiz');
      if (!attempt) {
        return res.status(404).json({
          success: false,
          message: 'Attempt not found.',
        });
      }

      const now = new Date();

      // Check if attempt time expired while in_progress
      if (attempt.status === 'in_progress' && now > new Date(attempt.expiresAt)) {
        attempt.status = 'expired';
        // Auto-evaluate current answers
        await quizController._evaluateAndFinalizeAttempt(attempt, attempt.quiz, now);
        return res.status(200).json({
          success: true,
          data: {
            attemptId: attempt._id,
            status: 'expired',
            message: 'Time has expired. Your attempt was automatically submitted.',
          },
        });
      }

      if (attempt.status === 'completed' || attempt.status === 'expired') {
        return res.status(200).json({
          success: true,
          data: {
            attemptId: attempt._id,
            status: attempt.status,
            completed: true,
            score: attempt.score,
            totalQuestions: attempt.totalQuestions,
            timeTaken: attempt.timeTaken,
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          attemptId: attempt._id,
          quizId: attempt.quiz._id,
          quizTitle: attempt.quiz.title,
          weekNumber: attempt.quiz.weekNumber,
          category: attempt.quiz.category,
          durationMinutes: attempt.quiz.durationMinutes,
          startedAt: attempt.startedAt,
          expiresAt: attempt.expiresAt,
          serverTime: now,
          questions: sanitizeQuestions(attempt.quiz.questions),
          answers: attempt.answers,
          participantName: attempt.participantName,
          status: attempt.status,
        },
      });
    } catch (error) {
      console.error('getAttempt error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to load attempt.',
      });
    }
  },

  /**
   * Save participant answer for a question in progress
   */
  async saveAttemptAnswer(req, res) {
    try {
      const { attemptId } = req.params;
      const { questionId, selectedOption, markedForReview } = req.body;

      const attempt = await QuizAttempt.findById(attemptId);
      if (!attempt) {
        return res.status(404).json({ success: false, message: 'Attempt not found.' });
      }

      if (attempt.status !== 'in_progress') {
        return res.status(400).json({
          success: false,
          message: 'This attempt is already submitted or closed.',
        });
      }

      const now = new Date();
      if (now > new Date(attempt.expiresAt)) {
        return res.status(400).json({
          success: false,
          message: 'Attempt time has expired.',
        });
      }

      // Update question answer in array
      const existingAnswer = attempt.answers.find(
        (a) => a.questionId.toString() === questionId.toString()
      );

      if (existingAnswer) {
        if (selectedOption !== undefined) existingAnswer.selectedOption = selectedOption;
        if (markedForReview !== undefined) existingAnswer.markedForReview = markedForReview;
      } else {
        attempt.answers.push({
          questionId,
          selectedOption: selectedOption !== undefined ? selectedOption : -1,
          markedForReview: !!markedForReview,
        });
      }

      await attempt.save();

      return res.status(200).json({
        success: true,
        message: 'Answer saved.',
      });
    } catch (error) {
      console.error('saveAttemptAnswer error:', error);
      return res.status(500).json({ success: false, message: 'Failed to save answer.' });
    }
  },

  /**
   * Submit attempt and perform server-side authoritative evaluation
   */
  async submitAttempt(req, res) {
    try {
      const { attemptId } = req.params;
      const { answers } = req.body;

      const attempt = await QuizAttempt.findById(attemptId).populate('quiz');
      if (!attempt) {
        return res.status(404).json({ success: false, message: 'Attempt not found.' });
      }

      if (attempt.status === 'completed') {
        return res.status(400).json({
          success: false,
          message: 'This attempt has already been submitted.',
        });
      }

      const now = new Date();
      // Allow slight grace window for network lag (30s)
      const maxAllowedTime = new Date(attempt.expiresAt.getTime() + 30000);
      if (now > maxAllowedTime) {
        attempt.status = 'expired';
      }

      // If client supplied latest answers array, merge with stored answers
      if (Array.isArray(answers)) {
        for (const item of answers) {
          const match = attempt.answers.find(
            (a) => a.questionId.toString() === item.questionId.toString()
          );
          if (match) {
            if (item.selectedOption !== undefined) match.selectedOption = item.selectedOption;
            if (item.markedForReview !== undefined) match.markedForReview = item.markedForReview;
          } else {
            attempt.answers.push({
              questionId: item.questionId,
              selectedOption: item.selectedOption !== undefined ? item.selectedOption : -1,
              markedForReview: !!item.markedForReview,
            });
          }
        }
      }

      await quizController._evaluateAndFinalizeAttempt(attempt, attempt.quiz, now);

      return res.status(200).json({
        success: true,
        message: 'Quiz submitted successfully.',
        data: {
          attemptId: attempt._id,
          quizId: attempt.quiz._id,
          score: attempt.score,
          correctCount: attempt.correctCount,
          incorrectCount: attempt.incorrectCount,
          unansweredCount: attempt.unansweredCount,
          totalQuestions: attempt.totalQuestions,
          percentage: attempt.percentage,
          timeTaken: attempt.timeTaken,
          submittedAt: attempt.submittedAt,
          status: attempt.status,
        },
      });
    } catch (error) {
      console.error('submitAttempt error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to submit quiz. Please try again.',
      });
    }
  },

  /**
   * Helper: evaluate questions against official key
   */
  async _evaluateAndFinalizeAttempt(attempt, quiz, now) {
    const questions = quiz.questions || [];
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;

    const correctMarks = quiz.scoring?.correctMarks || 1;
    const negativeMarks = quiz.scoring?.negativeMarks || 0;

    for (const q of questions) {
      const ans = attempt.answers.find(
        (a) => a.questionId.toString() === q._id.toString()
      );

      if (!ans || ans.selectedOption === -1 || ans.selectedOption === undefined) {
        unansweredCount++;
      } else if (ans.selectedOption === q.correctOption) {
        correctCount++;
      } else {
        incorrectCount++;
      }
    }

    const calculatedScore = Math.max(
      0,
      correctCount * correctMarks - incorrectCount * negativeMarks
    );
    const maxScore = questions.length * correctMarks;
    const percentage = maxScore > 0 ? Math.round((calculatedScore / maxScore) * 100) : 0;
    const timeTaken = Math.max(1, Math.round((now.getTime() - new Date(attempt.startedAt).getTime()) / 1000));

    attempt.score = calculatedScore;
    attempt.correctCount = correctCount;
    attempt.incorrectCount = incorrectCount;
    attempt.unansweredCount = unansweredCount;
    attempt.totalQuestions = questions.length;
    attempt.percentage = percentage;
    attempt.timeTaken = timeTaken;
    attempt.submittedAt = now;
    if (attempt.status !== 'expired') {
      attempt.status = 'completed';
    }

    await attempt.save();
  },

  /**
   * Get final scorecard for an attempt
   */
  async getAttemptResult(req, res) {
    try {
      const { attemptId } = req.params;

      const attempt = await QuizAttempt.findById(attemptId).populate('quiz');
      if (!attempt) {
        return res.status(404).json({ success: false, message: 'Result not found.' });
      }

      const quiz = attempt.quiz;
      const maxScore = (quiz.questions ? quiz.questions.length : 0) * (quiz.scoring?.correctMarks || 1);

      // Determine rank on leaderboard
      const higherCount = await QuizAttempt.countDocuments({
        quiz: quiz._id,
        status: { $in: ['completed', 'expired'] },
        $or: [
          { score: { $gt: attempt.score } },
          { score: attempt.score, timeTaken: { $lt: attempt.timeTaken } },
          { score: attempt.score, timeTaken: attempt.timeTaken, submittedAt: { $lt: attempt.submittedAt } },
        ],
      });
      const rank = higherCount + 1;
      const totalParticipants = await QuizAttempt.countDocuments({
        quiz: quiz._id,
        status: { $in: ['completed', 'expired'] },
      });

      // Include question breakdown with explanations if allowed
      let questionReview = null;
      if (quiz.answerReviewEnabled || quiz.status === 'completed' || quiz.status === 'closed') {
        questionReview = quiz.questions.map((q) => {
          const studentAns = attempt.answers.find(
            (a) => a.questionId.toString() === q._id.toString()
          );
          return {
            _id: q._id,
            questionText: q.questionText,
            options: q.options,
            correctOption: q.correctOption,
            selectedOption: studentAns ? studentAns.selectedOption : -1,
            isCorrect: studentAns ? studentAns.selectedOption === q.correctOption : false,
            explanation: q.explanation || '',
          };
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          attemptId: attempt._id,
          quizId: quiz._id,
          quizTitle: quiz.title,
          weekNumber: quiz.weekNumber,
          category: quiz.category,
          participantName: attempt.participantName,
          rollNumber: attempt.rollNumber,
          score: attempt.score,
          maxScore,
          correctCount: attempt.correctCount,
          incorrectCount: attempt.incorrectCount,
          unansweredCount: attempt.unansweredCount,
          totalQuestions: attempt.totalQuestions,
          percentage: attempt.percentage,
          timeTaken: attempt.timeTaken,
          submittedAt: attempt.submittedAt,
          rank,
          totalParticipants,
          status: attempt.status,
          answerReviewEnabled: quiz.answerReviewEnabled,
          questions: questionReview,
        },
      });
    } catch (error) {
      console.error('getAttemptResult error:', error);
      return res.status(500).json({ success: false, message: 'Failed to retrieve result.' });
    }
  },

  /**
   * Live Leaderboard
   * Ranking rules:
   * 1. Highest score first
   * 2. Shortest completion time first
   * 3. Earlier submission first
   */
  async getLeaderboard(req, res) {
    try {
      const { quizId } = req.params;

      const isObjectId = mongoose.Types.ObjectId.isValid(quizId);
      const quiz = await Quiz.findOne(isObjectId ? { _id: quizId } : { slug: quizId }).lean();

      if (!quiz) {
        return res.status(404).json({ success: false, message: 'Quiz not found.' });
      }

      const attempts = await QuizAttempt.find({
        quiz: quiz._id,
        status: { $in: ['completed', 'expired'] },
      })
        .sort({ score: -1, timeTaken: 1, submittedAt: 1 })
        .select('participantName rollNumber score correctCount totalQuestions percentage timeTaken submittedAt')
        .lean();

      const totalParticipants = attempts.length;
      const maxScore = (quiz.questions ? quiz.questions.length : 0) * (quiz.scoring?.correctMarks || 1);

      const ranked = attempts.map((item, index) => ({
        rank: index + 1,
        attemptId: item._id,
        participantName: item.participantName,
        maskedRollNumber: maskRollNumber(item.rollNumber),
        score: item.score,
        accuracy: item.percentage,
        timeTaken: item.timeTaken,
        submittedAt: item.submittedAt,
        totalQuestions: item.totalQuestions,
        correctCount: item.correctCount,
      }));

      const top3 = ranked.slice(0, 3);

      return res.status(200).json({
        success: true,
        data: {
          quiz: {
            _id: quiz._id,
            title: quiz.title,
            weekNumber: quiz.weekNumber,
            category: quiz.category,
            status: quiz.status,
            maxScore,
            totalQuestions: quiz.questions ? quiz.questions.length : 0,
          },
          totalParticipants,
          top3,
          leaderboard: ranked,
        },
      });
    } catch (error) {
      console.error('getLeaderboard error:', error);
      return res.status(500).json({ success: false, message: 'Failed to retrieve leaderboard.' });
    }
  },

  // ==========================================
  // ADMIN CMS CONTROLLER ACTIONS
  // ==========================================

  /**
   * Admin: Get all quizzes with full statistics
   */
  async getAdminQuizzes(req, res) {
    try {
      const quizzes = await Quiz.find()
        .sort({ weekNumber: -1, createdAt: -1 })
        .lean();

      // Aggregate attempt counts and scores
      const quizIds = quizzes.map((q) => q._id);
      const attemptStats = await QuizAttempt.aggregate([
        { $match: { quiz: { $in: quizIds }, status: { $in: ['completed', 'expired'] } } },
        {
          $group: {
            _id: '$quiz',
            totalAttempts: { $sum: 1 },
            avgScore: { $avg: '$score' },
          },
        },
      ]);

      const statsMap = new Map();
      attemptStats.forEach((s) => statsMap.set(s._id.toString(), s));

      const enrichedQuizzes = quizzes.map((q) => {
        const stat = statsMap.get(q._id.toString());
        return {
          ...q,
          totalQuestions: q.questions ? q.questions.length : 0,
          totalAttempts: stat ? stat.totalAttempts : 0,
          avgScore: stat ? Math.round(stat.avgScore * 10) / 10 : 0,
        };
      });

      const totalQuizzes = quizzes.length;
      const publishedQuizzes = quizzes.filter((q) => q.status === 'live' || q.status === 'completed').length;
      const totalParticipants = attemptStats.reduce((sum, s) => sum + s.totalAttempts, 0);

      return res.status(200).json({
        success: true,
        data: {
          quizzes: enrichedQuizzes,
          stats: {
            totalQuizzes,
            publishedQuizzes,
            totalParticipants,
          },
        },
      });
    } catch (error) {
      console.error('getAdminQuizzes error:', error);
      return res.status(500).json({ success: false, message: 'Failed to retrieve quizzes.' });
    }
  },

  /**
   * Admin: Create a new Quiz draft
   */
  async createQuiz(req, res) {
    try {
      const {
        title,
        weekNumber,
        category,
        difficulty,
        durationMinutes,
        description,
        scoring,
        startAt,
        endAt,
      } = req.body;

      if (!title || !weekNumber) {
        return res.status(400).json({
          success: false,
          message: 'Quiz title and week number are required.',
        });
      }

      const existing = await Quiz.findOne({ weekNumber: Number(weekNumber) });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: `A quiz for Week ${weekNumber} already exists (${existing.title}).`,
        });
      }

      const quiz = new Quiz({
        title: title.trim(),
        weekNumber: Number(weekNumber),
        category: category || 'AWS Cloud Fundamentals',
        difficulty: difficulty || 'Beginner',
        durationMinutes: Number(durationMinutes) || 15,
        description: description || '',
        scoring: {
          correctMarks: scoring?.correctMarks || 1,
          negativeMarks: scoring?.negativeMarks || 0,
        },
        startAt: startAt ? new Date(startAt) : null,
        endAt: endAt ? new Date(endAt) : null,
        status: 'draft',
        createdBy: req.admin?._id,
      });

      await quiz.save();

      return res.status(201).json({
        success: true,
        message: 'Quiz created successfully as draft.',
        data: quiz,
      });
    } catch (error) {
      console.error('createQuiz error:', error);
      return res.status(500).json({ success: false, message: 'Failed to create quiz.' });
    }
  },

  /**
   * Admin: Get quiz by ID with full questions and answers
   */
  async getAdminQuizById(req, res) {
    try {
      const { id } = req.params;
      const quiz = await Quiz.findById(id).lean();

      if (!quiz) {
        return res.status(404).json({ success: false, message: 'Quiz not found.' });
      }

      const totalAttempts = await QuizAttempt.countDocuments({
        quiz: quiz._id,
        status: { $in: ['completed', 'expired'] },
      });

      return res.status(200).json({
        success: true,
        data: {
          ...quiz,
          totalQuestions: quiz.questions ? quiz.questions.length : 0,
          totalAttempts,
        },
      });
    } catch (error) {
      console.error('getAdminQuizById error:', error);
      return res.status(500).json({ success: false, message: 'Failed to fetch quiz.' });
    }
  },

  /**
   * Admin: Update quiz settings and metadata
   */
  async updateQuiz(req, res) {
    try {
      const { id } = req.params;
      const {
        title,
        weekNumber,
        category,
        difficulty,
        durationMinutes,
        description,
        scoring,
        status,
        startAt,
        endAt,
        answerReviewEnabled,
        leaderboardVisibility,
      } = req.body;

      const quiz = await Quiz.findById(id);
      if (!quiz) {
        return res.status(404).json({ success: false, message: 'Quiz not found.' });
      }

      if (title) quiz.title = title.trim();
      if (weekNumber !== undefined) quiz.weekNumber = Number(weekNumber);
      if (category) quiz.category = category.trim();
      if (difficulty) quiz.difficulty = difficulty;
      if (durationMinutes !== undefined) quiz.durationMinutes = Number(durationMinutes);
      if (description !== undefined) quiz.description = description.trim();
      if (scoring) {
        if (scoring.correctMarks !== undefined) quiz.scoring.correctMarks = Number(scoring.correctMarks);
        if (scoring.negativeMarks !== undefined) quiz.scoring.negativeMarks = Number(scoring.negativeMarks);
      }
      if (status) quiz.status = status;
      if (startAt !== undefined) quiz.startAt = startAt ? new Date(startAt) : null;
      if (endAt !== undefined) quiz.endAt = endAt ? new Date(endAt) : null;
      if (answerReviewEnabled !== undefined) quiz.answerReviewEnabled = !!answerReviewEnabled;
      if (leaderboardVisibility !== undefined) quiz.leaderboardVisibility = !!leaderboardVisibility;

      await quiz.save();

      return res.status(200).json({
        success: true,
        message: 'Quiz updated successfully.',
        data: quiz,
      });
    } catch (error) {
      console.error('updateQuiz error:', error);
      return res.status(500).json({ success: false, message: 'Failed to update quiz.' });
    }
  },

  /**
   * Admin: Delete quiz and cascade cleanup
   */
  async deleteQuiz(req, res) {
    try {
      const { id } = req.params;
      const quiz = await Quiz.findByIdAndDelete(id);
      if (!quiz) {
        return res.status(404).json({ success: false, message: 'Quiz not found.' });
      }

      // Cleanup attempts and draft questions
      await QuizAttempt.deleteMany({ quiz: id });
      await QuizDraftQuestion.deleteMany({ quiz: id });

      return res.status(200).json({
        success: true,
        message: 'Quiz and associated records deleted successfully.',
      });
    } catch (error) {
      console.error('deleteQuiz error:', error);
      return res.status(500).json({ success: false, message: 'Failed to delete quiz.' });
    }
  },

  /**
   * Admin: Publish Quiz (set to live)
   */
  async publishQuiz(req, res) {
    try {
      const { id } = req.params;
      const quiz = await Quiz.findById(id);
      if (!quiz) {
        return res.status(404).json({ success: false, message: 'Quiz not found.' });
      }

      if (!quiz.questions || quiz.questions.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot publish a quiz with 0 questions. Add or import questions first.',
        });
      }

      quiz.status = 'live';
      quiz.publishedAt = new Date();
      await quiz.save();

      return res.status(200).json({
        success: true,
        message: 'Quiz is now LIVE!',
        data: quiz,
      });
    } catch (error) {
      console.error('publishQuiz error:', error);
      return res.status(500).json({ success: false, message: 'Failed to publish quiz.' });
    }
  },

  /**
   * Admin: Close Quiz
   */
  async closeQuiz(req, res) {
    try {
      const { id } = req.params;
      const quiz = await Quiz.findById(id);
      if (!quiz) {
        return res.status(404).json({ success: false, message: 'Quiz not found.' });
      }

      quiz.status = 'closed';
      await quiz.save();

      return res.status(200).json({
        success: true,
        message: 'Quiz has been closed.',
        data: quiz,
      });
    } catch (error) {
      console.error('closeQuiz error:', error);
      return res.status(500).json({ success: false, message: 'Failed to close quiz.' });
    }
  },

  /**
   * Admin: Add a manual question to Quiz
   */
  async addQuestion(req, res) {
    try {
      const { id } = req.params;
      const { questionText, options, correctOption, explanation } = req.body;

      if (!questionText || !options || options.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Question text and at least 2 options are required.',
        });
      }

      const quiz = await Quiz.findById(id);
      if (!quiz) {
        return res.status(404).json({ success: false, message: 'Quiz not found.' });
      }

      const newQuestion = {
        questionText: questionText.trim(),
        options: options.map((opt) => opt.trim()),
        correctOption: Number(correctOption) || 0,
        explanation: explanation ? explanation.trim() : '',
        order: quiz.questions.length,
      };

      quiz.questions.push(newQuestion);
      await quiz.save();

      return res.status(201).json({
        success: true,
        message: 'Question added successfully.',
        data: quiz.questions[quiz.questions.length - 1],
      });
    } catch (error) {
      console.error('addQuestion error:', error);
      return res.status(500).json({ success: false, message: 'Failed to add question.' });
    }
  },

  /**
   * Admin: Update question in a Quiz
   */
  async updateQuestion(req, res) {
    try {
      const { id, questionId } = req.params;
      const { questionText, options, correctOption, explanation } = req.body;

      const quiz = await Quiz.findById(id);
      if (!quiz) {
        return res.status(404).json({ success: false, message: 'Quiz not found.' });
      }

      const question = quiz.questions.id(questionId);
      if (!question) {
        return res.status(404).json({ success: false, message: 'Question not found.' });
      }

      if (questionText) question.questionText = questionText.trim();
      if (options && Array.isArray(options)) question.options = options.map((opt) => opt.trim());
      if (correctOption !== undefined) question.correctOption = Number(correctOption);
      if (explanation !== undefined) question.explanation = explanation.trim();

      await quiz.save();

      return res.status(200).json({
        success: true,
        message: 'Question updated successfully.',
        data: question,
      });
    } catch (error) {
      console.error('updateQuestion error:', error);
      return res.status(500).json({ success: false, message: 'Failed to update question.' });
    }
  },

  /**
   * Admin: Delete question from a Quiz
   */
  async deleteQuestion(req, res) {
    try {
      const { id, questionId } = req.params;

      const quiz = await Quiz.findById(id);
      if (!quiz) {
        return res.status(404).json({ success: false, message: 'Quiz not found.' });
      }

      quiz.questions = quiz.questions.filter((q) => q._id.toString() !== questionId.toString());
      await quiz.save();

      return res.status(200).json({
        success: true,
        message: 'Question deleted successfully.',
      });
    } catch (error) {
      console.error('deleteQuestion error:', error);
      return res.status(500).json({ success: false, message: 'Failed to delete question.' });
    }
  },

  /**
   * Admin: Upload PDF and extract questions into staging draft collection
   */
  async uploadPdfAndExtract(req, res) {
    try {
      const { id } = req.params; // quizId (optional or required)
      if (!req.file || !req.file.buffer) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid PDF file in the upload field.',
        });
      }

      const fileName = req.file.originalname || 'uploaded.pdf';
      const mimeType = req.file.mimetype || 'application/pdf';

      const result = await extractQuestionsFromPdf(req.file.buffer, {
        mimeType,
        fileName,
      });

      if (!Array.isArray(result.questions) || result.questions.length === 0) {
        return res.status(400).json({
          success: false,
          message:
            'Could not detect standard MCQ questions in the uploaded PDF. Please verify the format or enter questions manually.',
        });
      }

      const validQuizId = id && mongoose.Types.ObjectId.isValid(id) ? id : null;
      const engine = result.parserEngine || 'rule-fallback';

      // Store in QuizDraftQuestion collection with hybrid review & spelling metadata
      const draftsToInsert = result.questions.map((q, idx) => ({
        quiz: validQuizId,
        questionNumber: Number(q.questionNumber) || idx + 1,
        questionText: q.questionText,
        options: q.options,
        correctOption: typeof q.correctOption === 'number' ? q.correctOption : 0,
        explanation: q.explanation || '',
        needsReview: Boolean(q.needsReview),
        confidence: ['high', 'medium', 'low'].includes(q.confidence) ? q.confidence : 'medium',
        reviewReasons: Array.isArray(q.reviewReasons) ? q.reviewReasons : [],
        spellingFixes: Array.isArray(q.spellingFixes) ? q.spellingFixes : [],
        parserEngine: q.parserEngine || engine,
        sourceFileName: fileName,
        createdBy: req.admin?._id,
      }));

      const inserted = await QuizDraftQuestion.insertMany(draftsToInsert);

      return res.status(200).json({
        success: true,
        message: `Successfully extracted ${inserted.length} questions from PDF (${engine}). Please review and approve them.`,
        data: {
          totalExtracted: inserted.length,
          needsReviewCount: result.needsReviewCount ?? 0,
          parserEngine: engine,
          fallbackReason: result.fallbackReason || '',
          drafts: inserted,
        },
      });
    } catch (error) {
      console.error('uploadPdfAndExtract error:', error);
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to parse PDF questions.',
      });
    }
  },

  /**
   * Admin: Get staging draft questions
   */
  async getDraftQuestions(req, res) {
    try {
      const { id } = req.params;
      const query = id && mongoose.Types.ObjectId.isValid(id) ? { quiz: id } : {};

      const drafts = await QuizDraftQuestion.find(query).sort({ createdAt: -1 });

      return res.status(200).json({
        success: true,
        data: drafts,
      });
    } catch (error) {
      console.error('getDraftQuestions error:', error);
      return res.status(500).json({ success: false, message: 'Failed to retrieve drafts.' });
    }
  },

  /**
   * Admin: Approve and push draft questions into Quiz
   */
  async approveDraftQuestions(req, res) {
    try {
      const { id } = req.params; // quizId
      const { draftIds, questions: editedQuestions } = req.body;

      const quiz = await Quiz.findById(id);
      if (!quiz) {
        return res.status(404).json({ success: false, message: 'Quiz not found.' });
      }

      let questionsToAdd = [];

      if (Array.isArray(editedQuestions) && editedQuestions.length > 0) {
        questionsToAdd = editedQuestions.map((q, idx) => ({
          questionText: q.questionText.trim(),
          options: q.options.map((opt) => opt.trim()),
          correctOption: Number(q.correctOption) || 0,
          explanation: q.explanation ? q.explanation.trim() : '',
          order: quiz.questions.length + idx,
        }));
      } else if (Array.isArray(draftIds) && draftIds.length > 0) {
        const drafts = await QuizDraftQuestion.find({ _id: { $in: draftIds } });
        questionsToAdd = drafts.map((d, idx) => ({
          questionText: d.questionText,
          options: d.options,
          correctOption: d.correctOption,
          explanation: d.explanation,
          order: quiz.questions.length + idx,
        }));
      } else {
        return res.status(400).json({
          success: false,
          message: 'No draft questions provided to approve.',
        });
      }

      quiz.questions.push(...questionsToAdd);
      await quiz.save();

      // Clean up drafts that were approved
      if (Array.isArray(draftIds) && draftIds.length > 0) {
        await QuizDraftQuestion.deleteMany({ _id: { $in: draftIds } });
      }

      return res.status(200).json({
        success: true,
        message: `Approved and added ${questionsToAdd.length} questions to ${quiz.title}.`,
        data: {
          totalQuestions: quiz.questions.length,
          quiz,
        },
      });
    } catch (error) {
      console.error('approveDraftQuestions error:', error);
      return res.status(500).json({ success: false, message: 'Failed to approve questions.' });
    }
  },

  /**
   * Admin: Get all participants for a quiz
   */
  async getQuizParticipants(req, res) {
    try {
      const { id } = req.params;

      const attempts = await QuizAttempt.find({ quiz: id })
        .sort({ score: -1, timeTaken: 1, submittedAt: 1 })
        .lean();

      return res.status(200).json({
        success: true,
        data: attempts,
      });
    } catch (error) {
      console.error('getQuizParticipants error:', error);
      return res.status(500).json({ success: false, message: 'Failed to retrieve participants.' });
    }
  },

  /**
   * Admin: Export leaderboard and participant results to CSV or Excel (.xlsx)
   */
  async exportLeaderboardCsv(req, res) {
    try {
      const { id } = req.params;

      const quiz = await Quiz.findById(id).lean();
      if (!quiz) {
        return res.status(404).json({ success: false, message: 'Quiz not found.' });
      }

      const attempts = await QuizAttempt.find({
        quiz: id,
        status: { $in: ['completed', 'expired'] },
      })
        .sort({ score: -1, timeTaken: 1, submittedAt: 1 })
        .lean();

      const maxScore = (quiz.questions ? quiz.questions.length : 0) * (quiz.scoring?.correctMarks || 1);

      return await sendTabularExport(req, res, {
        baseFilename: `aws_quiz_week_${quiz.weekNumber}_results`,
        sheetName: `Week ${quiz.weekNumber} Results`,
        headers: [
          'Rank',
          'Participant Name',
          'Roll Number',
          'Email',
          'Score',
          'Max Score',
          'Accuracy %',
          'Correct',
          'Incorrect',
          'Unanswered',
          'Time Taken (s)',
          'Status',
          'Submission Date',
        ],
        rows: attempts.map((a, idx) => [
          idx + 1,
          a.participantName ?? '',
          a.rollNumber ?? '',
          a.email ?? '',
          a.score,
          maxScore,
          a.percentage != null ? `${a.percentage}%` : '',
          a.correctCount,
          a.incorrectCount,
          a.unansweredCount,
          a.timeTaken,
          a.status ?? '',
          a.submittedAt ? new Date(a.submittedAt).toISOString() : '',
        ]),
        textCols: [2],
      });
    } catch (error) {
      console.error('exportLeaderboardCsv error:', error);
      return res.status(500).json({ success: false, message: 'Failed to export results.' });
    }
  },
};