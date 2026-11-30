import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Flag,
  Send,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  Shield,
  Loader2,
  BookmarkCheck,
  Check
} from 'lucide-react';
import { quizService } from '../services/api';

export const QuizAttempt = () => {
  const { quizId, attemptId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Map of questionId -> { selectedOption: number, markedForReview: boolean }
  const [userAnswers, setUserAnswers] = useState({});

  // Countdown timer state in seconds
  const [timeLeft, setTimeLeft] = useState(0);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const timerRef = useRef(null);

  // Load attempt data
  useEffect(() => {
    loadAttempt();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [attemptId]);

  const loadAttempt = async () => {
    setLoading(true);
    setError('');
    try {
      // If we received attemptData from modal state, use it initially
      let attemptData = location.state?.attemptData;

      if (!attemptData) {
        const res = await quizService.getAttempt(attemptId);
        if (res.data?.success) {
          attemptData = res.data.data;
        } else {
          setError(res.data?.message || 'Failed to load quiz attempt.');
          setLoading(false);
          return;
        }
      }

      if (attemptData.status === 'completed' || attemptData.status === 'expired') {
        navigate(`/quizzes/${quizId}/result/${attemptId}`, { replace: true });
        return;
      }

      setAttempt(attemptData);
      setQuestions(attemptData.questions || []);

      // Initialize answers map
      const initialMap = {};
      if (Array.isArray(attemptData.answers)) {
        attemptData.answers.forEach((ans) => {
          initialMap[ans.questionId.toString()] = {
            selectedOption: ans.selectedOption !== undefined ? ans.selectedOption : -1,
            markedForReview: !!ans.markedForReview,
          };
        });
      }
      setUserAnswers(initialMap);

      // Initialize countdown timer based on server expiresAt
      const expires = new Date(attemptData.expiresAt).getTime();
      const now = Date.now();
      const diffSecs = Math.max(0, Math.floor((expires - now) / 1000));
      setTimeLeft(diffSecs);

      startCountdown(expires);
    } catch (err) {
      console.error('Failed to load attempt:', err);
      setError('Unable to load quiz session. Please return to quizzes.');
    } finally {
      setLoading(false);
    }
  };

  const startCountdown = (expiresTimestamp) => {
    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      const now = Date.now();
      const remaining = Math.max(0, Math.floor((expiresTimestamp - now) / 1000));
      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(timerRef.current);
        handleAutoSubmitOnTimeout();
      }
    }, 1000);
  };

  const handleAutoSubmitOnTimeout = () => {
    alert('Time limit expired! Your answers are being automatically submitted.');
    submitQuizFinal();
  };

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const currentQuestion = questions[currentIndex] || null;
  const currentAnswer = currentQuestion
    ? userAnswers[currentQuestion._id.toString()] || { selectedOption: -1, markedForReview: false }
    : { selectedOption: -1, markedForReview: false };

  // Select an option
  const handleSelectOption = (optIndex) => {
    if (!currentQuestion) return;
    const qId = currentQuestion._id.toString();
    const updated = {
      ...currentAnswer,
      selectedOption: optIndex,
    };

    setUserAnswers((prev) => ({
      ...prev,
      [qId]: updated,
    }));

    // Persist answer in background to prevent loss
    quizService
      .saveAnswer(attemptId, {
        questionId: currentQuestion._id,
        selectedOption: optIndex,
        markedForReview: updated.markedForReview,
      })
      .catch((err) => console.warn('Background save err:', err));
  };

  // Toggle Mark for Review
  const handleToggleReview = () => {
    if (!currentQuestion) return;
    const qId = currentQuestion._id.toString();
    const updated = {
      ...currentAnswer,
      markedForReview: !currentAnswer.markedForReview,
    };

    setUserAnswers((prev) => ({
      ...prev,
      [qId]: updated,
    }));

    // Persist in background
    quizService
      .saveAnswer(attemptId, {
        questionId: currentQuestion._id,
        selectedOption: updated.selectedOption,
        markedForReview: updated.markedForReview,
      })
      .catch((err) => console.warn('Background save err:', err));
  };

  // Clear current selection
  const handleClearSelection = () => {
    if (!currentQuestion) return;
    const qId = currentQuestion._id.toString();
    const updated = {
      ...currentAnswer,
      selectedOption: -1,
    };

    setUserAnswers((prev) => ({
      ...prev,
      [qId]: updated,
    }));

    quizService
      .saveAnswer(attemptId, {
        questionId: currentQuestion._id,
        selectedOption: -1,
        markedForReview: updated.markedForReview,
      })
      .catch((err) => console.warn('Background save err:', err));
  };

  // Navigation handlers
  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  // Submission
  const submitQuizFinal = async () => {
    setSubmitting(true);
    if (timerRef.current) clearInterval(timerRef.current);

    try {
      const answersPayload = questions.map((q) => {
        const a = userAnswers[q._id.toString()];
        return {
          questionId: q._id,
          selectedOption: a ? a.selectedOption : -1,
          markedForReview: a ? a.markedForReview : false,
        };
      });

      const res = await quizService.submitAttempt(attemptId, { answers: answersPayload });
      if (res.data?.success) {
        navigate(`/quizzes/${quizId}/result/${attemptId}`, {
          replace: true,
          state: { resultData: res.data.data },
        });
      } else {
        alert(res.data?.message || 'Failed to submit quiz.');
        setSubmitting(false);
      }
    } catch (err) {
      console.error('Submission error:', err);
      alert(err.response?.data?.message || 'Submission failed. Please try again.');
      setSubmitting(false);
    }
  };

  // Summary counts
  const answeredCount = questions.filter(
    (q) => userAnswers[q._id.toString()]?.selectedOption !== -1 && userAnswers[q._id.toString()]?.selectedOption !== undefined
  ).length;
  const markedCount = questions.filter(
    (q) => userAnswers[q._id.toString()]?.markedForReview
  ).length;
  const unansweredCount = questions.length - answeredCount;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#11151D] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 text-[#A855F7] animate-spin mb-4" />
        <p className="font-mono text-xs uppercase tracking-wider text-text-secondary">
          Initializing Distraction-Free Quiz Engine...
        </p>
      </div>
    );
  }

  if (error || !currentQuestion) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <AlertTriangle className="w-12 h-12 text-red-400 mb-4" />
        <h2 className="text-xl font-mono font-bold uppercase text-white mb-2">Quiz Load Error</h2>
        <p className="text-xs text-text-secondary font-mono mb-6 max-w-md">{error}</p>
        <button
          onClick={() => navigate('/quizzes')}
          className="px-4 py-2 bg-[#A855F7] text-white font-mono text-xs uppercase font-bold"
        >
          Return to Quizzes
        </button>
      </div>
    );
  }

  const isTimeCritical = timeLeft < 120; // less than 2 minutes
  const isTimeWarning = timeLeft < 300; // less than 5 minutes

  return (
    <div className="min-h-screen bg-[#11151D] text-white flex flex-col">
      {/* 1. DISTRACTION-FREE TOP HEADER */}
      <header className="sticky top-0 z-40 bg-[#171C26] border-b border-white/10 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 bg-[#A855F7]" />
          <div>
            <div className="font-mono text-[10px] text-text-secondary uppercase tracking-wider">
              WEEK {attempt?.weekNumber || 1} • {attempt?.category || 'AWS QUIZ'}
            </div>
            <h1 className="font-mono text-sm sm:text-base font-bold text-white uppercase tracking-tight truncate max-w-xs sm:max-w-md">
              {attempt?.quizTitle || 'Weekly AWS Challenge'}
            </h1>
          </div>
        </div>

        {/* Server Countdown Timer */}
        <div className="flex items-center gap-3 sm:gap-6">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 border font-mono text-sm sm:text-base font-bold tracking-wider ${
              isTimeCritical
                ? 'bg-red-500/20 text-red-400 border-red-500/50 animate-pulse'
                : isTimeWarning
                ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                : 'bg-[#1B2230] text-white border-white/20'
            }`}
          >
            <Clock className={`w-4 h-4 ${isTimeCritical ? 'text-red-400' : 'text-[#A855F7]'}`} />
            <span>{formatTimer(timeLeft)}</span>
          </div>

          <button
            onClick={() => setShowSubmitModal(true)}
            className="px-4 py-2 bg-gradient-to-r from-[#A855F7] to-[#EC45E8] hover:opacity-90 text-white font-mono text-xs uppercase font-bold tracking-wider transition-opacity flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Submit Quiz</span>
            <span className="sm:hidden">Submit</span>
          </button>
        </div>
      </header>

      {/* 2. MAIN ATTEMPT WORKSPACE */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Question Area (8 cols) */}
        <main className="lg:col-span-8 flex flex-col justify-between bg-[#171C26] border border-white/15 p-5 sm:p-8 min-h-[540px]">
          <div>
            {/* Question Header Meta */}
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
              <div className="flex items-center gap-2 font-mono text-xs text-text-secondary uppercase">
                <span className="px-2.5 py-1 bg-[#1B2230] border border-white/15 text-white font-bold">
                  QUESTION {currentIndex + 1 < 10 ? `0${currentIndex + 1}` : currentIndex + 1} OF{' '}
                  {questions.length < 10 ? `0${questions.length}` : questions.length}
                </span>
                {currentAnswer.markedForReview && (
                  <span className="px-2 py-0.5 bg-[#EC45E8]/20 border border-[#EC45E8]/40 text-[#EC45E8] font-bold text-[10px]">
                    MARKED FOR REVIEW
                  </span>
                )}
              </div>

              {/* Toggle Review Bookmark */}
              <button
                type="button"
                onClick={handleToggleReview}
                className={`flex items-center gap-1.5 px-3 py-1 font-mono text-xs uppercase transition-colors border ${
                  currentAnswer.markedForReview
                    ? 'bg-[#EC45E8]/20 border-[#EC45E8] text-[#EC45E8]'
                    : 'bg-[#1B2230] border-white/15 text-text-secondary hover:text-white'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {currentAnswer.markedForReview ? 'Marked' : 'Mark for Review'}
                </span>
              </button>
            </div>

            {/* Question Text */}
            <h2 className="text-base sm:text-lg font-mono font-medium text-white leading-relaxed mb-8 select-none">
              {currentQuestion.questionText}
            </h2>

            {/* Options List */}
            <div className="space-y-3 select-none">
              {currentQuestion.options.map((optionText, optIdx) => {
                const isSelected = currentAnswer.selectedOption === optIdx;
                const optionLetter = String.fromCharCode(65 + optIdx); // A, B, C, D

                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => handleSelectOption(optIdx)}
                    className={`w-full text-left p-4 border transition-all flex items-start gap-4 ${
                      isSelected
                        ? 'bg-[#A855F7]/15 border-[#A855F7] text-white shadow-lg'
                        : 'bg-[#11151D] border-white/10 text-zinc-300 hover:border-white/30 hover:bg-[#1B2230]'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 shrink-0 flex items-center justify-center font-mono text-xs font-bold border transition-colors ${
                        isSelected
                          ? 'bg-[#A855F7] border-[#A855F7] text-white'
                          : 'bg-[#1B2230] border-white/20 text-text-secondary'
                      }`}
                    >
                      {isSelected ? <Check className="w-4 h-4" /> : optionLetter}
                    </div>

                    <div className="font-mono text-xs sm:text-sm leading-relaxed pt-1">
                      {optionText}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Row */}
          <div className="pt-8 border-t border-white/10 mt-8 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleClearSelection}
              disabled={currentAnswer.selectedOption === -1}
              className="font-mono text-xs uppercase text-text-secondary hover:text-white transition-colors disabled:opacity-30 disabled:hover:text-text-secondary"
            >
              Clear Choice
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="px-4 py-2 bg-[#1B2230] border border-white/15 text-white font-mono text-xs uppercase font-semibold disabled:opacity-40 hover:bg-[#242D3E] transition-colors flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-5 py-2 bg-[#A855F7] hover:bg-[#9333EA] text-white font-mono text-xs uppercase font-bold transition-colors flex items-center gap-1.5"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(true)}
                  className="px-5 py-2 bg-gradient-to-r from-[#A855F7] to-[#EC45E8] text-white font-mono text-xs uppercase font-bold transition-opacity hover:opacity-90 flex items-center gap-1.5"
                >
                  <span>Review & Finish</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </main>

        {/* Right Column: Question Palette & Navigation Grid (4 cols) */}
        <aside className="lg:col-span-4 bg-[#171C26] border border-white/15 p-5 sm:p-6">
          <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
              QUESTION PALETTE
            </h3>
            <span className="font-mono text-xs text-text-secondary">
              {answeredCount}/{questions.length} Answered
            </span>
          </div>

          {/* Question Grid Numbers */}
          <div className="grid grid-cols-5 gap-2.5 mb-6">
            {questions.map((q, idx) => {
              const a = userAnswers[q._id.toString()] || { selectedOption: -1, markedForReview: false };
              const isAnswered = a.selectedOption !== -1 && a.selectedOption !== undefined;
              const isMarked = a.markedForReview;
              const isCurrent = idx === currentIndex;

              let btnClass = 'bg-[#11151D] border-white/15 text-text-secondary'; // default unvisited
              if (isAnswered) {
                btnClass = 'bg-[#A855F7] border-[#A855F7] text-white font-bold';
              }
              if (isMarked) {
                btnClass = isAnswered
                  ? 'bg-[#A855F7] border-[#EC45E8] text-white ring-2 ring-[#EC45E8]'
                  : 'bg-[#11151D] border-[#EC45E8] text-[#EC45E8] font-bold';
              }
              if (isCurrent) {
                btnClass += ' ring-2 ring-white border-white scale-105';
              }

              return (
                <button
                  key={q._id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-10 flex items-center justify-center font-mono text-xs border transition-all ${btnClass}`}
                >
                  {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                </button>
              );
            })}
          </div>

          {/* Palette Legend */}
          <div className="space-y-2 pt-4 border-t border-white/10 font-mono text-xs text-text-secondary">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 bg-[#A855F7] border border-[#A855F7]" />
              <span>Answered ({answeredCount})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 bg-[#11151D] border border-white/15" />
              <span>Unanswered ({unansweredCount})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 bg-[#11151D] border-2 border-[#EC45E8]" />
              <span>Marked for Review ({markedCount})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 border-2 border-white bg-transparent" />
              <span>Current Question</span>
            </div>
          </div>

          {/* Participant Info Banner */}
          <div className="mt-6 p-3 bg-[#11151D] border border-white/10 font-mono text-[11px] text-text-secondary">
            <div className="text-white font-bold truncate">{attempt?.participantName}</div>
            <div className="text-text-secondary">Roll: {attempt?.rollNumber}</div>
          </div>
        </aside>
      </div>

      {/* 3. SUBMIT CONFIRMATION MODAL */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-[#11151D] border border-white/20 p-6 sm:p-8 shadow-2xl relative">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#A855F7] to-[#EC45E8]" />

            <h3 className="text-xl font-mono font-bold uppercase text-white mb-2">
              SUBMIT AWS QUIZ?
            </h3>
            <p className="text-xs text-text-secondary font-mono mb-6 leading-relaxed">
              Once you submit your answers, your attempt is final and your score will be computed on the server.
            </p>

            {/* Attempt Overview Card */}
            <div className="grid grid-cols-3 gap-2 p-3 bg-[#1B2230] border border-white/10 text-center font-mono text-xs mb-6">
              <div>
                <div className="text-[10px] text-text-secondary uppercase">Answered</div>
                <div className="font-bold text-emerald-400 text-sm">{answeredCount}</div>
              </div>
              <div>
                <div className="text-[10px] text-text-secondary uppercase">Unanswered</div>
                <div className="font-bold text-amber-400 text-sm">{unansweredCount}</div>
              </div>
              <div>
                <div className="text-[10px] text-text-secondary uppercase">Marked</div>
                <div className="font-bold text-[#EC45E8] text-sm">{markedCount}</div>
              </div>
            </div>

            {unansweredCount > 0 && (
              <div className="mb-6 p-3 bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs font-mono flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>You have {unansweredCount} unanswered questions remaining.</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                disabled={submitting}
                className="px-4 py-2 border border-white/20 font-mono text-xs uppercase tracking-wider text-text-secondary hover:text-white"
              >
                Return to Quiz
              </button>

              <button
                type="button"
                onClick={submitQuizFinal}
                disabled={submitting}
                className="px-5 py-2 bg-gradient-to-r from-[#A855F7] to-[#EC45E8] hover:opacity-90 text-white font-mono text-xs uppercase font-bold flex items-center gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Evaluating...</span>
                  </>
                ) : (
                  <>
                    <span>Confirm Submission</span>
                    <CheckCircle className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default QuizAttempt;
