import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Trophy,
  Clock,
  HelpCircle,
  Award,
  ArrowRight,
  Flame,
  Calendar,
  Sparkles,
  Search,
  CheckCircle2,
  Users,
  ChevronRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { quizService } from '../services/api';
import { QuizRegistrationModal } from './QuizRegistrationModal';

export const Quizzes = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [stats, setStats] = useState({
    totalQuizzes: 0,
    totalParticipants: 0,
    activeQuiz: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, live, upcoming, completed
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedQuizForModal, setSelectedQuizForModal] = useState(null);

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await quizService.getPublicQuizzes();
      if (res.data?.success) {
        setQuizzes(res.data.data.quizzes || []);
        setStats(
          res.data.data.stats || {
            totalQuizzes: 0,
            totalParticipants: 0,
            activeQuiz: null,
          }
        );
      }
    } catch (err) {
      console.error('Failed to load quizzes:', err);
      setError('Unable to load quiz challenges right now. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  const filteredQuizzes = quizzes.filter((q) => {
    if (filter === 'live' && q.status !== 'live') return false;
    if (filter === 'upcoming' && q.status !== 'scheduled') return false;
    if (filter === 'completed' && q.status !== 'completed' && q.status !== 'closed') return false;

    if (searchQuery.trim()) {
      const qText = searchQuery.toLowerCase();
      const matchTitle = (q.title || '').toLowerCase().includes(qText);
      const matchCategory = (q.category || '').toLowerCase().includes(qText);
      const matchWeek = `week ${q.weekNumber}`.includes(qText);
      return matchTitle || matchCategory || matchWeek;
    }
    return true;
  });

  const activeQuiz = stats.activeQuiz || quizzes.find((q) => q.status === 'live');

  return (
    <div className="min-h-screen bg-[#171C26] text-white">
      {/* 1. HERO SECTION */}
      <section className="relative pt-12 pb-16 px-4 sm:px-6 lg:px-8 border-b border-white/10 overflow-hidden bg-grid-pattern">
        {/* Glow backdrop decorations */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-[#A855F7]/10 blur-[120px] pointer-events-none rounded-full" />
        <div className="absolute top-10 right-10 w-72 h-72 bg-[#EC45E8]/10 blur-[100px] pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          {/* Header pill */}
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 bg-[#1B2230] border border-white/20 font-sans text-xs font-medium text-[#A855F7] mb-6">
            <Flame className="w-3.5 h-3.5 text-[#FF9800] animate-pulse" />
            <span>AWS SBG weekly challenge series</span>
            <span>•</span>
            <span className="text-white font-semibold">AIMT chapter</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight text-white leading-tight">
                Test your <span className="text-gradient">AWS knowledge.</span>
              </h1>
              <p className="mt-4 text-base sm:text-lg text-text-secondary max-w-2xl font-sans leading-relaxed">
                Learn AWS. Challenge yourself. Compete with your community. Every week, solve real-world architectural and Cloud Practitioner scenarios, climb the live community leaderboard, and validate your cloud skills.
              </p>

              {/* Community Metrics Banner */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mt-8 max-w-xl">
                <div className="p-3.5 sm:p-4 bg-white dark:bg-[#11151D]/90 border border-slate-200 dark:border-white/15 shadow-xs min-w-0">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-text-secondary font-sans text-xs font-medium mb-1">
                    <Award className="w-3.5 h-3.5 text-[#A855F7] shrink-0" />
                    <span className="truncate">Total quizzes</span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white">
                    {stats.totalQuizzes || quizzes.length}
                  </div>
                </div>

                <div className="p-3.5 sm:p-4 bg-white dark:bg-[#11151D]/90 border border-slate-200 dark:border-white/15 shadow-xs min-w-0">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-text-secondary font-sans text-xs font-medium mb-1">
                    <Users className="w-3.5 h-3.5 text-[#EC45E8] shrink-0" />
                    <span className="truncate">Attempts</span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white">
                    {stats.totalParticipants}
                  </div>
                </div>

                <div className="col-span-2 sm:col-span-1 p-3.5 sm:p-4 bg-white dark:bg-[#11151D]/90 border border-slate-200 dark:border-white/15 shadow-xs flex sm:flex-col items-center sm:items-start justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-text-secondary font-sans text-xs font-medium sm:mb-1">
                    <Trophy className="w-3.5 h-3.5 text-[#FF9800] shrink-0" />
                    <span className="whitespace-nowrap">Active now</span>
                  </div>
                  <div
                    className={`font-display font-bold text-[#FF9800] ${
                      activeQuiz ? 'text-xl sm:text-3xl' : 'text-base sm:text-xl whitespace-nowrap'
                    }`}
                  >
                    {activeQuiz ? `Week 0${activeQuiz.weekNumber}` : 'Coming soon'}
                  </div>
                </div>
              </div>
            </div>

            {/* Featured Active Challenge Spotlight Card */}
            <div className="lg:col-span-5">
              {activeQuiz ? (
                <div className="relative p-6 sm:p-7 bg-[#11151D] border-2 border-[#A855F7]/40 shadow-2xl overflow-hidden group hover:border-[#A855F7] transition-all">
                  <div className="absolute top-0 right-0 px-3 py-1 bg-emerald-500/20 border-b border-l border-emerald-500/30 text-emerald-400 font-sans text-xs font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    Live now
                  </div>

                  <div className="font-sans text-xs text-[#A855F7] font-semibold mb-2">
                    Week {activeQuiz.weekNumber} • {activeQuiz.category}
                  </div>

                  <h3 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight mb-3">
                    {activeQuiz.title}
                  </h3>

                  <p className="text-sm text-text-secondary font-sans line-clamp-2 mb-5 leading-relaxed">
                    {activeQuiz.description || 'Participate in this week\'s curated AWS challenge. Test your foundational understanding.'}
                  </p>

                  <div className="grid grid-cols-3 gap-2 p-3 bg-[#1B2230] border border-white/10 text-xs font-sans mb-5 text-center">
                    <div>
                      <div className="text-text-muted text-xs">Duration</div>
                      <div className="text-white font-bold mt-0.5">{activeQuiz.durationMinutes}m</div>
                    </div>
                    <div>
                      <div className="text-text-muted text-xs">Questions</div>
                      <div className="text-white font-bold mt-0.5">{activeQuiz.totalQuestions} MCQs</div>
                    </div>
                    <div>
                      <div className="text-text-muted text-xs">Difficulty</div>
                      <div className="text-emerald-400 font-bold mt-0.5">{activeQuiz.difficulty}</div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <button
                      onClick={() => setSelectedQuizForModal(activeQuiz)}
                      className="w-full sm:w-auto flex-1 px-5 py-3 bg-gradient-to-r from-[#A855F7] to-[#EC45E8] hover:opacity-90 text-white font-sans text-sm font-semibold transition-opacity flex items-center justify-center gap-2"
                    >
                      <span>Take quiz</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <Link
                      to={`/quizzes/${activeQuiz._id}/leaderboard`}
                      className="w-full sm:w-auto px-4 py-3 bg-[#1B2230] hover:bg-[#232B3C] border border-white/20 text-white font-sans text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                    >
                      <Trophy className="w-4 h-4 text-[#FF9800]" />
                      <span>Leaderboard</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="p-8 bg-[#11151D] border border-[#A855F7]/30 text-center space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#A855F7]/15 border border-[#A855F7]/40 text-[#C084FC] font-sans text-xs font-semibold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Coming soon</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">
                    AWS weekly quizzes — coming soon
                  </h3>
                  <p className="text-xs text-text-secondary font-sans leading-relaxed max-w-sm mx-auto">
                    Weekly quizzes and the live community leaderboard are to be announced soon. Stay tuned for the first challenge.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. QUIZ DIRECTORY & FILTERS */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {/* Controls Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-white/10">
          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All quizzes' },
              { id: 'live', label: 'Live now' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'completed', label: 'Past challenges' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setFilter(t.id)}
                className={`px-4 py-2 font-sans text-xs font-semibold transition-colors border ${
                  filter === t.id
                    ? 'bg-[#A855F7] text-white border-[#A855F7]'
                    : 'bg-[#11151D] text-text-secondary border-white/15 hover:text-white hover:border-white/30'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Search box */}
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-text-secondary" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by topic or week..."
              className="w-full bg-[#11151D] border border-white/20 text-white text-xs pl-9 pr-3 py-2 font-sans focus:border-[#A855F7] focus:outline-none"
            />
          </div>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="py-20 text-center">
            <div className="w-10 h-10 border-2 border-white/20 border-t-[#A855F7] rounded-full animate-spin mx-auto mb-4" />
            <p className="font-sans text-xs text-text-secondary">
              Querying AWS quiz engine...
            </p>
          </div>
        )}

        {/* Error state */}
        {error && !loading && (
          <div className="my-8 p-4 bg-red-950/40 border border-red-500/40 text-red-200 text-xs font-sans flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Quizzes Grid */}
        {!loading && !error && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredQuizzes.length === 0 ? (
              <div className="col-span-full py-16 text-center border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#11151D]/50 shadow-xs p-8 space-y-3">
                <Clock className="w-10 h-10 text-[#A855F7] mx-auto" />
                {quizzes.length === 0 ? (
                  <>
                    <h3 className="font-display text-xl font-bold text-white">
                      Quizzes to be coming soon
                    </h3>
                    <p className="font-sans text-sm text-text-secondary max-w-md mx-auto">
                      Our weekly AWS knowledge challenges are being prepared and will launch soon. Check back shortly!
                    </p>
                  </>
                ) : (
                  <p className="font-sans text-sm text-text-secondary">
                    No quizzes match your current filter criteria.
                  </p>
                )}
              </div>
            ) : (
              filteredQuizzes.map((quiz) => {
                const isLive = quiz.status === 'live';
                const isUpcoming = quiz.status === 'scheduled';
                const isClosed = quiz.status === 'completed' || quiz.status === 'closed';

                return (
                  <div
                    key={quiz._id}
                    className="flex flex-col justify-between bg-[#11151D] border border-white/15 p-6 hover:border-[#A855F7]/60 transition-all group"
                  >
                    <div>
                      {/* Top badge row */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="font-sans text-xs font-semibold text-[#A855F7]">
                          Week {quiz.weekNumber < 10 ? `0${quiz.weekNumber}` : quiz.weekNumber}
                        </span>

                        {isLive && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-500/20 text-emerald-400 font-sans text-xs font-semibold border border-emerald-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Live
                          </span>
                        )}
                        {isUpcoming && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-purple-500/20 text-purple-300 font-sans text-xs font-semibold border border-purple-500/30">
                            Upcoming
                          </span>
                        )}
                        {isClosed && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-zinc-800 text-text-muted font-sans text-xs font-semibold border border-zinc-700">
                            Closed
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-lg font-bold text-white tracking-tight group-hover:text-[#A855F7] transition-colors mb-2 line-clamp-2">
                        {quiz.title}
                      </h3>

                      <p className="text-xs text-text-secondary font-sans line-clamp-3 mb-5 leading-relaxed">
                        {quiz.description || 'Weekly AWS knowledge challenge covering core services and architectural best practices.'}
                      </p>
                    </div>

                    <div>
                      {/* Meta stats bar */}
                      <div className="grid grid-cols-3 gap-2 py-2.5 px-3 bg-[#1B2230] border border-white/10 text-center font-sans text-xs mb-5">
                        <div>
                          <div className="text-xs text-text-muted">Questions</div>
                          <div className="font-bold text-white">{quiz.totalQuestions}</div>
                        </div>
                        <div>
                          <div className="text-xs text-text-muted">Duration</div>
                          <div className="font-bold text-white">{quiz.durationMinutes}m</div>
                        </div>
                        <div>
                          <div className="text-xs text-text-muted">Level</div>
                          <div className="font-bold text-[#FF9800] text-xs truncate">
                            {quiz.difficulty || 'Beg'}
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2">
                        {isLive && (
                          <button
                            onClick={() => setSelectedQuizForModal(quiz)}
                            className="flex-1 px-4 py-2 bg-[#A855F7] hover:bg-[#9333EA] text-white font-sans text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                          >
                            <span>Start quiz</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {isUpcoming && (
                          <div className="flex-1 py-2 px-3 bg-white/5 border border-white/10 text-center font-sans text-xs text-text-secondary">
                            Opens {quiz.startAt ? new Date(quiz.startAt).toLocaleDateString() : 'Soon'}
                          </div>
                        )}

                        {isClosed && (
                          <div className="flex-1 py-2 px-3 bg-white/5 border border-white/10 text-center font-sans text-xs text-text-secondary">
                            Challenge ended
                          </div>
                        )}

                        <Link
                          to={`/quizzes/${quiz._id}/leaderboard`}
                          className="px-3 py-2 bg-[#1B2230] hover:bg-[#232B3C] border border-white/20 text-white font-sans text-xs font-semibold transition-colors flex items-center gap-1"
                          title="View Live Leaderboard"
                        >
                          <Trophy className="w-3.5 h-3.5 text-[#FF9800]" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </section>

      {/* 3. RULES & GUIDELINES ACCORDION / FOOTER INFO */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 border-t border-white/10 bg-[#11151D]/60">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8">
            <span className="font-sans text-xs font-semibold text-[#A855F7]">
              Guidelines & architecture
            </span>
            <h2 className="text-2xl font-display font-bold text-white mt-1">
              How AWS weekly quizzes work
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 bg-[#171C26] border border-white/15">
              <div className="w-8 h-8 rounded-none bg-[#A855F7]/20 border border-[#A855F7]/40 flex items-center justify-center mb-4">
                <ShieldCheck className="w-4 h-4 text-[#A855F7]" />
              </div>
              <h4 className="font-display text-sm font-bold text-white mb-2">
                1. Single attempt per student
              </h4>
              <p className="text-xs text-text-secondary font-sans leading-relaxed">
                No accounts needed. Identification is strictly verified via your college roll number and email. Once submitted, your score is locked.
              </p>
            </div>

            <div className="p-5 bg-[#171C26] border border-white/15">
              <div className="w-8 h-8 rounded-none bg-[#EC45E8]/20 border border-[#EC45E8]/40 flex items-center justify-center mb-4">
                <Clock className="w-4 h-4 text-[#EC45E8]" />
              </div>
              <h4 className="font-display text-sm font-bold text-white mb-2">
                2. Server-authoritative timer
              </h4>
              <p className="text-xs text-text-secondary font-sans leading-relaxed">
                Quiz duration is strictly enforced server-side. Answers are auto-submitted if the countdown expires to ensure fair play.
              </p>
            </div>

            <div className="p-5 bg-[#171C26] border border-white/15">
              <div className="w-8 h-8 rounded-none bg-[#FF9800]/20 border border-[#FF9800]/40 flex items-center justify-center mb-4">
                <Trophy className="w-4 h-4 text-[#FF9800]" />
              </div>
              <h4 className="font-display text-sm font-bold text-white mb-2">
                3. Live dynamic leaderboard
              </h4>
              <p className="text-xs text-text-secondary font-sans leading-relaxed">
                Ranks update in real-time. Highest score wins; completion speed and earlier submission serve as tie-breakers. Roll numbers are masked for student privacy.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Registration Modal */}
      <QuizRegistrationModal
        quiz={selectedQuizForModal}
        isOpen={!!selectedQuizForModal}
        onClose={() => setSelectedQuizForModal(null)}
      />
    </div>
  );
};
export default Quizzes;
