import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  CheckCircle2,
  Download,
  ExternalLink,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Edit2,
  AlertCircle,
  FileCheck2,
  Printer
} from 'lucide-react';
import { reportApi } from '../../services/reportApi';
import {
  ReportStatusBadge,
  AuthReportImage,
  InstitutionalHeaderBar,
  ReportMarkdownRenderer,
  ReportValidationBanner,
  formatBytes
} from '../../components/reports/ReportShared';
import { useAuth } from '../../context/AuthContext';

export const AdminReportPreview = () => {
  const { id } = useParams();
  const { admin } = useAuth();

  const [report, setReport] = useState(null);
  const [validation, setValidation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [approving, setApproving] = useState(false);
  const [busyAi, setBusyAi] = useState('');
  const [editingMode, setEditingMode] = useState(false);
  const [posterPdfPreviewUrl, setPosterPdfPreviewUrl] = useState('');
  const [brokenPhotoUrls, setBrokenPhotoUrls] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      const res = await reportApi.getReport(id);
      if (res?.success) {
        setReport(res.report);
        setValidation(res.validation || null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load preview.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    const pdfUrl = report?.documents?.eventPosterPdf?.url;
    if (!pdfUrl) {
      setPosterPdfPreviewUrl('');
      return undefined;
    }
    reportApi
      .fetchPosterPreviewImageUrl(pdfUrl)
      .then((blobUrl) => {
        if (!active) {
          URL.revokeObjectURL(blobUrl);
          return;
        }
        objectUrl = blobUrl;
        setPosterPdfPreviewUrl(blobUrl);
      })
      .catch(() => {
        if (active) setPosterPdfPreviewUrl('');
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [report?.documents?.eventPosterPdf?.url]);

  const saveReportChanges = async (nextStatus = null) => {
    try {
      setSaving(true);
      setError('');
      const payload = {
        reportTitle: report.reportTitle,
        overview: report.overview,
        objective: report.objective,
        structure: report.structure,
        topicsCovered: report.topicsCovered,
        sessionHighlights: report.sessionHighlights,
        feedbackAndTakeaways: report.feedbackAndTakeaways,
        proposalLetter: report.proposalLetter,
        organizingTeam: report.organizingTeam,
        documents: report.documents,
        aiDrafts: report.aiDrafts,
        pdfConfig: report.pdfConfig,
        ...(nextStatus ? { status: nextStatus } : {})
      };
      const res = await reportApi.updateReport(id, payload);
      if (res?.success && res.report) {
        setReport(res.report);
        setValidation(res.validation || null);
        setSuccess(nextStatus === 'Draft' ? 'Saved as Draft.' : 'Preview configuration saved.');
        return res.report;
      }
      return report;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save changes.');
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleApproveFinal = async () => {
    try {
      setApproving(true);
      setError('');
      await saveReportChanges();
      const res = await reportApi.approveReport(id);
      if (res?.success && res.report) {
        setReport(res.report);
        setValidation(res.validation || null);
        setSuccess('Report approved and verified ready for official PDF export.');
      }
    } catch (err) {
      if (err.response?.data?.validation) {
        setValidation(err.response.data.validation);
      }
      setError(err.response?.data?.message || 'Approval blocked: check missing sections or metrics clarification.');
    } finally {
      setApproving(false);
    }
  };

  const handleGenerateAndDownload = async (downloadImmediately = false) => {
    try {
      setGeneratingPdf(true);
      setError('');
      await saveReportChanges();
      const res = await reportApi.generatePdf(id);
      if (res?.success && res.report) {
        setReport(res.report);
        setSuccess(res.message);
        if (downloadImmediately) {
          await reportApi.downloadPdf(id, {
            version: res.versionEntry?.version,
            filename: res.versionEntry?.filename || `${res.report.reportCode}.pdf`
          });
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'PDF generation failed.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleOpenPdfTab = async () => {
    try {
      const url = await reportApi.fetchPdfBlobUrl(id);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not open PDF stream.');
    }
  };

  const handlePrintOfficialPdf = async () => {
    try {
      setGeneratingPdf(true);
      setError('');
      await saveReportChanges();
      const res = await reportApi.generatePdf(id);
      if (res?.success && res.report) {
        setReport(res.report);
      }
      const pdfUrl = await reportApi.fetchPdfBlobUrl(id);
      const printFrame = document.createElement('iframe');
      printFrame.style.position = 'fixed';
      printFrame.style.right = '0';
      printFrame.style.bottom = '0';
      printFrame.style.width = '0';
      printFrame.style.height = '0';
      printFrame.style.border = '0';
      printFrame.src = pdfUrl;
      printFrame.onload = () => {
        try {
          printFrame.contentWindow?.focus();
          printFrame.contentWindow?.print();
        } catch {
          window.open(pdfUrl, '_blank', 'noopener,noreferrer');
        }
        setTimeout(() => {
          printFrame.remove();
          URL.revokeObjectURL(pdfUrl);
        }, 60000);
      };
      document.body.appendChild(printFrame);
      setSuccess('Prepared official server-generated PDF for clean A4 printing (no browser headers or viewer toolbars).');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to prepare official PDF for printing.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleRegenerateAi = async (sectionKey) => {
    try {
      setBusyAi(sectionKey);
      setError('');
      await saveReportChanges();
      const res = await reportApi.generateAiSection(id, sectionKey);
      if (res?.success && res.report) {
        setReport(res.report);
        setSuccess(`Regenerated ${sectionKey} draft.`);
        loadReport();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'AI regeneration failed.');
    } finally {
      setBusyAi('');
    }
  };

  const toggleInclude = (key) => {
    setReport((prev) => ({
      ...prev,
      pdfConfig: {
        ...prev.pdfConfig,
        includeSections: {
          ...prev.pdfConfig?.includeSections,
          [key]: !prev.pdfConfig?.includeSections?.[key]
        }
      }
    }));
  };

  const toggleSourceMode = (key, mode) => {
    setReport((prev) => ({
      ...prev,
      pdfConfig: {
        ...prev.pdfConfig,
        sectionSourceMode: {
          ...prev.pdfConfig?.sectionSourceMode,
          [key]: mode
        }
      }
    }));
  };

  const movePhoto = (idx, dir) => {
    setReport((prev) => {
      const list = [...(prev.documents?.photographs || [])];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return {
        ...prev,
        documents: {
          ...prev.documents,
          photographs: list.map((p, i) => ({ ...p, displayOrder: i }))
        }
      };
    });
  };

  if (loading) {
    return <div className="p-10 text-center text-text-secondary text-xs">Loading Official A4 Report Preview...</div>;
  }

  if (!report) {
    return (
      <div className="p-8 bg-[#1B2230] border border-white/15 text-xs space-y-3">
        <p className="text-red-400">{error || 'Report not found.'}</p>
        <Link to="/admin/reports" className="btn-secondary inline-flex py-1.5 px-3">Back</Link>
      </div>
    );
  }

  const canApprove = admin?.role === 'superadmin' || admin?.role === 'admin';
  const include = report.pdfConfig?.includeSections || {};
  const sourceMode = report.pdfConfig?.sectionSourceMode || {};
  const headerCfg = report.pdfConfig?.instituteHeader || {};
  const ov = report.overview || {};
  const obj = report.objective || {};
  const st = report.structure || {};
  const fb = report.feedbackAndTakeaways || {};
  const tm = report.organizingTeam || {};
  const docs = report.documents || {};

  const formatPerson = (p) =>
    p?.name
      ? [p.name, p.designation, p.year && p.branch ? `${p.year} (${p.branch})` : p.department]
          .filter(Boolean)
          .join(' — ')
      : '';

  const teamRows = [
    ['AWS SBG Leader', formatPerson(tm.awsSbgLeader)],
    ['Faculty Advisor', formatPerson(tm.facultyAdvisor)],
    ['Event & Management Head', formatPerson(tm.eventManagementHead)],
    ['Technical Head', formatPerson(tm.technicalHead)],
    ['Community & Outreach Head', formatPerson(tm.communityOutreachHead)],
    ['Marketing & Sponsorship Head', formatPerson(tm.marketingSponsorshipHead)],
    ['Content & Design Head', formatPerson(tm.contentDesignHead)],
    ...(Array.isArray(tm.volunteers) && tm.volunteers.length > 0
      ? [[
          'Volunteers',
          tm.volunteers.filter((p) => p?.name).map((p) => [p.name, p.role].filter(Boolean).join(' — ')).join(', ')
        ]]
      : []),
    ...(Array.isArray(tm.additionalContributors) && tm.additionalContributors.length > 0
      ? [[
          'Additional Contributors',
          tm.additionalContributors
            .filter((p) => p?.name)
            .map((p) => [p.name, p.role, p.organization].filter(Boolean).join(' — '))
            .join('\n')
        ]]
      : [])
  ].filter(([, val]) => val && String(val).trim() !== '');

  const presenterRows = Array.isArray(tm.sessionPresenters)
    ? tm.sessionPresenters
        .filter((p) => p?.name)
        .map((p, idx) => [
          tm.sessionPresenters.length === 1 ? 'Resource Person' : `Presenter ${idx + 1}`,
          [p.name, p.designation, p.organization, p.isExternal ? '(External Speaker)' : '']
            .filter(Boolean)
            .join(' — ')
        ])
    : [];

  const attachmentRows = [
    docs.attendanceSheet?.originalName ? ['Attendance Sheet', docs.attendanceSheet] : null,
    ...(docs.feedbackDocuments || []).map((d) => ['Feedback Document', d]),
    ...(docs.presentationSlides || []).map((d) => ['Presentation Slides', d]),
    ...(docs.additionalDocuments || []).map((d) => ['Additional Document', d])
  ].filter(Boolean);

  return (
    <div className="space-y-6 font-sans text-xs">
      {/* Header Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-white/10 print:hidden">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Link to={`/admin/reports/${id}`} className="inline-flex items-center gap-1.5 text-text-secondary hover:text-white">
              <ArrowLeft className="w-3.5 h-3.5 text-[#A855F7]" />
              <span>Report Dossier</span>
            </Link>
            <Link to={`/admin/reports/${id}/edit`} className="inline-flex items-center gap-1 text-yellow-400 hover:underline">
              <Edit2 className="w-3 h-3" />
              <span>Full Form Editor</span>
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-white">Report Preview &amp; Official PDF Studio</h1>
            <ReportStatusBadge status={report.status} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditingMode((prev) => !prev)}
            className="btn-secondary py-2 px-3"
          >
            <Edit2 className="w-3.5 h-3.5 text-yellow-400" />
            <span>{editingMode ? 'Done Inline Edit' : 'Edit Inline'}</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => saveReportChanges('Draft')}
            className="btn-secondary py-2 px-3"
          >
            <Save className="w-3.5 h-3.5 text-[#A855F7]" />
            <span>{saving ? 'Saving...' : 'Save as Draft'}</span>
          </button>

          {canApprove && (
            <button
              type="button"
              disabled={approving}
              onClick={handleApproveFinal}
              className="py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{approving ? 'Validating...' : 'Approve Final Report'}</span>
            </button>
          )}

          <button
            type="button"
            disabled={generatingPdf}
            onClick={() => handleGenerateAndDownload(true)}
            className="btn-primary py-2 px-4"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{generatingPdf ? 'Building A4 PDF...' : 'Generate & Download PDF'}</span>
          </button>

          <button
            type="button"
            disabled={generatingPdf}
            onClick={handlePrintOfficialPdf}
            className="btn-secondary py-2 px-3 disabled:opacity-50"
            title="Prints the controlled server-generated A4 PDF without browser headers, URLs, or viewer toolbars"
          >
            <Printer className="w-3.5 h-3.5 text-white" />
            <span>{generatingPdf ? 'Preparing PDF...' : 'Print Official PDF'}</span>
          </button>

          {report.currentPdf?.gridFsFileId && (
            <button
              type="button"
              onClick={handleOpenPdfTab}
              className="btn-secondary py-2 px-3"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#C084FC]" />
              <span>View PDF Tab</span>
            </button>
          )}
        </div>
      </div>

      {success && (
        <div className="p-3 bg-[#A855F7]/15 border border-[#A855F7]/40 text-white flex items-center gap-2 print:hidden">
          <FileCheck2 className="w-4 h-4 text-[#A855F7]" />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-300 flex items-center gap-2 print:hidden">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <ReportValidationBanner validation={validation} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start print:block">
        {/* Left Controls Sidebar */}
        <div className="xl:col-span-4 space-y-4 bg-[#1B2230] border border-white/15 p-4 xl:sticky xl:top-6 print:hidden">
          <h2 className="font-display text-sm font-bold text-white border-b border-white/10 pb-2">
            PDF Layout &amp; Section Controls
          </h2>

          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-[#C084FC]">Master Sequence Sections</div>
            {[
              ['overview', '1. Event Details'],
              ['objective', '2. Objective'],
              ['structure', '3. Event Structure'],
              ['topicsCovered', '4. Topics Covered'],
              ['sessionHighlights', '5. Session Highlights'],
              ['organizingTeam', '6. Organizing Team'],
              ['feedbackAndTakeaways', '7. Feedback & Takeaways'],
              ['conclusion', '8. Conclusion'],
              ['proposalLetter', '9. Proposal Letter'],
              ['supportingDocuments', '10. Supporting Documents & Poster'],
              ['glimpsesGallery', '11. Glimpses Photo Gallery']
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between p-2 bg-[#11151D] border border-white/10 cursor-pointer">
                <span className="text-white">{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(include[key])}
                  onChange={() => toggleInclude(key)}
                  className="accent-[#A855F7] w-4 h-4"
                />
              </label>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="text-[11px] font-semibold text-[#C084FC]">AI Section Controls</div>
            {[
              ['objective', '2. Objective'],
              ['sessionHighlights', '5. Session Highlights'],
              ['feedbackAndTakeaways', '7. Feedback & Takeaways'],
              ['conclusion', '8. Conclusion']
            ].map(([key, label]) => (
              <div key={key} className="p-2.5 bg-[#11151D] border border-white/10 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-white font-semibold">{label}</span>
                  <button
                    type="button"
                    disabled={busyAi === key}
                    onClick={() => handleRegenerateAi(key)}
                    className="text-[11px] text-[#C084FC] hover:underline inline-flex items-center gap-1"
                  >
                    <RefreshCw className={`w-3 h-3 ${busyAi === key ? 'animate-spin' : ''}`} />
                    <span>Regenerate</span>
                  </button>
                </div>
                <select
                  value={sourceMode[key] || 'manual'}
                  onChange={(e) => toggleSourceMode(key, e.target.value)}
                  className="w-full px-2 py-1 bg-[#171C26] border border-white/15 text-white text-[11px]"
                >
                  <option value="manual">Render Manual Source</option>
                  <option value="ai">Render AI Draft</option>
                </select>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="text-[11px] font-semibold text-[#C084FC]">Institute Header Settings</div>
            <input
              type="text"
              value={headerCfg.instituteName || ''}
              onChange={(e) =>
                setReport((prev) => ({
                  ...prev,
                  pdfConfig: {
                    ...prev.pdfConfig,
                    instituteHeader: { ...prev.pdfConfig?.instituteHeader, instituteName: e.target.value }
                  }
                }))
              }
              placeholder="Institute name"
              className="w-full px-2.5 py-1.5 bg-[#11151D] border border-white/15 text-white"
            />
            <input
              type="text"
              value={headerCfg.departmentName || ''}
              onChange={(e) =>
                setReport((prev) => ({
                  ...prev,
                  pdfConfig: {
                    ...prev.pdfConfig,
                    instituteHeader: { ...prev.pdfConfig?.instituteHeader, departmentName: e.target.value }
                  }
                }))
              }
              placeholder="Department name"
              className="w-full px-2.5 py-1.5 bg-[#11151D] border border-white/15 text-white"
            />
            <input
              type="url"
              value={headerCfg.instituteLogoUrl || ''}
              onChange={(e) =>
                setReport((prev) => ({
                  ...prev,
                  pdfConfig: {
                    ...prev.pdfConfig,
                    instituteHeader: {
                      ...prev.pdfConfig?.instituteHeader,
                      instituteLogoUrl: e.target.value,
                      usePlaceholderSlot: false
                    }
                  }
                }))
              }
              placeholder="Optional AIMT Logo URL (defaults to /aimt-logo.png)"
              className="w-full px-2.5 py-1.5 bg-[#11151D] border border-white/15 text-white"
            />
            <div className="grid grid-cols-2 gap-2 pt-1">
              <label className="text-[11px] text-text-secondary">
                Width ({headerCfg.instituteLogoWidth || 50}px)
                <input
                  type="range"
                  min={28}
                  max={72}
                  value={headerCfg.instituteLogoWidth || 50}
                  onChange={(e) =>
                    setReport((prev) => ({
                      ...prev,
                      pdfConfig: {
                        ...prev.pdfConfig,
                        instituteHeader: {
                          ...prev.pdfConfig?.instituteHeader,
                          instituteLogoWidth: Number(e.target.value)
                        }
                      }
                    }))
                  }
                  className="w-full accent-[#A855F7]"
                />
              </label>
              <label className="text-[11px] text-text-secondary">
                Height ({headerCfg.instituteLogoHeight || 50}px)
                <input
                  type="range"
                  min={28}
                  max={64}
                  value={headerCfg.instituteLogoHeight || 50}
                  onChange={(e) =>
                    setReport((prev) => ({
                      ...prev,
                      pdfConfig: {
                        ...prev.pdfConfig,
                        instituteHeader: {
                          ...prev.pdfConfig?.instituteHeader,
                          instituteLogoHeight: Number(e.target.value)
                        }
                      }
                    }))
                  }
                  className="w-full accent-[#A855F7]"
                />
              </label>
            </div>
            <label className="flex items-center justify-between text-[11px] text-white cursor-pointer pt-1">
              <span>Show Placeholder Slot Instead</span>
              <input
                type="checkbox"
                checked={Boolean(headerCfg.usePlaceholderSlot)}
                onChange={(e) =>
                  setReport((prev) => ({
                    ...prev,
                    pdfConfig: {
                      ...prev.pdfConfig,
                      instituteHeader: {
                        ...prev.pdfConfig?.instituteHeader,
                        usePlaceholderSlot: e.target.checked
                      }
                    }
                  }))
                }
                className="accent-[#A855F7]"
              />
            </label>
          </div>
        </div>

        {/* Right Official A4 Sheet (1:1 Mirror of PDF Master Structure) */}
        <div className="xl:col-span-8 bg-white text-slate-900 border border-slate-300 shadow-lg print:shadow-none print:border-0 p-6 sm:p-10 space-y-6">
          {/* INSTITUTIONAL HEADER */}
          <InstitutionalHeaderBar headerCfg={headerCfg} />

          {/* SINGLE CLEAR EVENT REPORT TITLE BLOCK */}
          <div className="text-center space-y-1 border-b border-slate-200 pb-4">
            <div className="text-[11px] font-bold text-[#7E22CE] uppercase tracking-wider">
              Official Event Report • {report.reportCode} (v{report.version || 1}){ov.eventDate ? ` • ${ov.eventDate}` : ''}
            </div>
            {editingMode ? (
              <input
                type="text"
                value={report.reportTitle}
                onChange={(e) => setReport((prev) => ({ ...prev, reportTitle: e.target.value }))}
                className="w-full text-center font-display text-xl sm:text-2xl font-bold text-slate-900 border border-[#7E22CE] px-2 py-1"
              />
            ) : (
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                {report.reportTitle || ov.eventName}
              </h2>
            )}
          </div>

          {/* 1. EVENT DETAILS */}
          {include.overview !== false && (
            <div className="space-y-2">
              <h3 className="font-bold text-sm text-slate-900 border-l-4 border-[#7E22CE] pl-2.5 pb-1 border-b border-slate-200">
                1. EVENT DETAILS
              </h3>
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <tbody>
                  {[
                    ['Event Name', ov.eventName],
                    ['Event Date', ov.eventDate],
                    ['Event Time', ov.eventTime],
                    ['Mode', ov.mode],
                    ['Platform / Venue', ov.platformOrVenue],
                    ['Duration', ov.duration],
                    ['Organized By', ov.organizedBy],
                    ['Confirmed Registrations', typeof ov.registeredCount === 'number' ? String(ov.registeredCount) : 'Not Recorded'],
                    ['Verified Attendance', typeof ov.attendedCount === 'number' ? String(ov.attendedCount) : 'Not Recorded'],
                    ['Certificates Issued', typeof ov.certificatesIssued === 'number' ? String(ov.certificatesIssued) : 'Not Recorded'],
                    ...(ov.metricsClarification ? [['Metrics Clarification', ov.metricsClarification]] : [])
                  ].map(([label, val]) => (
                    <tr key={label} className="border-b border-slate-300">
                      <td className="w-44 bg-slate-50 font-semibold text-slate-800 px-3 py-1.5 border-r border-slate-300">
                        {label}
                      </td>
                      <td className="px-3 py-1.5 text-slate-900">{val || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 2. OBJECTIVE */}
          {include.objective !== false && (
            <div className="space-y-2">
              <h3 className="font-bold text-sm text-slate-900 border-l-4 border-[#7E22CE] pl-2.5 pb-1 border-b border-slate-200">
                2. OBJECTIVE
              </h3>
              {editingMode ? (
                sourceMode.objective === 'ai' ? (
                  <textarea
                    rows={4}
                    value={report.aiDrafts?.objective?.content || ''}
                    onChange={(e) =>
                      setReport((prev) => ({
                        ...prev,
                        aiDrafts: {
                          ...prev.aiDrafts,
                          objective: { ...(prev.aiDrafts?.objective || {}), content: e.target.value, editedByUser: true }
                        }
                      }))
                    }
                    className="w-full p-2 border border-slate-300 bg-slate-50 text-slate-900 text-xs"
                  />
                ) : (
                  <textarea
                    rows={3}
                    value={obj.primaryObjective || ''}
                    onChange={(e) =>
                      setReport((prev) => ({
                        ...prev,
                        objective: { ...prev.objective, primaryObjective: e.target.value }
                      }))
                    }
                    className="w-full p-2 border border-slate-300 text-slate-900 text-xs"
                  />
                )
              ) : sourceMode.objective === 'ai' && report.aiDrafts?.objective?.content ? (
                <ReportMarkdownRenderer text={report.aiDrafts.objective.content} />
              ) : (
                <div className="space-y-2 text-xs text-slate-800">
                  {obj.primaryObjective && <ReportMarkdownRenderer text={obj.primaryObjective} />}
                  {(obj.additionalObjectives || []).length > 0 && (
                    <div>
                      <div className="font-bold text-slate-900 mb-1">Additional Objectives:</div>
                      <ul className="list-disc pl-5 space-y-0.5">
                        {obj.additionalObjectives.map((o, i) => <li key={i}>{o}</li>)}
                      </ul>
                    </div>
                  )}
                  {(obj.expectedOutcomes || []).length > 0 && (
                    <div>
                      <div className="font-bold text-slate-900 mb-1">Expected Outcomes:</div>
                      <ul className="list-disc pl-5 space-y-0.5">
                        {obj.expectedOutcomes.map((o, i) => <li key={i}>{o}</li>)}
                      </ul>
                    </div>
                  )}
                  {!obj.primaryObjective && !(obj.additionalObjectives || []).length && !(obj.expectedOutcomes || []).length && (
                    <p className="text-slate-500 italic">Objective details not provided.</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 3. EVENT STRUCTURE */}
          {include.structure !== false && (
            <div className="space-y-2">
              <h3 className="font-bold text-sm text-slate-900 border-l-4 border-[#7E22CE] pl-2.5 pb-1 border-b border-slate-200">
                3. EVENT STRUCTURE
              </h3>
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <tbody>
                  {[
                    ['Event Format', st.eventFormat],
                    ['Eligible Participants', st.eligibleParticipants],
                    ['Participating Departments', (st.participatingDepartments || []).filter(Boolean).join(', ')],
                    ['Prerequisites', st.prerequisites],
                    ['Certificate Information', st.certificateInformation]
                  ].map(([label, val]) => (
                    <tr key={label} className="border-b border-slate-300">
                      <td className="w-44 bg-slate-50 font-semibold text-slate-800 px-3 py-1.5 border-r border-slate-300">
                        {label}
                      </td>
                      <td className="px-3 py-1.5 text-slate-900">{val || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 4. TOPICS COVERED */}
          {include.topicsCovered !== false && (
            <div className="space-y-2">
              <h3 className="font-bold text-sm text-slate-900 border-l-4 border-[#7E22CE] pl-2.5 pb-1 border-b border-slate-200">
                4. TOPICS COVERED
              </h3>
              {(report.topicsCovered || []).filter((t) => t?.title).length === 0 ? (
                <p className="text-slate-500 italic">No verified topics recorded.</p>
              ) : (
                <ol className="list-decimal pl-5 space-y-2 text-slate-800">
                  {report.topicsCovered.filter((t) => t?.title).map((t, idx) => (
                    <li key={idx}>
                      <div className="font-semibold text-slate-900">{t.title}</div>
                      {(t.subtopics || []).length > 0 && (
                        <ul className="list-disc pl-5 text-slate-700 mt-0.5 space-y-0.5">
                          {t.subtopics.map((s, si) => <li key={si}>{s}</li>)}
                        </ul>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}

          {/* 5. SESSION HIGHLIGHTS */}
          {include.sessionHighlights !== false && (
            <div className="space-y-2">
              <h3 className="font-bold text-sm text-slate-900 border-l-4 border-[#7E22CE] pl-2.5 pb-1 border-b border-slate-200">
                5. SESSION HIGHLIGHTS
              </h3>
              {editingMode && sourceMode.sessionHighlights === 'ai' ? (
                <textarea
                  rows={4}
                  value={report.aiDrafts?.sessionHighlights?.content || ''}
                  onChange={(e) =>
                    setReport((prev) => ({
                      ...prev,
                      aiDrafts: {
                        ...prev.aiDrafts,
                        sessionHighlights: { ...(prev.aiDrafts?.sessionHighlights || {}), content: e.target.value, editedByUser: true }
                      }
                    }))
                  }
                  className="w-full p-2 border border-slate-300 bg-slate-50 text-slate-900 text-xs"
                />
              ) : sourceMode.sessionHighlights === 'ai' && report.aiDrafts?.sessionHighlights?.content ? (
                <ReportMarkdownRenderer text={report.aiDrafts.sessionHighlights.content} />
              ) : (report.sessionHighlights || []).filter((h) => h?.title || h?.description).length === 0 ? (
                <p className="text-slate-500 italic">No session highlights recorded.</p>
              ) : (
                <div className="space-y-2.5">
                  {report.sessionHighlights.filter((h) => h?.title || h?.description).map((h, i) => (
                    <div key={i} className="space-y-0.5">
                      <div className="font-bold text-slate-900">{i + 1}. {h.title}</div>
                      {h.description && <ReportMarkdownRenderer text={h.description} className="pl-3" />}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 6. SPEAKER(S) & 7. ORGANIZING TEAM */}
          {include.organizingTeam !== false && (
            <div className="space-y-4">
              {presenterRows.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-bold text-sm text-slate-900 border-l-4 border-[#7E22CE] pl-2.5 pb-1 border-b border-slate-200">
                    6. SPEAKER / RESOURCE PERSON(S)
                  </h3>
                  <table className="w-full border-collapse border border-slate-300 text-xs">
                    <tbody>
                      {presenterRows.map(([k, v], idx) => (
                        <tr key={idx} className="border-b border-slate-300">
                          <td className="w-48 bg-slate-50 font-semibold text-slate-800 px-3 py-1.5 border-r border-slate-300 align-top">{k}</td>
                          <td className="px-3 py-1.5 text-slate-900">{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="font-bold text-sm text-slate-900 border-l-4 border-[#7E22CE] pl-2.5 pb-1 border-b border-slate-200">
                  7. ORGANIZING TEAM
                </h3>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <tbody>
                    {teamRows.map(([role, name]) => (
                      <tr key={role} className="border-b border-slate-300">
                        <td className="w-48 bg-slate-50 font-semibold text-slate-800 px-3 py-1.5 border-r border-slate-300 align-top">
                          {role}
                        </td>
                        <td className="px-3 py-1.5 text-slate-900 whitespace-pre-line">{name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. FEEDBACK & TAKEAWAYS (Dedicated Visible Section) */}
          {include.feedbackAndTakeaways !== false && (() => {
            const hasManualFeedback = Boolean(
              String(fb.studentFeedback || '').trim() ||
                (fb.learningOutcomes || []).some((l) => String(l || '').trim()) ||
                (fb.keyTakeaways || []).some((k) => String(k || '').trim())
            );
            const aiFbText = report.aiDrafts?.feedbackAndTakeaways?.content || '';
            const showAiFb = Boolean(aiFbText) && (sourceMode.feedbackAndTakeaways === 'ai' || !hasManualFeedback);
            if (!hasManualFeedback && !showAiFb && !editingMode) return null;

            return (
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-slate-900 border-l-4 border-[#7E22CE] pl-2.5 pb-1 border-b border-slate-200">
                  7. FEEDBACK &amp; TAKEAWAYS
                </h3>
                {editingMode && sourceMode.feedbackAndTakeaways === 'ai' ? (
                  <textarea
                    rows={4}
                    value={aiFbText}
                    onChange={(e) =>
                      setReport((prev) => ({
                        ...prev,
                        aiDrafts: {
                          ...prev.aiDrafts,
                          feedbackAndTakeaways: {
                            ...(prev.aiDrafts?.feedbackAndTakeaways || {}),
                            content: e.target.value,
                            editedByUser: true
                          }
                        }
                      }))
                    }
                    className="w-full p-2 border border-slate-300 bg-slate-50 text-slate-900 text-xs"
                  />
                ) : showAiFb ? (
                  <ReportMarkdownRenderer text={aiFbText} />
                ) : (
                  <div className="space-y-2 text-xs text-slate-800">
                    {fb.studentFeedback && (
                      <div>
                        <div className="font-bold text-slate-900">Student Feedback:</div>
                        <ReportMarkdownRenderer text={fb.studentFeedback} className="pl-2" />
                      </div>
                    )}
                    {(fb.learningOutcomes || []).length > 0 && (
                      <div>
                        <div className="font-bold text-slate-900">Verified Learning Outcomes:</div>
                        <ul className="list-disc pl-5 space-y-0.5">
                          {fb.learningOutcomes.map((l, i) => <li key={i}>{l}</li>)}
                        </ul>
                      </div>
                    )}
                    {(fb.keyTakeaways || []).length > 0 && (
                      <div>
                        <div className="font-bold text-slate-900">Key Takeaways:</div>
                        <ul className="list-disc pl-5 space-y-0.5">
                          {fb.keyTakeaways.map((k, i) => <li key={i}>{k}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 8. CONCLUSION */}
          {include.conclusion !== false && (
            <div className="space-y-3">
              <h3 className="font-bold text-sm text-slate-900 border-l-4 border-[#7E22CE] pl-2.5 pb-1 border-b border-slate-200">
                8. CONCLUSION
              </h3>

              {editingMode ? (
                sourceMode.conclusion === 'ai' ? (
                  <textarea
                    rows={3}
                    value={report.aiDrafts?.conclusion?.content || ''}
                    onChange={(e) =>
                      setReport((prev) => ({
                        ...prev,
                        aiDrafts: {
                          ...prev.aiDrafts,
                          conclusion: { ...(prev.aiDrafts?.conclusion || {}), content: e.target.value, editedByUser: true }
                        }
                      }))
                    }
                    className="w-full p-2 border border-slate-300 bg-slate-50 text-slate-900 text-xs"
                  />
                ) : (
                  <textarea
                    rows={3}
                    value={fb.conclusion || ''}
                    onChange={(e) =>
                      setReport((prev) => ({
                        ...prev,
                        feedbackAndTakeaways: { ...prev.feedbackAndTakeaways, conclusion: e.target.value }
                      }))
                    }
                    className="w-full p-2 border border-slate-300 text-slate-900 text-xs"
                  />
                )
              ) : sourceMode.conclusion === 'ai' && report.aiDrafts?.conclusion?.content ? (
                <ReportMarkdownRenderer text={report.aiDrafts.conclusion.content} />
              ) : (fb.conclusion || fb.overallOutcome) ? (
                <ReportMarkdownRenderer text={fb.conclusion || fb.overallOutcome} />
              ) : (
                <p className="text-slate-500 italic">Conclusion details not provided.</p>
              )}
            </div>
          )}

          {/* 8. PROPOSAL LETTER (Strictly Between Conclusion and Supporting Documents) */}
          {include.proposalLetter !== false && (() => {
            const prop = report.proposalLetter || {};
            const po = prop.proposedOverview || {};
            const propRows = [
              ['Proposed Date', po.proposedDate],
              ['Proposed Time', po.proposedTime],
              ['Proposed Mode', po.proposedMode],
              ['Venue / Platform', po.proposedVenueOrPlatform],
              ['Target Audience', po.targetAudience],
              ['Expected Participants', po.expectedParticipants],
              ['Proposed Resource Person', po.proposedSpeaker]
            ].filter(([, val]) => val && String(val).trim() !== '');

            return (
              <div className="space-y-4 pt-4 border-t-2 border-slate-300 print:break-before-page">
                <h3 className="font-bold text-sm text-slate-900 border-l-4 border-[#7E22CE] pl-2.5 pb-1 border-b border-slate-200">
                  9. PROPOSAL LETTER (1 PAGE AUTO-GENERATED)
                </h3>

                <div className="space-y-3 text-xs text-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-700 border-b border-slate-200 pb-1">
                      <span>Ref. No.: {prop.referenceNumber || `AIMT/AWS-SBG/${new Date().getFullYear()}/${(report.reportCode || 'PROP').replace(/^REP-/, '')}`}</span>
                      <span>Date: {prop.letterDate || 'Required before event date'}</span>
                    </div>

                    <div className="space-y-0.5">
                      <div className="font-bold text-slate-900">To,</div>
                      <div>{prop.recipientTitle || 'Faculty Coordinator / Appropriate Authority'}</div>
                      {prop.institutionName && <div>{prop.institutionName}</div>}
                      {prop.institutionAddress && <div>{prop.institutionAddress}</div>}
                    </div>

                    <div className="p-2.5 bg-slate-50 border border-slate-300 font-bold text-slate-900">
                      Subject: {prop.subject || `Request for Permission to Organize "${ov.eventName || report.reportTitle}" under AWS Student Builder Group, AIMT`}
                    </div>

                    <div className="font-bold text-slate-900">{prop.salutation || 'Respected Sir/Madam,'}</div>

                    {prop.introductionPurpose ? (
                      <ReportMarkdownRenderer text={prop.introductionPurpose} />
                    ) : (
                      <p className="text-slate-500 italic">
                        Complete the Proposal Letter introduction and planned event details in Tab B of the Report Editor.
                      </p>
                    )}

                    {prop.purpose && (
                      <div>
                        <span className="font-bold text-slate-900">Purpose: </span>
                        <span>{prop.purpose}</span>
                      </div>
                    )}

                    {propRows.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="font-bold text-slate-900">Proposed Event Overview</div>
                        <table className="w-full border-collapse border border-slate-300 text-xs">
                          <tbody>
                            {propRows.map(([k, v]) => (
                              <tr key={k} className="border-b border-slate-300">
                                <td className="w-44 bg-slate-50 font-semibold text-slate-800 px-3 py-1.5 border-r border-slate-300">{k}</td>
                                <td className="px-3 py-1.5 text-slate-900">{v}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {(prop.proposedObjectives || []).filter(Boolean).length > 0 && (
                      <div>
                        <div className="font-bold text-slate-900 mb-1">Objectives</div>
                        <ul className="list-disc pl-5 space-y-0.5">
                          {prop.proposedObjectives.filter(Boolean).map((item, idx) => <li key={idx}>{item}</li>)}
                        </ul>
                      </div>
                    )}

                    {(prop.expectedOutcomes || []).filter(Boolean).length > 0 && (
                      <div>
                        <div className="font-bold text-slate-900 mb-1">Expected Outcomes</div>
                        <ul className="list-disc pl-5 space-y-0.5">
                          {prop.expectedOutcomes.filter(Boolean).map((item, idx) => <li key={idx}>{item}</li>)}
                        </ul>
                      </div>
                    )}

                    {(prop.resourcesRequired || []).filter(Boolean).length > 0 && (
                      <div>
                        <div className="font-bold text-slate-900 mb-1">Support Required</div>
                        <ul className="list-disc pl-5 space-y-0.5">
                          {prop.resourcesRequired.filter(Boolean).map((item, idx) => <li key={idx}>{item}</li>)}
                        </ul>
                      </div>
                    )}

                    {prop.proposedRewards && (
                      <div>
                        <div className="font-bold text-slate-900 mb-1">Rewards &amp; Recognition (If Applicable)</div>
                        <ReportMarkdownRenderer text={prop.proposedRewards} />
                      </div>
                    )}

                    {(prop.tentativeTimeline || []).filter((t) => t?.timeSlot || t?.activity).length > 0 && (
                      <div className="space-y-1.5">
                        <div className="font-bold text-slate-900">Tentative Event Timeline</div>
                        <table className="w-full border-collapse border border-slate-300 text-xs">
                          <tbody>
                            {prop.tentativeTimeline.filter((t) => t?.timeSlot || t?.activity).map((t, idx) => (
                              <tr key={idx} className="border-b border-slate-300">
                                <td className="w-40 bg-slate-50 font-semibold text-slate-800 px-3 py-1.5 border-r border-slate-300">
                                  {t.timeSlot || 'Slot'}
                                </td>
                                <td className="px-3 py-1.5 text-slate-900">{t.activity || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div>
                      {prop.approvalRequestClosing ? (
                        <ReportMarkdownRenderer text={prop.approvalRequestClosing} />
                      ) : (
                        <p>We kindly request your approval and institutional support to conduct this event smoothly.</p>
                      )}
                    </div>

                    <div className="pt-4 text-[11px] space-y-0.5">
                      <div className="text-slate-700">Yours sincerely,</div>
                      <div className="font-bold text-slate-900">AWS Student Builder Group, AIMT</div>
                    </div>
                  </div>
              </div>
            );
          })()}

          {/* 10. OFFICIAL EVENT POSTER & SUPPORTING DOCUMENTS */}
          {include.supportingDocuments !== false && (docs.eventPosterPdf?.url || docs.eventPoster?.url || attachmentRows.length > 0) && (
            <div className="space-y-3 pt-4 border-t border-slate-200 print:break-before-page">
              <h3 className="font-bold text-sm text-slate-900 border-l-4 border-[#7E22CE] pl-2.5 pb-1 border-b border-slate-200">
                10. OFFICIAL EVENT POSTER
              </h3>
              {docs.eventPosterPdf?.url ? (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                    <span className="font-semibold text-slate-800">
                      1-Page Original Poster PDF: {docs.eventPosterPdf.originalName || 'poster.pdf'}
                    </span>
                    <span className="font-mono text-[11px] text-slate-600">
                      {docs.eventPosterPdf.pageCount || 1} page • {Math.round(docs.eventPosterPdf.width || 0)} × {Math.round(docs.eventPosterPdf.height || 0)} pt (Embedded verbatim)
                    </span>
                  </div>
                  <div className="border border-slate-300 bg-slate-100 p-3 flex justify-center print:hidden">
                    {posterPdfPreviewUrl ? (
                      <img
                        src={posterPdfPreviewUrl}
                        alt="Official Event Poster 1-Page PDF Preview"
                        className="max-h-[620px] w-auto object-contain bg-white shadow border border-slate-300"
                      />
                    ) : (
                      <div className="p-6 text-center text-slate-600 space-y-2">
                        <div>Rendering 1-Page Poster PDF preview...</div>
                        <button
                          type="button"
                          onClick={() =>
                            reportApi
                              .fetchProtectedBlobUrl(docs.eventPosterPdf.url, 'application/pdf')
                              .then((u) => window.open(u, '_blank', 'noopener,noreferrer'))
                              .catch(() => setError('Could not open poster PDF.'))
                          }
                          className="px-3 py-1 bg-white border border-slate-300 text-slate-800 text-xs font-semibold"
                        >
                          Open Original Poster PDF
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="hidden print:block p-4 border border-slate-300 text-xs text-slate-700">
                    Use "Generate &amp; Download PDF" or "Print Official PDF" to print the verbatim embedded 1-page Poster PDF cleanly without browser chrome.
                  </div>
                </div>
              ) : docs.eventPoster?.url ? (
                <div className="space-y-1.5">
                  <div className="font-semibold text-slate-800">Official Event Poster (Image Fallback)</div>
                  <div className="border border-slate-300 bg-slate-50 p-3 flex justify-center">
                    <AuthReportImage
                      src={docs.eventPoster.url}
                      alt="Official Event Poster"
                      className="max-h-80 w-auto object-contain"
                    />
                  </div>
                </div>
              ) : null}
              {attachmentRows.length > 0 && (
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <tbody>
                    {attachmentRows.map(([cat, file], idx) => (
                      <tr key={idx} className="border-b border-slate-300">
                        <td className="w-44 bg-slate-50 font-semibold text-slate-800 px-3 py-1.5 border-r border-slate-300">
                          {cat}
                        </td>
                        <td className="px-3 py-1.5 text-slate-900">
                          {file.originalName || file.filename} ({formatBytes(file.sizeBytes)})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* 11. EVENT GALLERY (DYNAMIC 4-6 IMAGES ON 1 DEDICATED PAGE) */}
          {include.glimpsesGallery !== false && (() => {
            const allPhotos = docs.photographs || [];
            const selectedPool = allPhotos.some((p) => p?.selectedForReport === true)
              ? allPhotos.filter((p) => p?.selectedForReport === true)
              : allPhotos;
            const seenUrls = new Set();
            const galleryPhotos = [];
            for (const p of selectedPool) {
              const key = p?.gridFsFileId ? String(p.gridFsFileId) : String(p?.url || '').trim();
              if (!key || seenUrls.has(key)) continue;
              seenUrls.add(key);
              galleryPhotos.push(p);
              if (galleryPhotos.length >= 6) break;
            }
            if (galleryPhotos.length === 0) return null;

            const renderGalleryCard = (photo, idx) => {
              const origIndex = allPhotos.indexOf(photo);
              return (
                <div key={idx} className="border border-slate-300 bg-slate-50 p-2 space-y-1.5 break-inside-avoid">
                  <div className="h-52 bg-white border border-slate-200 flex items-center justify-center overflow-hidden p-1">
                    <AuthReportImage
                      src={photo.url}
                      alt={photo.caption || 'Event photo'}
                      onErrorCallback={(badUrl) =>
                        setBrokenPhotoUrls((prev) => (prev.includes(badUrl) ? prev : [...prev, badUrl]))
                      }
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <input
                    type="text"
                    value={photo.caption || ''}
                    placeholder="Add optional caption..."
                    onChange={(e) =>
                      setReport((prev) => ({
                        ...prev,
                        documents: {
                          ...prev.documents,
                          photographs: prev.documents.photographs.map((p, i) =>
                            i === origIndex ? { ...p, caption: e.target.value } : p
                          )
                        }
                      }))
                    }
                    className={`w-full px-2 py-1 border border-slate-300 bg-white text-slate-900 font-semibold text-[11px] print:border-0 print:bg-transparent print:px-0 ${!photo.caption ? 'print:hidden' : ''}`}
                  />
                  <div className="flex items-center justify-end gap-1 print:hidden">
                    <button
                      type="button"
                      disabled={origIndex <= 0}
                      onClick={() => movePhoto(origIndex, -1)}
                      className="px-2 py-0.5 border border-slate-300 bg-white text-slate-700 disabled:opacity-40"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={origIndex === allPhotos.length - 1}
                      onClick={() => movePhoto(origIndex, 1)}
                      className="px-2 py-0.5 border border-slate-300 bg-white text-slate-700 disabled:opacity-40"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            };

            return (
              <div className="space-y-3 pt-4 border-t border-slate-200 print:break-before-page">
                <h3 className="font-bold text-sm text-slate-900 border-l-4 border-[#7E22CE] pl-2.5 pb-1 border-b border-slate-200">
                  11. GLIMPSES FROM THE EVENT ({galleryPhotos.length} Selected — {galleryPhotos.length <= 4 ? '2×2 Grid' : galleryPhotos.length === 5 ? '3 + 2 Centered' : '3×2 Grid'})
                </h3>
                {brokenPhotoUrls.length > 0 && (
                  <div className="p-2.5 bg-red-50 border border-red-300 text-red-700 text-xs print:hidden">
                    {brokenPhotoUrls.length} selected photograph(s) failed to load in preview. Replace or deselect broken photos in the editor before generating the PDF.
                  </div>
                )}
                {galleryPhotos.length === 5 ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {galleryPhotos.slice(0, 3).map((photo, idx) => renderGalleryCard(photo, idx))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:max-w-[66%] sm:mx-auto">
                      {galleryPhotos.slice(3, 5).map((photo, idx) => renderGalleryCard(photo, idx + 3))}
                    </div>
                  </div>
                ) : (
                  <div className={`grid grid-cols-1 gap-4 ${galleryPhotos.length === 6 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                    {galleryPhotos.map((photo, idx) => renderGalleryCard(photo, idx))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};

export default AdminReportPreview;
