import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Trophy,
  Award,
  CheckCircle,
  XCircle,
  HelpCircle,
  Clock,
  ArrowRight,
  RotateCcw,
  ShieldCheck,
  Check,
  X,
  FileText,
  AlertCircle
} from 'lucide-react';
import { quizService } from '../services/api';

export const QuizResult = () => {
  const { quizId, attemptId } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchResult();
  }, [attemptId]);

  const fetchResult = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await quizService.getAttemptResult(attemptId);
      if (res.data?.success) {
        setResult(res.data.data);
      } else {
        setError(res.data?.message || 'Could not load quiz result.');
      }
    } catch (err) {
      console.error('Error fetching result:', err);
      setError('Unable to load scorecard. Please check connection.');
    } finally {
      setLoading(false);
    }
  };

  const formatSeconds = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    if (m === 0) return `${s}s`;
    return `${m}m ${s}s`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#171C26] flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-2 border-white/20 border-t-[#A855F7] rounded-full animate-spin mb-4" />
        <p className="font-mono text-xs uppercase tracking-wider text-text-secondary">
          Computing Official Scorecard...
        </p>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center bg-[#171C26]">
        <AlertCircle className="w-12 h-12 text-red-400 mb-4" />
        <h2 className="text-xl font-mono font-bold uppercase text-white mb-2">Scorecard Error</h2>
        <p className="text-xs text-text-secondary font-mono mb-6 max-w-md">{error}</p>
        <Link
          to="/quizzes"
          className="px-5 py-2.5 bg-[#A855F7] text-white font-mono text-xs uppercase font-bold"
        >
          Return to Quizzes
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#171C26] text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* 1. TOP RESULT CARD */}
        <div className="relative bg-[#11151D] border border-white/20 p-6 sm:p-10 shadow-2xl overflow-hidden mb-8">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#A855F7] via-[#EC45E8] to-[#FF9800]" />

          {/* Subheader badge */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#1B2230] border border-white/10 font-mono text-xs uppercase tracking-wider text-[#A855F7]">
              <span>WEEK {result.weekNumber}</span>
              <span>•</span>
              <span>OFFICIAL SCORECARD</span>
            </div>

            <div className="flex items-center gap-1.5 font-mono text-xs text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Verified Single Attempt</span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-mono font-bold text-white uppercase tracking-tight mb-2">
            {result.quizTitle}
          </h1>
          <p className="font-mono text-xs text-text-secondary mb-8">
            Candidate: <span className="text-white font-bold">{result.participantName}</span> • Roll:{' '}
            <span className="text-white font-bold">{result.rollNumber}</span>
          </p>

          {/* Primary Score & Rank Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 bg-[#171C26] border border-white/10 mb-8 text-center sm:text-left">
            <div className="sm:border-r border-white/10 sm:pr-4">
              <div className="text-text-secondary font-mono text-xs uppercase mb-1">Total Score</div>
              <div className="text-3xl sm:text-4xl font-mono font-bold text-gradient">
                {result.score} <span className="text-lg text-text-secondary">/ {result.maxScore}</span>
              </div>
            </div>

            <div className="sm:border-r border-white/10 sm:pr-4">
              <div className="text-text-secondary font-mono text-xs uppercase mb-1">Accuracy</div>
              <div className="text-3xl sm:text-4xl font-mono font-bold text-white">
                {result.percentage}%
              </div>
            </div>

            <div>
              <div className="text-text-secondary font-mono text-xs uppercase mb-1">Leaderboard Rank</div>
              <div className="text-3xl sm:text-4xl font-mono font-bold text-[#FF9800] flex items-center justify-center sm:justify-start gap-2">
                <Trophy className="w-6 h-6 text-[#FF9800]" />
                <span>#{result.rank || 1}</span>
                <span className="text-xs text-text-secondary font-normal">
                  of {result.totalParticipants || 1}
                </span>
              </div>
            </div>
          </div>

          {/* Detailed Breakdown Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            <div className="p-3.5 bg-[#1B2230] border border-emerald-500/30">
              <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-xs uppercase mb-1">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Correct</span>
              </div>
              <div className="text-xl font-mono font-bold text-white">{result.correctCount}</div>
            </div>

            <div className="p-3.5 bg-[#1B2230] border border-rose-500/30">
              <div className="flex items-center gap-1.5 text-rose-400 font-mono text-xs uppercase mb-1">
                <XCircle className="w-3.5 h-3.5" />
                <span>Incorrect</span>
              </div>
              <div className="text-xl font-mono font-bold text-white">{result.incorrectCount}</div>
            </div>

            <div className="p-3.5 bg-[#1B2230] border border-white/10">
              <div className="flex items-center gap-1.5 text-text-secondary font-mono text-xs uppercase mb-1">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Unanswered</span>
              </div>
              <div className="text-xl font-mono font-bold text-white">{result.unansweredCount}</div>
            </div>

            <div className="p-3.5 bg-[#1B2230] border border-white/10">
              <div className="flex items-center gap-1.5 text-[#FF9800] font-mono text-xs uppercase mb-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Time Taken</span>
              </div>
              <div className="text-xl font-mono font-bold text-white">
                {formatSeconds(result.timeTaken || 0)}
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <Link
              to={`/quizzes/${quizId}/leaderboard`}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-[#A855F7] to-[#EC45E8] hover:opacity-90 text-white font-mono text-xs uppercase font-bold tracking-wider transition-opacity flex items-center justify-center gap-2"
            >
              <Trophy className="w-4 h-4 text-[#FF9800]" />
              <span>View Live Leaderboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/quizzes"
              className="w-full sm:w-auto px-5 py-3 bg-[#1B2230] hover:bg-[#232B3C] border border-white/20 text-white font-mono text-xs uppercase font-semibold tracking-wider transition-colors text-center"
            >
              Browse Quizzes
            </Link>
          </div>
        </div>

        {/* 2. QUESTION REVIEW SECTION (IF PERMITTED BY ADMIN) */}
        {result.questions && result.questions.length > 0 ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="font-mono text-lg font-bold uppercase text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#A855F7]" />
                <span>QUESTION SOLUTIONS & ARCHITECTURAL EXPLANATIONS</span>
              </h3>
            </div>

            {result.questions.map((q, idx) => {
              const isCorrect = q.isCorrect;
              const isUnanswered = q.selectedOption === -1;

              return (
                <div
                  key={q._id || idx}
                  className={`p-6 bg-[#11151D] border ${
                    isCorrect
                      ? 'border-emerald-500/40'
                      : isUnanswered
                      ? 'border-white/15'
                      : 'border-rose-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-xs font-bold text-text-secondary uppercase">
                      QUESTION {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                    </span>

                    {isCorrect && (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-mono text-xs font-bold">
                        <Check className="w-4 h-4" /> Correct (+1)
                      </span>
                    )}
                    {!isCorrect && !isUnanswered && (
                      <span className="inline-flex items-center gap-1 text-rose-400 font-mono text-xs font-bold">
                        <X className="w-4 h-4" /> Incorrect (0)
                      </span>
                    )}
                    {isUnanswered && (
                      <span className="text-zinc-400 font-mono text-xs">Unanswered (0)</span>
                    )}
                  </div>

                  <p className="font-mono text-sm sm:text-base text-white mb-4 leading-relaxed">
                    {q.questionText}
                  </p>

                  <div className="space-y-2 mb-4">
                    {q.options.map((opt, oIdx) => {
                      const isCandidatePick = q.selectedOption === oIdx;
                      const isCorrectAnswer = q.correctOption === oIdx;

                      let optStyle = 'bg-[#171C26] border-white/10 text-zinc-300';
                      if (isCorrectAnswer) {
                        optStyle = 'bg-emerald-950/30 border-emerald-500 text-emerald-200 font-semibold';
                      } else if (isCandidatePick && !isCorrectAnswer) {
                        optStyle = 'bg-rose-950/30 border-rose-500 text-rose-200';
                      }

                      return (
                        <div
                          key={oIdx}
                          className={`p-3 border font-mono text-xs sm:text-sm flex items-center justify-between gap-2 ${optStyle}`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-bold w-5">{String.fromCharCode(65 + oIdx)}.</span>
                            <span>{opt}</span>
                          </div>

                          <div className="font-mono text-xs">
                            {isCorrectAnswer && (
                              <span className="text-emerald-400 font-bold uppercase">Correct Answer</span>
                            )}
                            {isCandidatePick && !isCorrectAnswer && (
                              <span className="text-rose-400 font-bold uppercase">Your Choice</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <div className="p-3.5 bg-[#1B2230] border-l-2 border-[#A855F7] text-xs font-mono text-zinc-300 leading-relaxed">
                      <span className="text-[#A855F7] font-bold block mb-1">AWS ARCHITECTURAL EXPLANATION:</span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-6 bg-[#11151D] border border-white/15 text-center font-mono">
            <HelpCircle className="w-8 h-8 text-[#A855F7] mx-auto mb-2" />
            <p className="text-xs uppercase text-text-secondary max-w-md mx-auto">
              Answer explanations and solution breakdowns are kept private during active competition to preserve academic integrity. The community admin will release solutions upon challenge completion.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
export default QuizResult;
