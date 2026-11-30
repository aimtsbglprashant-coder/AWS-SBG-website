import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HelpCircle,
  Plus,
  Play,
  CheckCircle,
  XCircle,
  Edit,
  Trash2,
  FileSpreadsheet,
  Users,
  Trophy,
  Clock,
  Eye,
  AlertCircle,
  Layers,
  ChevronRight
} from 'lucide-react';
import { quizService } from '../../services/api';

export const AdminQuizzes = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [stats, setStats] = useState({
    totalQuizzes: 0,
    publishedQuizzes: 0,
    totalParticipants: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);

  // New Quiz Form state
  const [formData, setFormData] = useState({
    title: '',
    weekNumber: '',
    category: 'AWS Cloud Fundamentals',
    difficulty: 'Beginner',
    durationMinutes: 15,
    description: '',
    correctMarks: 1,
    negativeMarks: 0,
  });

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await quizService.getAdminQuizzes();
      if (res.data?.success) {
        setQuizzes(res.data.data.quizzes || []);
        setStats(res.data.data.stats || {});
      } else {
        setError(res.data?.message || 'Failed to load quizzes.');
      }
    } catch (err) {
      console.error('Failed to load quizzes:', err);
      setError('Unable to load quiz data.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateQuiz = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.weekNumber) {
      alert('Please provide Quiz Title and Week Number.');
      return;
    }

    setCreating(true);
    try {
      const payload = {
        title: formData.title.trim(),
        weekNumber: Number(formData.weekNumber),
        category: formData.category,
        difficulty: formData.difficulty,
        durationMinutes: Number(formData.durationMinutes),
        description: formData.description.trim(),
        scoring: {
          correctMarks: Number(formData.correctMarks) || 1,
          negativeMarks: Number(formData.negativeMarks) || 0,
        },
      };

      const res = await quizService.createQuiz(payload);
      if (res.data?.success) {
        setShowCreateModal(false);
        fetchQuizzes();
        // Navigate directly to quiz editor for adding questions
        navigate(`/admin/quizzes/${res.data.data._id}`);
      } else {
        alert(res.data?.message || 'Failed to create quiz draft.');
      }
    } catch (err) {
      console.error('Create quiz error:', err);
      alert(err.response?.data?.message || 'Failed to create quiz draft.');
    } finally {
      setCreating(false);
    }
  };

  const handlePublish = async (id, title) => {
    if (!window.confirm(`Are you sure you want to make "${title}" LIVE for students?`)) return;
    try {
      const res = await quizService.publishQuiz(id);
      if (res.data?.success) {
        fetchQuizzes();
      } else {
        alert(res.data?.message || 'Failed to publish.');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Publishing error.');
    }
  };

  const handleClose = async (id, title) => {
    if (!window.confirm(`Close quiz "${title}"? No new student attempts will be accepted.`)) return;
    try {
      const res = await quizService.closeQuiz(id);
      if (res.data?.success) {
        fetchQuizzes();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error closing quiz.');
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`DELETE quiz "${title}"? This permanently removes all associated questions and student attempts.`))
      return;
    try {
      const res = await quizService.deleteQuiz(id);
      if (res.data?.success) {
        fetchQuizzes();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete quiz.');
    }
  };

  const handleExportCsv = async (id, weekNumber) => {
    try {
      const res = await quizService.exportCsv(id);
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aws_quiz_week_${weekNumber}_leaderboard.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert('Failed to download CSV export.');
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-xs text-[#A855F7] uppercase tracking-wider mb-1">
            <HelpCircle className="w-4 h-4" />
            <span>AWS SBG WEEKLY QUIZ SYSTEM</span>
          </div>
          <h1 className="text-2xl font-mono font-bold uppercase text-white tracking-tight">
            QUIZ MANAGEMENT
          </h1>
          <p className="text-xs text-text-secondary font-mono mt-1">
            Create weekly challenges, import questions via PDF, manage questions, and export leaderboard rankings.
          </p>
        </div>

        <button
          onClick={() => {
            setFormData({
              title: '',
              weekNumber: quizzes.length + 1,
              category: 'AWS Cloud Fundamentals',
              difficulty: 'Beginner',
              durationMinutes: 15,
              description: '',
              correctMarks: 1,
              negativeMarks: 0,
            });
            setShowCreateModal(true);
          }}
          className="px-4 py-2.5 bg-[#A855F7] hover:bg-[#9333EA] text-white font-mono text-xs uppercase font-bold tracking-wider transition-colors flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Quiz</span>
        </button>
      </div>

      {/* 2. Overview Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-[#1B2230] border border-white/10">
          <div className="flex items-center justify-between text-text-secondary font-mono text-xs uppercase mb-1">
            <span>Total Quizzes</span>
            <Layers className="w-4 h-4 text-[#A855F7]" />
          </div>
          <div className="text-2xl font-mono font-bold text-white">{stats.totalQuizzes || 0}</div>
        </div>

        <div className="p-4 bg-[#1B2230] border border-white/10">
          <div className="flex items-center justify-between text-text-secondary font-mono text-xs uppercase mb-1">
            <span>Live / Active Quizzes</span>
            <Play className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-mono font-bold text-emerald-400">
            {stats.publishedQuizzes || 0}
          </div>
        </div>

        <div className="p-4 bg-[#1B2230] border border-white/10">
          <div className="flex items-center justify-between text-text-secondary font-mono text-xs uppercase mb-1">
            <span>Total Participant Attempts</span>
            <Users className="w-4 h-4 text-[#FF9800]" />
          </div>
          <div className="text-2xl font-mono font-bold text-white">
            {stats.totalParticipants || 0}
          </div>
        </div>
      </div>

      {/* 3. Error Alert */}
      {error && (
        <div className="p-4 bg-red-950/40 border border-red-500/40 text-red-200 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* 4. Quizzes List Table */}
      <div className="bg-[#1B2230] border border-white/15 overflow-hidden">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-white">
            ALL WEEKLY CHALLENGES
          </h3>
          <span className="font-mono text-xs text-text-secondary">
            {quizzes.length} Total Registered
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center">
            <div className="w-8 h-8 border-2 border-white/20 border-t-[#A855F7] rounded-full animate-spin mx-auto mb-2" />
            <p className="font-mono text-xs uppercase text-text-secondary">Loading Quizzes...</p>
          </div>
        ) : quizzes.length === 0 ? (
          <div className="py-12 text-center text-text-secondary font-mono text-xs">
            No quizzes created yet. Click "Create New Quiz" to start.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="bg-[#11151D] text-text-secondary border-b border-white/10 text-[11px] uppercase">
                  <th className="py-3 px-4">Week</th>
                  <th className="py-3 px-4">Title & Category</th>
                  <th className="py-3 px-4 text-center">Questions</th>
                  <th className="py-3 px-4 text-center">Duration</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Attempts</th>
                  <th className="py-3 px-4 text-center">Avg Score</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {quizzes.map((quiz) => {
                  const isLive = quiz.status === 'live';
                  const isDraft = quiz.status === 'draft';
                  const isClosed = quiz.status === 'completed' || quiz.status === 'closed';

                  return (
                    <tr key={quiz._id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-white">
                        <span className="px-2 py-1 bg-[#11151D] border border-white/10 text-[#A855F7]">
                          WK {quiz.weekNumber < 10 ? `0${quiz.weekNumber}` : quiz.weekNumber}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <Link
                          to={`/admin/quizzes/${quiz._id}`}
                          className="font-bold text-white hover:text-[#A855F7] transition-colors block text-sm"
                        >
                          {quiz.title}
                        </Link>
                        <div className="text-[11px] text-text-secondary mt-0.5">
                          {quiz.category} • {quiz.difficulty}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center text-white">
                        {quiz.totalQuestions || (quiz.questions ? quiz.questions.length : 0)}
                      </td>

                      <td className="py-3.5 px-4 text-center text-text-secondary">
                        {quiz.durationMinutes}m
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {isLive && (
                          <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30 text-[10px] uppercase">
                            Live
                          </span>
                        )}
                        {isDraft && (
                          <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30 text-[10px] uppercase">
                            Draft
                          </span>
                        )}
                        {quiz.status === 'scheduled' && (
                          <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30 text-[10px] uppercase">
                            Scheduled
                          </span>
                        )}
                        {isClosed && (
                          <span className="px-2 py-0.5 bg-zinc-800 text-zinc-400 border border-zinc-700 text-[10px] uppercase">
                            Closed
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center text-white font-bold">
                        {quiz.totalAttempts || 0}
                      </td>

                      <td className="py-3.5 px-4 text-center text-text-secondary">
                        {quiz.avgScore !== undefined ? `${quiz.avgScore} pts` : '—'}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Manage Questions & Settings */}
                          <Link
                            to={`/admin/quizzes/${quiz._id}`}
                            className="p-1.5 bg-white/5 hover:bg-[#A855F7] hover:text-white text-text-secondary transition-colors"
                            title="Edit Questions & Settings"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Link>

                          {/* Publish */}
                          {isDraft && (
                            <button
                              onClick={() => handlePublish(quiz._id, quiz.title)}
                              className="p-1.5 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors"
                              title="Publish (Make Live)"
                            >
                              <Play className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Close */}
                          {isLive && (
                            <button
                              onClick={() => handleClose(quiz._id, quiz.title)}
                              className="p-1.5 bg-amber-500/20 text-amber-400 hover:bg-amber-500 hover:text-white transition-colors"
                              title="Close Quiz"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Export CSV */}
                          <button
                            onClick={() => handleExportCsv(quiz._id, quiz.weekNumber)}
                            className="p-1.5 bg-white/5 hover:bg-[#FF9800] hover:text-black text-text-secondary transition-colors"
                            title="Export Leaderboard CSV"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDelete(quiz._id, quiz.title)}
                            className="p-1.5 bg-red-950/40 hover:bg-red-600 text-red-300 hover:text-white transition-colors"
                            title="Delete Quiz"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. CREATE QUIZ MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-xl bg-[#11151D] border border-white/20 p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#A855F7] to-[#EC45E8]" />

            <h3 className="text-xl font-mono font-bold uppercase text-white mb-2">
              CREATE NEW WEEKLY QUIZ
            </h3>
            <p className="text-xs text-text-secondary font-mono mb-6">
              Configure initial quiz settings. You can import questions via PDF or author them manually in the next step.
            </p>

            <form onSubmit={handleCreateQuiz} className="space-y-4 font-mono text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-text-secondary uppercase mb-1">Quiz Title *</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. AWS Identity & Access Management (IAM)"
                    className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-text-secondary uppercase mb-1">Week Number *</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.weekNumber}
                    onChange={(e) => setFormData({ ...formData, weekNumber: e.target.value })}
                    className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-text-secondary uppercase mb-1">Category</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="e.g. AWS Security"
                    className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-text-secondary uppercase mb-1">Difficulty</label>
                  <select
                    value={formData.difficulty}
                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                    className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                <div>
                  <label className="block text-text-secondary uppercase mb-1">Duration (Mins)</label>
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={formData.durationMinutes}
                    onChange={(e) => setFormData({ ...formData, durationMinutes: e.target.value })}
                    className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-text-secondary uppercase mb-1">Description / Topics</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Outline key topics covered in this week's challenge..."
                  rows={3}
                  className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-text-secondary uppercase mb-1">
                    Marks per Correct Answer
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={formData.correctMarks}
                    onChange={(e) => setFormData({ ...formData, correctMarks: e.target.value })}
                    className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-text-secondary uppercase mb-1">
                    Negative Marks per Incorrect
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    value={formData.negativeMarks}
                    onChange={(e) => setFormData({ ...formData, negativeMarks: e.target.value })}
                    className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  disabled={creating}
                  className="px-4 py-2 border border-white/20 uppercase text-text-secondary hover:text-white"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 bg-[#A855F7] hover:bg-[#9333EA] text-white font-bold uppercase transition-colors"
                >
                  {creating ? 'Creating...' : 'Create Draft & Add Questions'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default AdminQuizzes;
