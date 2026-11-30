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
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 bg-[#1B2230] border border-white/20 font-mono text-xs uppercase tracking-widest text-[#A855F7] mb-6">
            <Flame className="w-3.5 h-3.5 text-[#FF9800] animate-pulse" />
            <span>AWS SBG WEEKLY CHALLENGE SERIES</span>
            <span>•</span>
            <span className="text-white font-semibold">AIMT CHAPTER</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-mono font-bold uppercase tracking-tight text-white leading-tight">
                TEST YOUR <span className="text-gradient">AWS KNOWLEDGE.</span>
              </h1>
              <p className="mt-4 text-base sm:text-lg text-text-secondary max-w-2xl font-mono leading-relaxed">
                Learn AWS. Challenge Yourself. Compete With Your Community. Every week, solve real-world architectural and Cloud Practitioner scenarios, climb the live community leaderboard, and validate your cloud skills.
              </p>

              {/* Community Metrics Banner */}
              <div className="grid grid-cols-3 gap-3 sm:gap-4 mt-8 max-w-xl">
                <div className="p-4 bg-[#11151D]/90 border border-white/15">
                  <div className="flex items-center gap-2 text-text-secondary font-mono text-xs uppercase tracking-wider mb-1">
                    <Award className="w-3.5 h-3.5 text-[#A855F7]" />
                    <span>Total Quizzes</span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-bold text-white">
                    {stats.totalQuizzes || quizzes.length}
                  </div>
                </div>

                <div className="p-4 bg-[#11151D]/90 border border-white/15">
                  <div className="flex items-center gap-2 text-text-secondary font-mono text-xs uppercase tracking-wider mb-1">
                    <Users className="w-3.5 h-3.5 text-[#EC45E8]" />
                    <span>Attempts</span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-bold text-white">
                    {stats.totalParticipants}
                  </div>
                </div>

                <div className="p-4 bg-[#11151D]/90 border border-white/15">
                  <div className="flex items-center gap-2 text-text-secondary font-mono text-xs uppercase tracking-wider mb-1">
                    <Trophy className="w-3.5 h-3.5 text-[#FF9800]" />
                    <span>Active Now</span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-bold text-[#FF9800]">
                    {activeQuiz ? `WK 0${activeQuiz.weekNumber}` : 'STANDBY'}
                  </div>
                </div>
              </div>
            </div>

            {/* Featured Active Challenge Spotlight Card */}
            <div className="lg:col-span-5">
              {activeQuiz ? (
                <div className="relative p-6 sm:p-7 bg-[#11151D] border-2 border-[#A855F7]/40 shadow-2xl overflow-hidden group hover:border-[#A855F7] transition-all">
                  <div className="absolute top-0 right-0 px-3 py-1 bg-emerald-500/20 border-b border-l border-emerald-500/30 text-emerald-400 font-mono text-xs uppercase font-bold tracking-wider flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    LIVE NOW
                  </div>

                  <div className="font-mono text-xs text-[#A855F7] uppercase tracking-wider mb-2">
                    WEEK {activeQuiz.weekNumber} • {activeQuiz.category}
                  </div>

                  <h3 className="text-xl sm:text-2xl font-mono font-bold text-white uppercase tracking-tight mb-3">
                    {activeQuiz.title}
                  </h3>

                  <p className="text-xs text-text-secondary font-mono line-clamp-2 mb-5 leading-relaxed">
                    {activeQuiz.description || 'Participate in this week\'s curated AWS challenge. Test your foundational understanding.'}
                  </p>

                  <div className="grid grid-cols-3 gap-2 p-3 bg-[#1B2230] border border-white/10 text-xs font-mono mb-5 text-center">
                    <div>
                      <div className="text-text-secondary text-[10px] uppercase">Duration</div>
                      <div className="text-white font-bold">{activeQuiz.durationMinutes}m</div>
                    </div>
                    <div>
                      <div className="text-text-secondary text-[10px] uppercase">Questions</div>
                      <div className="text-white font-bold">{activeQuiz.totalQuestions} MCQs</div>
                    </div>
                    <div>
                      <div className="text-text-secondary text-[10px] uppercase">Difficulty</div>
                      <div className="text-emerald-400 font-bold">{activeQuiz.difficulty}</div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <button
                      onClick={() => setSelectedQuizForModal(activeQuiz)}
                      className="w-full sm:w-auto flex-1 px-5 py-3 bg-gradient-to-r from-[#A855F7] to-[#EC45E8] hover:opacity-90 text-white font-mono text-xs uppercase font-bold tracking-wider transition-opacity flex items-center justify-center gap-2"
                    >
                      <span>Take Quiz</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <Link
                      to={`/quizzes/${activeQuiz._id}/leaderboard`}
                      className="w-full sm:w-auto px-4 py-3 bg-[#1B2230] hover:bg-[#232B3C] border border-white/20 text-white font-mono text-xs uppercase font-semibold tracking-wider transition-colors flex items-center justify-center gap-2"
                    >
                      <Trophy className="w-4 h-4 text-[#FF9800]" />
                      <span>Leaderboard</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="p-8 bg-[#11151D] border border-white/15 text-center">
                  <Clock className="w-10 h-10 text-text-secondary mx-auto mb-3" />
                  <h3 className="font-mono text-lg font-bold text-white uppercase mb-2">
                    Next Challenge Preparing
                  </h3>
                  <p className="text-xs text-text-secondary font-mono">
                    The next weekly quiz will be published soon. Check the upcoming schedule below.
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
              { id: 'all', label: 'All Quizzes' },
              { id: 'live', label: 'Live Now' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'completed', label: 'Past Challenges' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setFilter(t.id)}
                className={`px-4 py-2 font-mono text-xs uppercase font-semibold tracking-wider transition-colors border ${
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
              className="w-full bg-[#11151D] border border-white/20 text-white text-xs pl-9 pr-3 py-2 font-mono focus:border-[#A855F7] focus:outline-none"
            />
          </div>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="py-20 text-center">
            <div className="w-10 h-10 border-2 border-white/20 border-t-[#A855F7] rounded-full animate-spin mx-auto mb-4" />
            <p className="font-mono text-xs uppercase tracking-wider text-text-secondary">
              Querying AWS Quiz Engine...
            </p>
          </div>
        )}

        {/* Error state */}
        {error && !loading && (
          <div className="my-8 p-4 bg-red-950/40 border border-red-500/40 text-red-200 text-xs font-mono flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Quizzes Grid */}
        {!loading && !error && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredQuizzes.length === 0 ? (
              <div className="col-span-full py-16 text-center border border-dashed border-white/15 p-8">
                <HelpCircle className="w-10 h-10 text-text-secondary mx-auto mb-3" />
                <p className="font-mono text-sm uppercase text-text-secondary">
                  No quizzes match your current filter criteria.
                </p>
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
                        <span className="font-mono text-xs font-bold text-[#A855F7] uppercase tracking-wider">
                          WEEK {quiz.weekNumber < 10 ? `0${quiz.weekNumber}` : quiz.weekNumber}
                        </span>

                        {isLive && (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-emerald-500/20 text-emerald-400 font-mono text-[10px] uppercase font-bold tracking-wider border border-emerald-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Live
                          </span>
                        )}
                        {isUpcoming && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-500/20 text-purple-300 font-mono text-[10px] uppercase font-bold tracking-wider border border-purple-500/30">
                            Upcoming
                          </span>
                        )}
                        {isClosed && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-zinc-800 text-zinc-400 font-mono text-[10px] uppercase font-bold tracking-wider border border-zinc-700">
                            Closed
                          </span>
                        )}
                      </div>

                      <h3 className="font-mono text-lg font-bold text-white uppercase tracking-tight group-hover:text-[#A855F7] transition-colors mb-2 line-clamp-2">
                        {quiz.title}
                      </h3>

                      <p className="text-xs text-text-secondary font-mono line-clamp-3 mb-5 leading-relaxed">
                        {quiz.description || 'Weekly AWS knowledge challenge covering core services and architectural best practices.'}
                      </p>
                    </div>

                    <div>
                      {/* Meta stats bar */}
                      <div className="grid grid-cols-3 gap-2 py-2.5 px-3 bg-[#1B2230] border border-white/10 text-center font-mono text-xs mb-5">
                        <div>
                          <div className="text-[10px] text-text-secondary uppercase">Questions</div>
                          <div className="font-bold text-white">{quiz.totalQuestions}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-text-secondary uppercase">Duration</div>
                          <div className="font-bold text-white">{quiz.durationMinutes}m</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-text-secondary uppercase">Level</div>
                          <div className="font-bold text-[#FF9800] text-[11px] truncate">
                            {quiz.difficulty || 'Beg'}
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2">
                        {isLive && (
                          <button
                            onClick={() => setSelectedQuizForModal(quiz)}
                            className="flex-1 px-4 py-2 bg-[#A855F7] hover:bg-[#9333EA] text-white font-mono text-xs uppercase font-bold tracking-wider transition-colors flex items-center justify-center gap-1.5"
                          >
                            <span>Start Quiz</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {isUpcoming && (
                          <div className="flex-1 py-2 px-3 bg-white/5 border border-white/10 text-center font-mono text-xs text-text-secondary uppercase">
                            Opens {quiz.startAt ? new Date(quiz.startAt).toLocaleDateString() : 'Soon'}
                          </div>
                        )}

                        {isClosed && (
                          <div className="flex-1 py-2 px-3 bg-white/5 border border-white/10 text-center font-mono text-xs text-text-secondary uppercase">
                            Challenge Ended
                          </div>
                        )}

                        <Link
                          to={`/quizzes/${quiz._id}/leaderboard`}
                          className="px-3 py-2 bg-[#1B2230] hover:bg-[#232B3C] border border-white/20 text-white font-mono text-xs uppercase font-semibold tracking-wider transition-colors flex items-center gap-1"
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
            <span className="font-mono text-xs text-[#A855F7] uppercase tracking-widest">
              GUIDELINES & ARCHITECTURE
            </span>
            <h2 className="text-2xl font-mono font-bold uppercase text-white mt-1">
              HOW AWS WEEKLY QUIZZES WORK
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 bg-[#171C26] border border-white/15">
              <div className="w-8 h-8 rounded-none bg-[#A855F7]/20 border border-[#A855F7]/40 flex items-center justify-center mb-4">
                <ShieldCheck className="w-4 h-4 text-[#A855F7]" />
              </div>
              <h4 className="font-mono text-sm font-bold uppercase text-white mb-2">
                1. Single Attempt Per Student
              </h4>
              <p className="text-xs text-text-secondary font-mono leading-relaxed">
                No accounts needed. Identification is strictly verified via your College Roll Number and Email. Once submitted, your score is locked.
              </p>
            </div>

            <div className="p-5 bg-[#171C26] border border-white/15">
              <div className="w-8 h-8 rounded-none bg-[#EC45E8]/20 border border-[#EC45E8]/40 flex items-center justify-center mb-4">
                <Clock className="w-4 h-4 text-[#EC45E8]" />
              </div>
              <h4 className="font-mono text-sm font-bold uppercase text-white mb-2">
                2. Server-Authoritative Timer
              </h4>
              <p className="text-xs text-text-secondary font-mono leading-relaxed">
                Quiz duration is strictly enforced server-side. Answers are auto-submitted if the countdown expires to ensure fair play.
              </p>
            </div>

            <div className="p-5 bg-[#171C26] border border-white/15">
              <div className="w-8 h-8 rounded-none bg-[#FF9800]/20 border border-[#FF9800]/40 flex items-center justify-center mb-4">
                <Trophy className="w-4 h-4 text-[#FF9800]" />
              </div>
              <h4 className="font-mono text-sm font-bold uppercase text-white mb-2">
                3. Live Dynamic Leaderboard
              </h4>
              <p className="text-xs text-text-secondary font-mono leading-relaxed">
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
