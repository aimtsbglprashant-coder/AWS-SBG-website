import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Trophy,
  Medal,
  Clock,
  Search,
  RefreshCw,
  ArrowRight,
  Flame,
  Award,
  ChevronLeft,
  Users,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { quizService } from '../services/api';
import { QuizRegistrationModal } from './QuizRegistrationModal';

export const QuizLeaderboard = () => {
  const { quizId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [showRegModal, setShowRegModal] = useState(false);

  useEffect(() => {
    fetchLeaderboard();
  }, [quizId]);

  // 10-second automatic polling for live updates
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchLeaderboard(true);
    }, 10000);
    return () => clearInterval(interval);
  }, [quizId, autoRefresh]);

  const fetchLeaderboard = async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    else setRefreshing(true);
    setError('');

    try {
      const res = await quizService.getLeaderboard(quizId);
      if (res.data?.success) {
        setData(res.data.data);
        setLastUpdated(new Date());
      } else {
        setError(res.data?.message || 'Failed to load leaderboard.');
      }
    } catch (err) {
      console.error('Leaderboard error:', err);
      setError('Unable to reach leaderboard service.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const formatSeconds = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    if (m === 0) return `${s}s`;
    return `${m}m ${s}s`;
  };

  const filteredParticipants = (data?.leaderboard || []).filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const nameMatch = (item.participantName || '').toLowerCase().includes(q);
    const rollMatch = (item.maskedRollNumber || '').toLowerCase().includes(q);
    return nameMatch || rollMatch;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-[#171C26] flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-2 border-white/20 border-t-[#A855F7] rounded-full animate-spin mb-4" />
        <p className="font-mono text-xs uppercase tracking-wider text-text-secondary">
          Loading Live AWS Leaderboard...
        </p>
      </div>
    );
  }

  const quiz = data?.quiz || {};
  const top3 = data?.top3 || [];

  return (
    <div className="min-h-screen bg-[#171C26] text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Back Link */}
        <div className="mb-6">
          <Link
            to="/quizzes"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase text-text-secondary hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to All Quizzes</span>
          </Link>
        </div>

        {/* 1. LEADERBOARD HEADER */}
        <div className="relative bg-[#11151D] border border-white/20 p-6 sm:p-8 shadow-2xl overflow-hidden mb-8">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#A855F7] via-[#EC45E8] to-[#FF9800]" />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#1B2230] border border-white/10 font-mono text-xs uppercase tracking-wider text-[#A855F7] mb-3">
                <Trophy className="w-3.5 h-3.5 text-[#FF9800]" />
                <span>WEEK {quiz.weekNumber || 1} • LIVE STANDINGS</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-mono font-bold text-white uppercase tracking-tight">
                {quiz.title || 'Weekly AWS Leaderboard'}
              </h1>
              <p className="text-xs text-text-secondary font-mono mt-2 flex items-center gap-4">
                <span>Category: {quiz.category}</span>
                <span>•</span>
                <span>Max Score: {quiz.maxScore} PTS</span>
                <span>•</span>
                <span>{data?.totalParticipants || 0} Total Builders</span>
              </p>
            </div>

            {/* Actions & Refresh */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => fetchLeaderboard(true)}
                disabled={refreshing}
                className="px-3.5 py-2 bg-[#1B2230] hover:bg-[#232B3C] border border-white/15 text-white font-mono text-xs uppercase flex items-center gap-2 transition-colors"
                title="Refresh rankings"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#A855F7]' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`px-3 py-2 border font-mono text-xs uppercase flex items-center gap-1.5 transition-colors ${
                  autoRefresh
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                    : 'bg-[#1B2230] border-white/10 text-text-secondary'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'}`} />
                <span>Live Feed</span>
              </button>

              {quiz.status === 'live' && (
                <button
                  onClick={() => setShowRegModal(true)}
                  className="px-5 py-2 bg-gradient-to-r from-[#A855F7] to-[#EC45E8] hover:opacity-90 text-white font-mono text-xs uppercase font-bold tracking-wider transition-opacity flex items-center gap-1.5"
                >
                  <span>Enter Quiz</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 2. TOP 3 PODIUM DISPLAY */}
        {top3.length > 0 && (
          <div className="mb-10">
            <div className="font-mono text-xs uppercase tracking-widest text-[#A855F7] mb-4 flex items-center gap-2">
              <Award className="w-4 h-4 text-[#FF9800]" />
              <span>TOP BUILDERS OF THE WEEK</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Rank 2 (Silver) */}
              {top3[1] && (
                <div className="relative order-2 md:order-1 p-5 bg-[#11151D] border border-zinc-400/40 hover:border-zinc-300 transition-colors">
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2.5 py-0.5 bg-zinc-300/20 text-zinc-300 font-mono text-xs font-bold uppercase border border-zinc-400/30">
                      RANK #2 • SILVER
                    </span>
                    <Trophy className="w-5 h-5 text-zinc-300" />
                  </div>
                  <h3 className="font-mono text-lg font-bold text-white uppercase truncate">
                    {top3[1].participantName}
                  </h3>
                  <div className="font-mono text-xs text-text-secondary mb-4">
                    Roll: {top3[1].maskedRollNumber}
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/10 font-mono text-xs">
                    <div>
                      <div className="text-[10px] text-text-secondary uppercase">Score</div>
                      <div className="text-white font-bold text-base">{top3[1].score} PTS</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-text-secondary uppercase">Time</div>
                      <div className="text-text-secondary">{formatSeconds(top3[1].timeTaken)}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Rank 1 (Gold) */}
              {top3[0] && (
                <div className="relative order-1 md:order-2 p-6 bg-[#11151D] border-2 border-[#FF9800] shadow-xl md:-translate-y-2">
                  <div className="absolute top-0 right-0 px-3 py-1 bg-[#FF9800] text-black font-mono text-xs font-bold uppercase tracking-wider">
                    CHAMPION
                  </div>
                  <div className="flex items-center justify-between mb-3 mt-1">
                    <span className="px-2.5 py-0.5 bg-[#FF9800]/20 text-[#FF9800] font-mono text-xs font-bold uppercase border border-[#FF9800]/40">
                      RANK #1 • GOLD
                    </span>
                    <Trophy className="w-6 h-6 text-[#FF9800]" />
                  </div>
                  <h3 className="font-mono text-xl font-bold text-white uppercase truncate">
                    {top3[0].participantName}
                  </h3>
                  <div className="font-mono text-xs text-text-secondary mb-4">
                    Roll: {top3[0].maskedRollNumber}
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/10 font-mono text-xs">
                    <div>
                      <div className="text-[10px] text-text-secondary uppercase">Score</div>
                      <div className="text-emerald-400 font-bold text-lg">{top3[0].score} PTS</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-text-secondary uppercase">Accuracy</div>
                      <div className="text-white font-bold">{top3[0].accuracy}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-text-secondary uppercase">Time</div>
                      <div className="text-text-secondary">{formatSeconds(top3[0].timeTaken)}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Rank 3 (Bronze) */}
              {top3[2] && (
                <div className="relative order-3 p-5 bg-[#11151D] border border-amber-700/50 hover:border-amber-600 transition-colors">
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2.5 py-0.5 bg-amber-700/20 text-amber-500 font-mono text-xs font-bold uppercase border border-amber-700/40">
                      RANK #3 • BRONZE
                    </span>
                    <Trophy className="w-5 h-5 text-amber-600" />
                  </div>
                  <h3 className="font-mono text-lg font-bold text-white uppercase truncate">
                    {top3[2].participantName}
                  </h3>
                  <div className="font-mono text-xs text-text-secondary mb-4">
                    Roll: {top3[2].maskedRollNumber}
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/10 font-mono text-xs">
                    <div>
                      <div className="text-[10px] text-text-secondary uppercase">Score</div>
                      <div className="text-white font-bold text-base">{top3[2].score} PTS</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-text-secondary uppercase">Time</div>
                      <div className="text-text-secondary">{formatSeconds(top3[2].timeTaken)}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. FULL LEADERBOARD TABLE */}
        <div className="bg-[#11151D] border border-white/15 overflow-hidden">
          {/* Table Header Toolbar */}
          <div className="p-4 sm:p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="font-mono text-xs uppercase tracking-wider text-text-secondary">
              STANDINGS (SORTED BY SCORE & TIME)
            </div>

            {/* Search filter */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-text-secondary" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search builder or roll..."
                className="w-full bg-[#171C26] border border-white/20 text-white text-xs pl-9 pr-3 py-2 font-mono focus:border-[#A855F7] focus:outline-none"
              />
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="bg-[#171C26] text-text-secondary border-b border-white/10 text-[11px] uppercase">
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Participant Name</th>
                  <th className="py-3 px-4">Roll Number</th>
                  <th className="py-3 px-4 text-center">Score</th>
                  <th className="py-3 px-4 text-center">Accuracy</th>
                  <th className="py-3 px-4 text-center">Time Taken</th>
                  <th className="py-3 px-4 text-right">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredParticipants.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-text-secondary">
                      No matching participants recorded yet.
                    </td>
                  </tr>
                ) : (
                  filteredParticipants.map((row) => {
                    const isTop1 = row.rank === 1;
                    const isTop2 = row.rank === 2;
                    const isTop3 = row.rank === 3;

                    return (
                      <tr
                        key={row.attemptId || row.rank}
                        className={`hover:bg-white/5 transition-colors ${
                          isTop1
                            ? 'bg-[#FF9800]/5 font-semibold'
                            : isTop2
                            ? 'bg-zinc-300/5'
                            : isTop3
                            ? 'bg-amber-700/5'
                            : ''
                        }`}
                      >
                        <td className="py-3.5 px-4 font-bold">
                          <span
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-none ${
                              isTop1
                                ? 'bg-[#FF9800] text-black'
                                : isTop2
                                ? 'bg-zinc-300 text-black'
                                : isTop3
                                ? 'bg-amber-700 text-white'
                                : 'text-text-secondary'
                            }`}
                          >
                            #{row.rank}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-white font-medium">
                          {row.participantName}
                        </td>
                        <td className="py-3.5 px-4 text-text-secondary">
                          {row.maskedRollNumber}
                        </td>
                        <td className="py-3.5 px-4 text-center font-bold text-white">
                          <span className={row.score > 0 ? 'text-emerald-400' : ''}>
                            {row.score} PTS
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center text-text-secondary">
                          {row.accuracy}%
                        </td>
                        <td className="py-3.5 px-4 text-center text-text-secondary">
                          {formatSeconds(row.timeTaken)}
                        </td>
                        <td className="py-3.5 px-4 text-right text-text-secondary text-[11px]">
                          {row.submittedAt ? new Date(row.submittedAt).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-[#171C26] border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-text-secondary">
            <span>Student emails are protected and roll numbers masked for privacy.</span>
            <span>Last Synced: {lastUpdated.toLocaleTimeString()}</span>
          </div>
        </div>
      </div>

      {/* Registration Modal if clicking Enter Quiz */}
      {showRegModal && (
        <QuizRegistrationModal
          quiz={quiz}
          isOpen={showRegModal}
          onClose={() => setShowRegModal(false)}
        />
      )}
    </div>
  );
};
export default QuizLeaderboard;
