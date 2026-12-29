import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Edit2,
  FileText,
  Download,
  CheckCircle2,
  Copy,
  RefreshCw,
  Clock,
  Paperclip,
  AlertCircle
} from 'lucide-react';
import { reportApi } from '../../services/reportApi';
import { ReportStatusBadge, AuthReportImage, formatBytes } from '../../components/reports/ReportShared';
import { useAuth } from '../../context/AuthContext';

export const AdminReportDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { admin } = useAuth();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await reportApi.getReport(id);
      if (res?.success) setReport(res.report);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load report details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleGeneratePdf = async () => {
    try {
      setBusyAction('pdf');
      setError('');
      const res = await reportApi.generatePdf(id);
      if (res?.success) {
        setReport(res.report);
        setSuccess(res.message);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'PDF generation failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleApprove = async () => {
    try {
      setBusyAction('approve');
      setError('');
      const res = await reportApi.approveReport(id);
      if (res?.success) {
        setReport(res.report);
        setSuccess(res.message);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to approve report.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDuplicate = async () => {
    try {
      setBusyAction('duplicate');
      const res = await reportApi.duplicateReport(id);
      if (res?.success && res.report?._id) {
        navigate(`/admin/reports/${res.report._id}/edit`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to duplicate report.');
    } finally {
      setBusyAction('');
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-text-secondary text-xs">Loading Report Dossier...</div>;
  }

  if (!report) {
    return (
      <div className="p-8 bg-[#1B2230] border border-white/15 space-y-3 text-xs">
        <p className="text-red-400 font-semibold">{error || 'Report not found.'}</p>
        <Link to="/admin/reports" className="btn-secondary inline-flex py-1.5 px-3">
          Back to Event Reports
        </Link>
      </div>
    );
  }

  const canApprove = admin?.role === 'superadmin' || admin?.role === 'admin';
  const docs = report.documents || {};
  const allFiles = [
    docs.attendanceSheet?.originalName ? { label: 'Attendance Sheet', ...docs.attendanceSheet } : null,
    docs.proposalLetter?.originalName ? { label: 'Proposal Letter (Appendix)', ...docs.proposalLetter } : null,
    ...(docs.feedbackDocuments || []).map((f) => ({ label: 'Feedback Document', ...f })),
    ...(docs.presentationSlides || []).map((f) => ({ label: 'Presentation Slides', ...f })),
    ...(docs.additionalDocuments || []).map((f) => ({ label: 'Additional Document', ...f }))
  ].filter(Boolean);

  return (
    <div className="space-y-6 font-sans text-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="space-y-1.5">
          <Link to="/admin/reports" className="inline-flex items-center gap-1.5 text-text-secondary hover:text-white">
            <ArrowLeft className="w-3.5 h-3.5 text-[#A855F7]" />
            <span>Back to Event Reports</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-[#C084FC] px-2 py-0.5 bg-[#11151D] border border-white/15">
              {report.reportCode} • v{report.version || 1}
            </span>
            <ReportStatusBadge status={report.status} />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">{report.reportTitle}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/admin/reports/${id}/edit`} className="btn-secondary py-2 px-3">
            <Edit2 className="w-3.5 h-3.5 text-yellow-400" />
            <span>Edit Report</span>
          </Link>
          <Link to={`/admin/reports/${id}/preview`} className="btn-secondary py-2 px-3">
            <FileText className="w-3.5 h-3.5 text-[#A855F7]" />
            <span>Preview &amp; Configure PDF</span>
          </Link>
          {canApprove && report.status !== 'Approved' && (
            <button
              type="button"
              disabled={busyAction === 'approve'}
              onClick={handleApprove}
              className="py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{busyAction === 'approve' ? 'Approving...' : 'Approve Report'}</span>
            </button>
          )}
          <button
            type="button"
            disabled={busyAction === 'pdf'}
            onClick={handleGeneratePdf}
            className="btn-primary py-2 px-3.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'pdf' ? 'animate-spin' : ''}`} />
            <span>{busyAction === 'pdf' ? 'Generating PDF...' : 'Generate New PDF Version'}</span>
          </button>
          <button
            type="button"
            disabled={busyAction === 'duplicate'}
            onClick={handleDuplicate}
            className="btn-secondary py-2 px-3"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Duplicate</span>
          </button>
        </div>
      </div>

      {success && (
        <div className="p-3 bg-[#A855F7]/15 border border-[#A855F7]/40 text-white flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#A855F7]" />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Metadata + PDF Versions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#1B2230] border border-white/15 p-5 space-y-4">
          <h2 className="font-display text-sm font-bold text-white border-b border-white/10 pb-2">
            Event &amp; Report Overview
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#11151D] border border-white/10 p-4">
            <div><span className="text-text-muted block">Event Name</span><span className="text-white font-semibold">{report.overview?.eventName || '—'}</span></div>
            <div><span className="text-text-muted block">Date &amp; Time</span><span className="text-white">{[report.overview?.eventDate, report.overview?.eventTime].filter(Boolean).join(' • ') || '—'}</span></div>
            <div><span className="text-text-muted block">Mode &amp; Venue</span><span className="text-white">{[report.overview?.mode, report.overview?.platformOrVenue].filter(Boolean).join(' • ') || '—'}</span></div>
            <div><span className="text-text-muted block">Duration</span><span className="text-white">{report.overview?.duration || '—'}</span></div>
            <div><span className="text-text-muted block">Created By</span><span className="text-white">{report.createdBy?.name || 'Admin'} ({new Date(report.createdAt).toLocaleString()})</span></div>
            <div><span className="text-text-muted block">Last Modified</span><span className="text-white">{report.lastModifiedBy?.name || 'Admin'} ({new Date(report.updatedAt).toLocaleString()})</span></div>
          </div>

          {docs.eventPoster?.url && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-text-secondary">Event Poster</div>
              <AuthReportImage src={docs.eventPoster.url} alt="Event Poster" className="max-h-56 object-contain border border-white/15 bg-[#11151D] p-2" />
            </div>
          )}

          {allFiles.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-text-secondary">Supporting Attachments ({allFiles.length})</div>
              <div className="space-y-1.5">
                {allFiles.map((f, idx) => (
                  <div key={idx} className="p-2.5 bg-[#11151D] border border-white/10 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Paperclip className="w-3.5 h-3.5 text-[#A855F7] shrink-0" />
                      <span className="text-[#C084FC] font-medium shrink-0">{f.label}:</span>
                      <span className="text-white truncate">{f.originalName || f.filename}</span>
                      <span className="text-text-muted shrink-0">({formatBytes(f.sizeBytes)})</span>
                    </div>
                    {f.url && (
                      <button
                        type="button"
                        onClick={() => reportApi.downloadAttachment(f.url, f.originalName || f.filename)}
                        className="px-2 py-1 bg-[#1B2230] border border-white/15 hover:border-[#A855F7] text-white shrink-0"
                      >
                        Download
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Preserved PDF History & Audit Trail */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#1B2230] border border-white/15 p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-white border-b border-white/10 pb-2">
              Preserved PDF Versions ({(report.pdfHistory || []).length})
            </h2>
            {(!report.pdfHistory || report.pdfHistory.length === 0) ? (
              <p className="text-text-muted">No PDF has been generated yet. Click "Generate New PDF Version" above.</p>
            ) : (
              <div className="space-y-2">
                {[...report.pdfHistory].reverse().map((ver) => (
                  <div key={ver._id || ver.version} className="p-3 bg-[#11151D] border border-white/10 flex items-center justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-white font-semibold truncate">
                        v{ver.version} — {ver.filename}
                      </div>
                      <div className="text-[11px] text-text-muted">
                        {formatBytes(ver.sizeBytes)} • {new Date(ver.generatedAt).toLocaleString()} • Status: {ver.statusAtGeneration}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => reportApi.downloadPdf(report._id, { version: ver.version, filename: ver.filename })}
                      className="btn-primary py-1.5 px-2.5 text-[11px] shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#1B2230] border border-white/15 p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-white border-b border-white/10 pb-2">
              Revision History
            </h2>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {[...(report.revisionHistory || [])].reverse().map((entry, idx) => (
                <div key={idx} className="p-2.5 bg-[#11151D] border border-white/10 flex items-start gap-2.5">
                  <Clock className="w-3.5 h-3.5 text-[#A855F7] shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="text-white font-medium">{entry.summary || entry.action}</div>
                    <div className="text-[11px] text-text-muted">
                      v{entry.version || 1} • {new Date(entry.performedAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminReportDetail;
