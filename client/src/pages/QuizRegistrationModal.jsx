import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, ArrowRight, AlertCircle, ShieldAlert, CheckCircle2, User, Hash, Mail, Clock } from 'lucide-react';
import { quizService } from '../services/api';

export const QuizRegistrationModal = ({ quiz, isOpen, onClose }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    rollNumber: '',
    email: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [duplicateAttempt, setDuplicateAttempt] = useState(null);

  if (!isOpen || !quiz) return null;

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    setError('');
    setDuplicateAttempt(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.rollNumber.trim() || !formData.email.trim()) {
      setError('Please provide your full name, college roll number, and email.');
      return;
    }

    setSubmitting(true);
    setError('');
    setDuplicateAttempt(null);

    try {
      const response = await quizService.startAttempt(quiz._id, formData);
      if (response.data?.success && response.data?.data?.attemptId) {
        onClose();
        navigate(`/quizzes/${quiz._id}/attempt/${response.data.data.attemptId}`, {
          state: { attemptData: response.data.data },
        });
      } else {
        setError(response.data?.message || 'Could not start quiz attempt.');
      }
    } catch (err) {
      if (err.response?.status === 409) {
        setDuplicateAttempt(err.response.data);
      } else {
        setError(err.response?.data?.message || 'Failed to start quiz. Please verify your details.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-[#11151D] border border-white/20 rounded-none shadow-2xl p-6 sm:p-8 overflow-hidden">
        {/* Subtle decorative grid header */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#A855F7] via-[#EC45E8] to-[#FF9800]"></div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-text-secondary hover:text-white transition-colors p-1"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#1B2230] border border-white/10 font-mono text-xs uppercase tracking-wider text-[#A855F7] mb-2">
            <span>WEEK {quiz.weekNumber}</span>
            <span>•</span>
            <span>{quiz.category || 'AWS CHALLENGE'}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-mono font-bold text-white uppercase tracking-tight">
            {quiz.title}
          </h2>
          <div className="flex items-center gap-4 text-xs font-mono text-text-secondary mt-2">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#FF9800]" />
              {quiz.durationMinutes} Minutes
            </span>
            <span>•</span>
            <span>{quiz.totalQuestions || (quiz.questions ? quiz.questions.length : 0)} Questions</span>
            <span>•</span>
            <span className="text-emerald-400 font-semibold">{quiz.difficulty || 'All Levels'}</span>
          </div>
        </div>

        {/* Duplicate Attempt Warning Callout */}
        {duplicateAttempt ? (
          <div className="p-4 bg-[#1B2230] border border-amber-500/40 text-amber-200 mb-6">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-wide text-amber-400 mb-1">
                  Single Attempt Enforced
                </p>
                <p className="text-xs leading-relaxed text-amber-200/90 mb-3">
                  {duplicateAttempt.message ||
                    'You have already submitted this quiz with this roll number. Students are granted strictly one attempt per weekly challenge.'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {duplicateAttempt.attemptId && (
                    <button
                      onClick={() => {
                        onClose();
                        navigate(`/quizzes/${quiz._id}/result/${duplicateAttempt.attemptId}`);
                      }}
                      className="px-3 py-1.5 bg-[#A855F7] hover:bg-[#9333EA] text-white font-mono text-xs uppercase font-bold tracking-wider transition-colors inline-flex items-center gap-1.5"
                    >
                      View Your Scorecard
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => {
                      onClose();
                      navigate(`/quizzes/${quiz._id}/leaderboard`);
                    }}
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white font-mono text-xs uppercase font-bold tracking-wider transition-colors"
                  >
                    View Leaderboard
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3.5 bg-[#1B2230]/60 border border-white/10 text-xs text-text-secondary font-mono mb-6 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#A855F7] shrink-0 mt-0.5" />
            <span>
              No student login or account creation needed. Please verify your official College Roll Number as results and certificates are linked to it.
            </span>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 bg-red-950/40 border border-red-500/40 text-red-200 text-xs font-mono flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-text-secondary mb-1.5">
              Full Name (As for Certificate) *
            </label>
            <div className="relative">
              <User className="absolute left-3 top-3 w-4 h-4 text-text-secondary" />
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="e.g. Aditya Srivastava"
                className="w-full bg-[#1B2230] border border-white/20 text-white text-sm pl-9 pr-3 py-2.5 focus:border-[#A855F7] focus:outline-none font-mono"
                required
                disabled={submitting}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-text-secondary mb-1.5">
              College Roll Number *
            </label>
            <div className="relative">
              <Hash className="absolute left-3 top-3 w-4 h-4 text-text-secondary" />
              <input
                type="text"
                name="rollNumber"
                value={formData.rollNumber}
                onChange={handleChange}
                placeholder="e.g. 2100520100045"
                className="w-full bg-[#1B2230] border border-white/20 text-white text-sm pl-9 pr-3 py-2.5 focus:border-[#A855F7] focus:outline-none font-mono uppercase"
                required
                disabled={submitting}
              />
            </div>
            <p className="text-[10px] text-text-secondary font-mono mt-1">
              Used to enforce 1 attempt per student and verify identity.
            </p>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-text-secondary mb-1.5">
              Email Address *
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-4 h-4 text-text-secondary" />
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="e.g. aditya@aimt.edu.in"
                className="w-full bg-[#1B2230] border border-white/20 text-white text-sm pl-9 pr-3 py-2.5 focus:border-[#A855F7] focus:outline-none font-mono"
                required
                disabled={submitting}
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 border border-white/20 font-mono text-xs uppercase tracking-wider text-text-secondary hover:text-white hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-gradient-to-r from-[#A855F7] to-[#EC45E8] hover:opacity-90 text-white font-mono text-xs uppercase font-bold tracking-wider transition-opacity flex items-center gap-2 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Preparing Engine...</span>
                </>
              ) : (
                <>
                  <span>Begin Quiz</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
