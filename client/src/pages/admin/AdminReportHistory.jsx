import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, Edit2, Copy, FileText, Search, AlertCircle } from 'lucide-react';
import { reportApi } from '../../services/reportApi';
import { ReportNavTabs, ReportStatusBadge, formatBytes } from '../../components/reports/ReportShared';

export const AdminReportHistory = () => {
  const [reports, setReports] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyKey, setBusyKey] = useState('');

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await reportApi.listReports({ search, status, limit: 100 });
      if (res?.success) setReports(res.reports || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load report history.');
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    const t = setTimeout(loadHistory, 150);
    return () => clearTimeout(t);
  }, [loadHistory]);

  const handleDownloadVersion = async (report, ver) => {
    try {
      setBusyKey(`${report._id}-${ver.version}`);
      await reportApi.downloadPdf(report._id, {
        version: ver.version,
        filename: ver.filename || `${report.reportCode}-v${ver.version}.pdf`
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to download historical PDF.');
    } finally {
      setBusyKey('');
    }
  };

  const handleDuplicate = async (reportId) => {
    try {
      setBusyKey(`dup-${reportId}`);
      await reportApi.duplicateReport(reportId);
      loadHistory();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not duplicate report.');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="space-y-6 font-sans text-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-xs text-[#A855F7] font-semibold">Versioned Archive</span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Report history &amp; PDF versions
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Every generated and approved PDF version is preserved cleanly in MongoDB GridFS.
          </p>
        </div>
        <ReportNavTabs />
      </div>

      {error && (
        <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-[#1B2230] border border-white/15 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter archive by report title, code, or event..."
            className="w-full pl-9 pr-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-[#11151D] border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-[#A855F7]"
        >
          <option value="ALL">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Ready for Review">Ready for Review</option>
          <option value="Approved">Approved</option>
          <option value="Generated">PDF Generated</option>
        </select>
      </div>

      <div className="bg-[#1B2230] border border-white/15 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-text-secondary">Loading archived report history...</div>
        ) : reports.length === 0 ? (
          <div className="p-8 text-center text-text-muted">No reports match the current archive filters.</div>
        ) : (
          <div className="divide-y divide-white/10">
            {reports.map((rep) => (
              <div key={rep._id} className="p-5 space-y-3 hover:bg-white/[0.02]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-[#C084FC]">{rep.reportCode}</span>
                      <ReportStatusBadge status={rep.status} />
                      <span className="text-[11px] text-text-muted">Current v{rep.version || 1}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-white">{rep.reportTitle}</h3>
                    <p className="text-xs text-text-muted">
                      Created by {rep.createdBy?.name || 'Admin'} on {new Date(rep.createdAt).toLocaleString()}
                      {rep.approvedBy?.name ? ` • Approved by ${rep.approvedBy.name}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/admin/reports/${rep._id}`}
                      className="px-3 py-1.5 bg-[#11151D] border border-white/15 hover:border-[#A855F7] text-white inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#A855F7]" />
                      <span>Details</span>
                    </Link>
                    <Link
                      to={`/admin/reports/${rep._id}/edit`}
                      className="px-3 py-1.5 bg-[#11151D] border border-white/15 hover:border-yellow-400 text-yellow-400 inline-flex items-center gap-1"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Link>
                    <Link
                      to={`/admin/reports/${rep._id}/preview`}
                      className="px-3 py-1.5 bg-[#11151D] border border-white/15 hover:border-emerald-400 text-emerald-300 inline-flex items-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Preview / Regenerate</span>
                    </Link>
                    <button
                      type="button"
                      disabled={busyKey === `dup-${rep._id}`}
                      onClick={() => handleDuplicate(rep._id)}
                      className="px-3 py-1.5 bg-[#11151D] border border-white/15 hover:border-white text-text-secondary hover:text-white inline-flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Duplicate</span>
                    </button>
                  </div>
                </div>

                {/* Preserved PDF versions */}
                {Array.isArray(rep.pdfHistory) && rep.pdfHistory.length > 0 && (
                  <div className="bg-[#11151D] border border-white/10 p-3 space-y-2">
                    <div className="text-[11px] font-semibold text-text-muted">
                      Generated PDF Versions ({rep.pdfHistory.length})
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[...rep.pdfHistory].reverse().map((ver) => (
                        <button
                          key={ver._id || ver.version}
                          type="button"
                          disabled={busyKey === `${rep._id}-${ver.version}`}
                          onClick={() => handleDownloadVersion(rep, ver)}
                          className="px-2.5 py-1.5 bg-[#1B2230] border border-white/15 hover:border-[#A855F7] text-white inline-flex items-center gap-1.5 text-[11px]"
                        >
                          <Download className="w-3 h-3 text-[#A855F7]" />
                          <span>v{ver.version}</span>
                          <span className="text-text-muted">({formatBytes(ver.sizeBytes)})</span>
                          <span className="text-text-muted">• {new Date(ver.generatedAt).toLocaleDateString()}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminReportHistory;
