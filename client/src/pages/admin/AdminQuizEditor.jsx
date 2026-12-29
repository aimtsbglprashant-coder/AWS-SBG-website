import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ChevronLeft,
  Save,
  Plus,
  Trash2,
  Edit,
  UploadCloud,
  CheckCircle,
  AlertTriangle,
  Play,
  XCircle,
  FileSpreadsheet,
  Eye,
  X,
  Sparkles,
} from 'lucide-react';
import { quizService } from '../../services/api';

export const AdminQuizEditor = () => {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState('questions'); // 'questions', 'pdf_import', 'settings', 'participants'

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  // Questions Tab State
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [questionForm, setQuestionForm] = useState({
    questionText: '',
    options: ['', '', '', ''],
    correctOption: 0,
    explanation: '',
  });

  // PDF Import Tab State
  const [pdfFile, setPdfFile] = useState(null);
  const [extracting, setExtracting] = useState(false);
  const [approvingDrafts, setApprovingDrafts] = useState(false);
  const [extractedDrafts, setExtractedDrafts] = useState([]);
  const [extractStats, setExtractStats] = useState(null);
  const [onlyNeedsReview, setOnlyNeedsReview] = useState(false);
  const fileInputRef = useRef(null);

  // Settings Tab State
  const [settingsForm, setSettingsForm] = useState({
    title: '',
    weekNumber: 1,
    category: '',
    difficulty: 'Beginner',
    durationMinutes: 15,
    description: '',
    correctMarks: 1,
    negativeMarks: 0,
    answerReviewEnabled: false,
    leaderboardVisibility: true,
  });

  // Participants Tab State
  const [participants, setParticipants] = useState([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);

  useEffect(() => {
    fetchQuiz();
  }, [id]);

  const fetchQuiz = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await quizService.getAdminQuizById(id);
      if (res.data?.success) {
        const q = res.data.data;
        setQuiz(q);
        setSettingsForm({
          title: q.title || '',
          weekNumber: q.weekNumber || 1,
          category: q.category || '',
          difficulty: q.difficulty || 'Beginner',
          durationMinutes: q.durationMinutes || 15,
          description: q.description || '',
          correctMarks: q.scoring?.correctMarks || 1,
          negativeMarks: q.scoring?.negativeMarks || 0,
          answerReviewEnabled: !!q.answerReviewEnabled,
          leaderboardVisibility: q.leaderboardVisibility !== false,
        });
      } else {
        setError(res.data?.message || 'Failed to load quiz details.');
      }
    } catch (err) {
      console.error('Fetch quiz error:', err);
      setError('Unable to load quiz.');
    } finally {
      setLoading(false);
    }
  };

  // 1. ADD / UPDATE QUESTION
  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    if (!questionForm.questionText.trim()) {
      alert('Question text is required.');
      return;
    }
    const validOptions = questionForm.options.map((opt) => opt.trim()).filter(Boolean);
    if (validOptions.length < 2) {
      alert('At least 2 non-empty options are required.');
      return;
    }

    try {
      if (editingQuestionId) {
        const res = await quizService.updateQuestion(id, editingQuestionId, {
          questionText: questionForm.questionText,
          options: validOptions,
          correctOption: questionForm.correctOption,
          explanation: questionForm.explanation,
        });
        if (res.data?.success) {
          setSaveSuccess('Question updated successfully!');
          fetchQuiz();
          resetQuestionForm();
        }
      } else {
        const res = await quizService.addQuestion(id, {
          questionText: questionForm.questionText,
          options: validOptions,
          correctOption: questionForm.correctOption,
          explanation: questionForm.explanation,
        });
        if (res.data?.success) {
          setSaveSuccess('Question added successfully!');
          fetchQuiz();
          resetQuestionForm();
        }
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save question.');
    }
  };

  const handleEditQuestion = (q) => {
    setEditingQuestionId(q._id);
    setQuestionForm({
      questionText: q.questionText,
      options: [
        q.options[0] || '',
        q.options[1] || '',
        q.options[2] || '',
        q.options[3] || '',
      ],
      correctOption: q.correctOption || 0,
      explanation: q.explanation || '',
    });
    setShowAddQuestion(true);
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const handleDeleteQuestion = async (qId) => {
    if (!window.confirm('Delete this question from quiz?')) return;
    try {
      const res = await quizService.deleteQuestion(id, qId);
      if (res.data?.success) {
        fetchQuiz();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete question.');
    }
  };

  const resetQuestionForm = () => {
    setEditingQuestionId(null);
    setQuestionForm({
      questionText: '',
      options: ['', '', '', ''],
      correctOption: 0,
      explanation: '',
    });
    setShowAddQuestion(false);
  };

  // 2. PDF IMPORT WORKFLOW
  const handlePdfUpload = async (e) => {
    e.preventDefault();
    if (!pdfFile) {
      alert('Please select a PDF file containing AWS quiz questions.');
      return;
    }

    setExtracting(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('quizPdf', pdfFile);

      const res = await quizService.uploadPdfAndExtract(id, formData);
      if (res.data?.success) {
        const drafts = (res.data.data.drafts || []).map((d, i) => ({
          ...d,
          questionNumber: d.questionNumber || i + 1,
          options: Array.isArray(d.options) && d.options.length >= 2 ? d.options : ['', '', '', ''],
          correctOption: typeof d.correctOption === 'number' ? d.correctOption : 0,
          explanation: d.explanation || '',
          needsReview: Boolean(d.needsReview),
          confidence: d.confidence || 'medium',
          reviewReasons: Array.isArray(d.reviewReasons) ? d.reviewReasons : [],
          spellingFixes: Array.isArray(d.spellingFixes) ? d.spellingFixes : [],
          parserEngine: d.parserEngine || res.data.data.parserEngine || 'rule-fallback',
        }));

        setExtractedDrafts(drafts);
        setOnlyNeedsReview(false);
        setExtractStats({
          total: res.data.data.totalExtracted ?? drafts.length,
          needsReview: res.data.data.needsReviewCount ?? drafts.filter((x) => x.needsReview).length,
          parserEngine: res.data.data.parserEngine || 'rule-fallback',
          fallbackReason: res.data.data.fallbackReason || '',
        });
        setSaveSuccess(
          `Extracted ${drafts.length} questions using ${res.data.data.parserEngine || 'parser'}. Please review below.`
        );
      } else {
        alert(res.data?.message || 'Extraction failed.');
      }
    } catch (err) {
      console.error('PDF extract error:', err);
      alert(err.response?.data?.message || 'Failed to extract questions from PDF.');
    } finally {
      setExtracting(false);
    }
  };

  const updateDraftField = (index, patch) => {
    setExtractedDrafts((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const removeDraftAt = (index) => {
    setExtractedDrafts((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleApproveDrafts = async () => {
    if (extractedDrafts.length === 0 || approvingDrafts) return;

    const pendingCount = extractedDrafts.filter((d) => d.needsReview).length;
    if (pendingCount > 0) {
      const ok = window.confirm(
        `${pendingCount} draft question(s) are still marked for review. Import all ${extractedDrafts.length} anyway?`
      );
      if (!ok) return;
    }

    setApprovingDrafts(true);
    try {
      const draftIds = extractedDrafts.map((d) => d._id).filter(Boolean);
      const payloadQuestions = extractedDrafts.map((d) => ({
        questionText: (d.questionText || '').trim(),
        options: (d.options || []).map((o) => String(o || '').trim()).filter(Boolean),
        correctOption: Number(d.correctOption) || 0,
        explanation: (d.explanation || '').trim(),
      }));

      const res = await quizService.approveDraftQuestions(id, {
        draftIds,
        questions: payloadQuestions,
      });

      if (res.data?.success) {
        alert(`Successfully imported ${payloadQuestions.length} questions into ${quiz.title}!`);
        setExtractedDrafts([]);
        setExtractStats(null);
        setPdfFile(null);
        setActiveTab('questions');
        fetchQuiz();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve questions.');
    } finally {
      setApprovingDrafts(false);
    }
  };

  // 3. SETTINGS SAVE
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await quizService.updateQuiz(id, {
        title: settingsForm.title,
        weekNumber: Number(settingsForm.weekNumber),
        category: settingsForm.category,
        difficulty: settingsForm.difficulty,
        durationMinutes: Number(settingsForm.durationMinutes),
        description: settingsForm.description,
        scoring: {
          correctMarks: Number(settingsForm.correctMarks) || 1,
          negativeMarks: Number(settingsForm.negativeMarks) || 0,
        },
        answerReviewEnabled: settingsForm.answerReviewEnabled,
        leaderboardVisibility: settingsForm.leaderboardVisibility,
      });

      if (res.data?.success) {
        setSaveSuccess('Quiz settings updated successfully!');
        fetchQuiz();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update settings.');
    }
  };

  // 4. PARTICIPANTS TAB
  const loadParticipants = async () => {
    setLoadingParticipants(true);
    try {
      const res = await quizService.getQuizParticipants(id);
      if (res.data?.success) {
        setParticipants(res.data.data || []);
      }
    } catch (err) {
      console.error('Load participants err:', err);
    } finally {
      setLoadingParticipants(false);
    }
  };

  const handleExport = async (format = 'csv') => {
    const isXlsx = format === 'xlsx';
    try {
      const res = isXlsx
        ? await quizService.exportExcel(id)
        : await quizService.exportCsv(id);
      const headerType =
        res.headers?.['content-type'] || res.headers?.get?.('content-type') || '';
      const mimeType =
        headerType ||
        (isXlsx
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'text/csv;charset=utf-8;');
      const blob = new Blob([res.data], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aws_quiz_week_${quiz.weekNumber}_leaderboard.${isXlsx ? 'xlsx' : 'csv'}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (err) {
      alert(`Failed to export ${isXlsx ? 'Excel file' : 'CSV'}.`);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="w-8 h-8 border-2 border-white/20 border-t-[#A855F7] rounded-full animate-spin mx-auto mb-2" />
        <p className="font-sans text-xs text-text-secondary">Loading quiz workspace...</p>
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="p-8 text-center bg-[#1B2230] border border-red-500/30">
        <p className="text-xs text-red-400 font-sans mb-4">{error || 'Quiz not found.'}</p>
        <Link
          to="/admin/quizzes"
          className="px-4 py-2 bg-[#A855F7] text-white font-sans text-xs font-semibold"
        >
          Return to quizzes
        </Link>
      </div>
    );
  }

  const isLive = quiz.status === 'live';
  const isDraft = quiz.status === 'draft';
  const isClosed = quiz.status === 'completed' || quiz.status === 'closed';

  const draftReviewCount = extractedDrafts.filter((d) => d.needsReview).length;
  const draftSpellingFixCount = extractedDrafts.reduce(
    (sum, d) => sum + (Array.isArray(d.spellingFixes) ? d.spellingFixes.length : 0),
    0
  );
  const visibleDrafts = extractedDrafts
    .map((draft, idx) => ({ draft, idx }))
    .filter(({ draft }) => (!onlyNeedsReview ? true : Boolean(draft.needsReview)));

  return (
    <div className="space-y-6 font-sans">
      {/* 1. Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <Link
            to="/admin/quizzes"
            className="inline-flex items-center gap-1.5 font-sans text-xs text-text-secondary hover:text-white transition-colors mb-2"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to all quizzes</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <span className="px-2.5 py-1 bg-[#11151D] border border-white/10 font-sans text-xs font-semibold text-[#A855F7]">
              Week {quiz.weekNumber < 10 ? `0${quiz.weekNumber}` : quiz.weekNumber}
            </span>
            <h1 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight">
              {quiz.title}
            </h1>
            {isLive && (
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/30 font-sans text-xs">
                Live
              </span>
            )}
            {isDraft && (
              <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30 font-sans text-xs">
                Draft
              </span>
            )}
            {isClosed && (
              <span className="px-2 py-0.5 bg-zinc-800 text-zinc-300 font-sans text-xs border border-zinc-700">
                Closed
              </span>
            )}
          </div>
        </div>

        {/* Quick status actions */}
        <div className="flex items-center gap-2">
          {isDraft && (
            <button
              onClick={async () => {
                if (window.confirm('Publish quiz and make LIVE for students?')) {
                  const res = await quizService.publishQuiz(id);
                  if (res.data?.success) fetchQuiz();
                }
              }}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-sans text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Make live</span>
            </button>
          )}

          {isLive && (
            <button
              onClick={async () => {
                if (window.confirm('Close quiz for new attempts?')) {
                  const res = await quizService.closeQuiz(id);
                  if (res.data?.success) fetchQuiz();
                }
              }}
              className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-sans text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Close quiz</span>
            </button>
          )}

          <Link
            to={`/quizzes/${id}/leaderboard`}
            target="_blank"
            className="px-3.5 py-2 bg-[#1B2230] hover:bg-[#252E42] border border-white/20 text-white font-sans text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Eye className="w-3.5 h-3.5 text-[#FF9800]" />
            <span>Public view</span>
          </Link>
        </div>
      </div>

      {/* Success banner */}
      {saveSuccess && (
        <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 text-xs font-sans flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>{saveSuccess}</span>
          </div>
          <button onClick={() => setSaveSuccess('')} className="text-text-secondary hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. Navigation Tabs */}
      <div className="flex flex-wrap border-b border-white/10 font-sans text-xs">
        {[
          { id: 'questions', label: `Questions (${quiz.questions ? quiz.questions.length : 0})` },
          { id: 'pdf_import', label: 'PDF question import' },
          { id: 'settings', label: 'Quiz settings' },
          { id: 'participants', label: `Participants (${quiz.totalAttempts || 0})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              if (tab.id === 'participants') loadParticipants();
            }}
            className={`px-4 sm:px-6 py-3 border-b-2 font-semibold transition-colors ${
              activeTab === tab.id
                ? 'border-[#A855F7] text-white bg-white/5'
                : 'border-transparent text-text-secondary hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3. TAB 1: QUESTIONS MANAGER & BUILDER */}
      {activeTab === 'questions' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-white">
              Quiz questions list
            </h3>
            <button
              onClick={() => {
                resetQuestionForm();
                setShowAddQuestion(!showAddQuestion);
              }}
              className="px-3.5 py-1.5 bg-[#A855F7] hover:bg-[#9333EA] text-white font-sans text-xs font-semibold transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddQuestion ? 'Close form' : 'Add question'}</span>
            </button>
          </div>

          {showAddQuestion && (
            <div className="p-6 bg-[#11151D] border-2 border-[#A855F7]/40 shadow-xl space-y-4 font-sans text-xs">
              <h4 className="font-display text-sm font-bold text-white">
                {editingQuestionId ? 'Edit question' : 'Add new MCQ question'}
              </h4>

              <form onSubmit={handleSaveQuestion} className="space-y-4">
                <div>
                  <label className="block text-text-secondary font-medium mb-1">Question text *</label>
                  <textarea
                    value={questionForm.questionText}
                    onChange={(e) => setQuestionForm({ ...questionForm, questionText: e.target.value })}
                    rows={3}
                    placeholder="e.g. Which AWS service provides a fully managed relational database with automated backups?"
                    className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-text-secondary font-medium mb-1">
                    Options & correct answer selection *
                  </label>
                  {questionForm.options.map((opt, optIdx) => (
                    <div key={optIdx} className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5 cursor-pointer text-text-secondary hover:text-white shrink-0">
                        <input
                          type="radio"
                          name="correctOptionRadio"
                          checked={questionForm.correctOption === optIdx}
                          onChange={() => setQuestionForm({ ...questionForm, correctOption: optIdx })}
                          className="accent-[#A855F7]"
                        />
                        <span className="font-bold w-4">{String.fromCharCode(65 + optIdx)}:</span>
                      </label>
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const newOpts = [...questionForm.options];
                          newOpts[optIdx] = e.target.value;
                          setQuestionForm({ ...questionForm, options: newOpts });
                        }}
                        placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                        className={`flex-1 bg-[#1B2230] border p-2 text-white focus:outline-none ${
                          questionForm.correctOption === optIdx
                            ? 'border-emerald-500/60 bg-emerald-950/20'
                            : 'border-white/20 focus:border-[#A855F7]'
                        }`}
                        required
                      />
                    </div>
                  ))}
                  <p className="text-xs text-text-secondary">
                    Select the radio button next to the correct answer.
                  </p>
                </div>

                <div>
                  <label className="block text-text-secondary font-medium mb-1">
                    AWS explanation / architecture rationale (optional)
                  </label>
                  <textarea
                    value={questionForm.explanation}
                    onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })}
                    rows={2}
                    placeholder="e.g. Amazon RDS manages provisioning, patching, backup, and high-availability failover."
                    className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                  />
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={resetQuestionForm}
                    className="px-4 py-2 border border-white/20 text-text-secondary hover:text-white"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#A855F7] hover:bg-[#9333EA] text-white font-semibold transition-colors"
                  >
                    {editingQuestionId ? 'Update question' : 'Save question'}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="space-y-4">
            {(!quiz.questions || quiz.questions.length === 0) ? (
              <div className="p-12 text-center bg-[#1B2230] border border-dashed border-white/15 text-text-secondary font-sans text-xs">
                No questions added to this quiz yet. Add a question above or import from PDF.
              </div>
            ) : (
              quiz.questions.map((q, idx) => (
                <div key={q._id || idx} className="p-5 bg-[#1B2230] border border-white/15 font-sans text-xs">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-[#11151D] border border-white/10 text-[#A855F7] font-bold">
                        Q{idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEditQuestion(q)}
                        className="p-1 bg-white/5 hover:bg-[#A855F7] hover:text-white text-text-secondary transition-colors"
                        title="Edit Question"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteQuestion(q._id)}
                        className="p-1 bg-red-950/40 hover:bg-red-600 text-red-300 hover:text-white transition-colors"
                        title="Delete Question"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-white text-sm font-medium mb-4 leading-relaxed">
                    {q.questionText}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                    {q.options.map((opt, oIdx) => {
                      const isCorrect = q.correctOption === oIdx;
                      return (
                        <div
                          key={oIdx}
                          className={`p-2.5 border flex items-center justify-between ${
                            isCorrect
                              ? 'bg-emerald-950/20 border-emerald-500/50 text-emerald-200 font-semibold'
                              : 'bg-[#11151D] border-white/10 text-zinc-300'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-bold">{String.fromCharCode(65 + oIdx)}.</span>
                            <span>{opt}</span>
                          </div>
                          {isCorrect && (
                            <span className="text-emerald-400 font-bold text-xs">
                              [Key]
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <div className="p-2.5 bg-[#11151D] border-l-2 border-[#A855F7] text-text-secondary text-xs leading-relaxed">
                      <span className="text-[#A855F7] font-semibold">Explanation:</span> {q.explanation}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 4. TAB 2: PDF IMPORT WORKFLOW (HYBRID PARSER + REVIEW UI) */}
      {activeTab === 'pdf_import' && (
        <div className="space-y-6 font-sans text-xs">
          {/* Upload Area */}
          <div className="p-8 bg-[#11151D] border-2 border-dashed border-white/20 text-center">
            <UploadCloud className="w-12 h-12 text-[#A855F7] mx-auto mb-3" />
            <h4 className="font-display text-sm font-bold text-white mb-1">
              Upload AWS questions PDF
            </h4>
            <p className="text-text-secondary text-xs max-w-md mx-auto mb-4">
              Hybrid parser extracts MCQs with AI + rule fallback, flags spelling fixes and missing answer keys into staging drafts for review.
            </p>

            <form onSubmit={handlePdfUpload} className="flex flex-col items-center gap-4">
              <input
                type="file"
                ref={fileInputRef}
                accept="application/pdf"
                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                className="hidden"
              />

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-[#1B2230] hover:bg-[#252E42] border border-white/20 text-white"
                >
                  {pdfFile ? pdfFile.name : 'Choose PDF file'}
                </button>

                <button
                  type="submit"
                  disabled={!pdfFile || extracting}
                  className="px-5 py-2 bg-[#A855F7] hover:bg-[#9333EA] text-white font-semibold transition-colors disabled:opacity-40"
                >
                  {extracting ? 'Parsing PDF...' : 'Extract questions'}
                </button>
              </div>

              {pdfFile && (
                <span className="text-emerald-400 text-xs">
                  Selected: {pdfFile.name} ({(pdfFile.size / 1024).toFixed(1)} KB)
                </span>
              )}
            </form>
          </div>

          {/* Engine & Fallback Banner */}
          {extractStats && (
            <div
              className={`p-3.5 border flex flex-wrap items-center justify-between gap-3 ${
                extractStats.parserEngine === 'gemini-hybrid'
                  ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                  : 'bg-amber-950/30 border-amber-500/40 text-amber-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {extractStats.parserEngine === 'gemini-hybrid' ? (
                  <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                )}
                <div>
                  <span className="font-semibold">
                    Engine: {extractStats.parserEngine}
                  </span>
                  {extractStats.parserEngine !== 'gemini-hybrid' && (
                    <span className="text-amber-300/90 ml-2">
                      — Offline rule parser used; verify answers & spelling before publishing.
                    </span>
                  )}
                  {extractStats.fallbackReason && (
                    <div className="text-[11px] opacity-80 mt-0.5">
                      Fallback reason: {extractStats.fallbackReason}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="px-2 py-0.5 bg-white/10 border border-white/15">
                  Total: {extractStats.total}
                </span>
                <span className="px-2 py-0.5 bg-amber-500/20 border border-amber-500/30 text-amber-200">
                  Needs review: {draftReviewCount}
                </span>
                <span className="px-2 py-0.5 bg-sky-500/20 border border-sky-500/30 text-sky-200">
                  Spelling fixes: {draftSpellingFixCount}
                </span>
              </div>
            </div>
          )}

          {/* Staging Drafts Review Section */}
          {extractedDrafts.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div>
                  <h4 className="font-display text-sm font-bold text-white">
                    Parsed questions draft ({extractedDrafts.length})
                  </h4>
                  <p className="text-xs text-text-secondary">
                    Review spelling fixes, verify answer keys, and approve into {quiz.title}.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {draftReviewCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setOnlyNeedsReview((v) => !v)}
                      className={`px-3 py-2 border text-xs font-semibold transition-colors ${
                        onlyNeedsReview
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-[#1B2230] border-white/20 text-text-secondary hover:text-white'
                      }`}
                    >
                      {onlyNeedsReview ? `Showing review (${draftReviewCount})` : `Filter review (${draftReviewCount})`}
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={approvingDrafts}
                    onClick={handleApproveDrafts}
                    className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-white font-semibold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>{approvingDrafts ? 'Approving...' : 'Approve & add to quiz'}</span>
                  </button>
                </div>
              </div>

              {draftReviewCount > 0 && (
                <div className="p-3 bg-amber-950/30 border border-amber-500/40 text-amber-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    {draftReviewCount} question(s) still need review. Selecting the radio button next to the correct option marks that draft as verified.
                  </span>
                </div>
              )}

              <div className="space-y-4">
                {visibleDrafts.map(({ draft, idx: dIdx }) => (
                  <div
                    key={draft._id || dIdx}
                    className={`p-4 bg-[#1B2230] border space-y-3 ${
                      draft.needsReview ? 'border-amber-500/60' : 'border-emerald-500/30'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#A855F7]">
                          Q{draft.questionNumber || dIdx + 1}
                        </span>
                        <span className="px-2 py-0.5 bg-[#11151D] border border-white/10 text-[11px] text-zinc-300">
                          Confidence: {draft.confidence || 'medium'}
                        </span>
                        {draft.needsReview ? (
                          <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 text-[11px] font-semibold border border-amber-500/40">
                            Needs review
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold border border-emerald-500/40">
                            Verified
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeDraftAt(dIdx)}
                        className="p-1 bg-red-950/40 hover:bg-red-600 text-red-300 hover:text-white transition-colors"
                        title="Discard draft"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Review reasons */}
                    {Array.isArray(draft.reviewReasons) && draft.reviewReasons.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {draft.reviewReasons.map((reason, rIdx) => (
                          <span
                            key={rIdx}
                            className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px]"
                          >
                            {reason}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Spelling fixes */}
                    {Array.isArray(draft.spellingFixes) && draft.spellingFixes.length > 0 && (
                      <div className="p-2 bg-[#11151D] border border-sky-500/30 text-[11px] text-sky-200 flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sky-300">Spelling fixes:</span>
                        {draft.spellingFixes.map((fix, fIdx) => (
                          <span key={fIdx} className="px-1.5 py-0.5 bg-sky-500/15 border border-sky-500/25">
                            {fix.original} → <strong>{fix.corrected}</strong>
                          </span>
                        ))}
                      </div>
                    )}

                    <input
                      type="text"
                      value={draft.questionText || ''}
                      onChange={(e) =>
                        updateDraftField(dIdx, { questionText: e.target.value })
                      }
                      className="w-full bg-[#11151D] border border-white/15 text-white p-2 focus:outline-none focus:border-[#A855F7]"
                    />

                    <div className="space-y-2">
                      {(draft.options || []).map((opt, oIdx) => (
                        <div key={oIdx} className="flex items-center gap-2">
                          <label className="flex items-center gap-1 cursor-pointer">
                            <input
                              type="radio"
                              name={`draftKey_${dIdx}`}
                              checked={draft.correctOption === oIdx}
                              onChange={() =>
                                updateDraftField(dIdx, {
                                  correctOption: oIdx,
                                  needsReview: false,
                                  reviewReasons: [],
                                })
                              }
                              className="accent-[#A855F7]"
                            />
                            <span className="font-bold w-4">{String.fromCharCode(65 + oIdx)}</span>
                          </label>

                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const nextOpts = [...(draft.options || [])];
                              nextOpts[oIdx] = e.target.value;
                              updateDraftField(dIdx, { options: nextOpts });
                            }}
                            className={`flex-1 bg-[#11151D] border p-1.5 text-white focus:outline-none ${
                              draft.correctOption === oIdx
                                ? 'border-emerald-500/50 bg-emerald-950/20'
                                : 'border-white/10 focus:border-[#A855F7]'
                            }`}
                          />
                        </div>
                      ))}
                    </div>

                    <input
                      type="text"
                      value={draft.explanation || ''}
                      onChange={(e) =>
                        updateDraftField(dIdx, { explanation: e.target.value })
                      }
                      placeholder="Explanation (optional)"
                      className="w-full bg-[#11151D] border border-white/10 text-zinc-300 p-2 text-[11px] focus:outline-none focus:border-[#A855F7]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. TAB 3: QUIZ SETTINGS & SCHEDULE */}
      {activeTab === 'settings' && (
        <div className="p-6 bg-[#11151D] border border-white/15 font-sans text-xs">
          <h4 className="font-display text-sm font-bold text-white mb-4">
            General quiz configuration
          </h4>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-text-secondary font-medium mb-1">Title *</label>
                <input
                  type="text"
                  value={settingsForm.title}
                  onChange={(e) => setSettingsForm({ ...settingsForm, title: e.target.value })}
                  className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-text-secondary font-medium mb-1">Week number *</label>
                <input
                  type="number"
                  min="1"
                  value={settingsForm.weekNumber}
                  onChange={(e) => setSettingsForm({ ...settingsForm, weekNumber: e.target.value })}
                  className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-text-secondary font-medium mb-1">AWS category</label>
                <input
                  type="text"
                  value={settingsForm.category}
                  onChange={(e) => setSettingsForm({ ...settingsForm, category: e.target.value })}
                  className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-text-secondary font-medium mb-1">Difficulty</label>
                <select
                  value={settingsForm.difficulty}
                  onChange={(e) => setSettingsForm({ ...settingsForm, difficulty: e.target.value })}
                  className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label className="block text-text-secondary font-medium mb-1">Duration (minutes)</label>
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={settingsForm.durationMinutes}
                  onChange={(e) => setSettingsForm({ ...settingsForm, durationMinutes: e.target.value })}
                  className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-text-secondary font-medium mb-1">Description</label>
              <textarea
                value={settingsForm.description}
                onChange={(e) => setSettingsForm({ ...settingsForm, description: e.target.value })}
                rows={3}
                className="w-full bg-[#1B2230] border border-white/20 text-white p-2.5 focus:border-[#A855F7] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <label className="flex items-center gap-2 p-3 bg-[#1B2230] border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.answerReviewEnabled}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, answerReviewEnabled: e.target.checked })
                  }
                  className="accent-[#A855F7] w-4 h-4"
                />
                <div>
                  <div className="text-white font-semibold">Enable answer explanations</div>
                  <div className="text-xs text-text-secondary">
                    Allow students to view full answers and explanations after submitting.
                  </div>
                </div>
              </label>

              <label className="flex items-center gap-2 p-3 bg-[#1B2230] border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.leaderboardVisibility}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, leaderboardVisibility: e.target.checked })
                  }
                  className="accent-[#A855F7] w-4 h-4"
                />
                <div>
                  <div className="text-white font-semibold">Public leaderboard</div>
                  <div className="text-xs text-text-secondary">
                    Show rankings on public website /quizzes/:id/leaderboard.
                  </div>
                </div>
              </label>
            </div>

            <div className="pt-4 border-t border-white/10 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#A855F7] hover:bg-[#9333EA] text-white font-semibold flex items-center gap-2 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Save quiz settings</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 6. TAB 4: PARTICIPANTS & LEADERBOARD CSV / EXCEL */}
      {activeTab === 'participants' && (
        <div className="space-y-4 font-sans text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
            <h4 className="font-display text-sm font-bold text-white">
              Student participants ({participants.length})
            </h4>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleExport('csv')}
                className="px-4 py-2 bg-[#FF9800] hover:bg-[#F57C00] text-black font-semibold flex items-center gap-1.5 transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('xlsx')}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Export Excel</span>
              </button>
            </div>
          </div>

          {loadingParticipants ? (
            <div className="py-12 text-center text-text-secondary">
              Querying participant attempts...
            </div>
          ) : participants.length === 0 ? (
            <div className="p-8 text-center bg-[#1B2230] border border-white/15 text-text-secondary">
              No students have attempted this quiz yet.
            </div>
          ) : (
            <div className="bg-[#1B2230] border border-white/15 overflow-x-auto">
              <table className="w-full text-left font-sans text-xs">
                <thead>
                  <tr className="bg-[#11151D] text-text-secondary border-b border-white/10 text-xs font-semibold">
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Roll number</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4 text-center">Score</th>
                    <th className="py-3 px-4 text-center">Accuracy</th>
                    <th className="py-3 px-4 text-center">Time taken</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {participants.map((p, idx) => (
                    <tr key={p._id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-4 font-bold text-white">#{idx + 1}</td>
                      <td className="py-3 px-4 text-white font-medium">{p.participantName}</td>
                      <td className="py-3 px-4 text-text-secondary">{p.rollNumber}</td>
                      <td className="py-3 px-4 text-text-secondary">{p.email}</td>
                      <td className="py-3 px-4 text-center text-emerald-400 font-bold">{p.score} pts</td>
                      <td className="py-3 px-4 text-center text-text-secondary">{p.percentage}%</td>
                      <td className="py-3 px-4 text-center text-text-secondary">{p.timeTaken}s</td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 font-semibold text-xs capitalize">
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
export default AdminQuizEditor;