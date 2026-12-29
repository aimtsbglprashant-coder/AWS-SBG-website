import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Edit2,
  Copy,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  Calendar,
  ArrowUpDown,
  FileCheck2,
  X
} from 'lucide-react';
import api from '../../api/axios';
import { reportApi } from '../../services/reportApi';
import { ReportNavTabs, ReportStatusBadge } from '../../components/reports/ReportShared';

export const AdminReportsDashboard = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [reports, setReports] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Query controls
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortOrder, setSortOrder] = useState('desc');

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [dashRes, listRes, eventsRes] = await Promise.all([
        reportApi.getDashboard(),
        reportApi.listReports({
          search,
          status: statusFilter,
          eventId: eventFilter,
          sortBy,
          sortOrder,
          limit: 50
        }),
        api.get('/api/events/admin/all')
      ]);

      if (dashRes?.success) setSummary(dashRes.summary);
      if (listRes?.success) setReports(listRes.reports || []);
      if (eventsRes.data?.success) setEvents(eventsRes.data.events || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Event Reports dashboard.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, eventFilter, sortBy, sortOrder]);

  useEffect(() => {
    const t = setTimeout(fetchAll, 150);
    return () => clearTimeout(t);
  }, [fetchAll]);

  const handleDuplicate = async (report) => {
    try {
      setBusyId(report._id);
      setError('');
      const res = await reportApi.duplicateReport(report._id);
      if (res?.success) {
        setSuccess(res.message || 'Report duplicated.');
        fetchAll();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to duplicate report.');
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (report) => {
    if (!window.confirm(`Delete report "${report.reportTitle}"?`)) return;
    try {
      setBusyId(report._id);
      setError('');
      const res = await reportApi.deleteReport(report._id);
      if (res?.success) {
        setSuccess('Report removed.');
        fetchAll();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete report.');
    } finally {
      setBusyId('');
    }
  };

  const handleDownloadPdf = async (report) => {
    try {
      setBusyId(report._id);
      setError('');
      await reportApi.downloadPdf(report._id, {
        filename: report.currentPdf?.filename || `${report.reportCode}.pdf`
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to download PDF.');
    } finally {
      setBusyId('');
    }
  };

  const statCards = [
    {
      label: 'Total Events',
      value: summary?.totalEvents ?? 0,
      accent: 'border-t-[#A855F7]',
      icon: Calendar,
      iconColor: 'text-[#A855F7]'
    },
    {
      label: 'Reports Created',
      value: summary?.reportsGenerated ?? 0,
      accent: 'border-t-emerald-400',
      icon: FileText,
      iconColor: 'text-emerald-400'
    },
    {
      label: 'Draft Reports',
      value: summary?.draftReports ?? 0,
      accent: 'border-t-zinc-400',
      icon: Edit2,
      iconColor: 'text-zinc-300'
    },
    {
      label: 'Pending Approvals',
      value: summary?.pendingApprovals ?? 0,
      accent: 'border-t-amber-400',
      icon: Clock,
      iconColor: 'text-amber-400'
    },
    {
      label: 'Approved / PDF Ready',
      value: summary?.approvedReports ?? 0,
      accent: 'border-t-[#EC45E8]',
      icon: FileCheck2,
      iconColor: 'text-[#EC45E8]'
    }
  ];

  return (
    <div className="space-y-6 font-sans text-xs">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-xs text-[#A855F7] font-semibold">
            Institutional Documentation Engine
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Event reports management
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Draft post-event reports from live event records, run grounded AI synthesis, approve, and export A4 institutional PDFs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ReportNavTabs />
          <Link to="/admin/reports/new" className="btn-primary py-2 px-4">
            <Plus className="w-4 h-4" />
            <span>New report</span>
          </Link>
        </div>
      </div>

      {success && (
        <div className="p-3.5 bg-[#A855F7]/10 border border-[#A855F7]/30 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#A855F7]" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-red-950/40 border border-red-500/30 text-red-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`bg-[#1B2230] border border-white/15 border-t-2 ${card.accent} p-4 space-y-2`}
            >
              <div className="flex items-center justify-between text-text-muted">
                <span className="text-xs font-medium">{card.label}</span>
                <Icon className={`w-4 h-4 ${card.iconColor}`} />
              </div>
              <div className="font-display text-2xl font-bold text-white">{card.value}</div>
            </div>
          );
        })}
      </div>

      {/* Recently Generated / Updated Strip */}
      {summary?.recentReports?.length > 0 && (
        <div className="bg-[#1B2230] border border-white/15 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-white">
              Recently worked reports
            </h2>
            <Link to="/admin/reports/history" className="text-xs text-[#C084FC] hover:underline">
              View full archive →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {summary.recentReports.slice(0, 4).map((rep) => (
              <div
                key={rep._id}
                onClick={() => navigate(`/admin/reports/${rep._id}`)}
                className="p-3.5 bg-[#11151D] border border-white/10 hover:border-[#A855F7]/50 cursor-pointer space-y-2 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-[#C084FC]">{rep.reportCode}</span>
                  <ReportStatusBadge status={rep.status} />
                </div>
                <div className="font-bold text-white text-sm line-clamp-1">{rep.reportTitle}</div>
                <div className="text-[11px] text-text-muted flex items-center justify-between">
                  <span>v{rep.version || 1}</span>
                  <span>{new Date(rep.updatedAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search, Filter & Sort Controls */}
      <div className="bg-[#1B2230] border border-white/15 p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="relative md:col-span-5">
          <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by report title, code, event name, or venue..."
            className="w-full pl-9 pr-3 py-2 bg-[#11151D] border border-white/15 text-white placeholder-text-muted focus:outline-none focus:border-[#A855F7]"
          />
        </div>

        <div className="md:col-span-3 flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-text-muted shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-[#A855F7]"
          >
            <option value="ALL">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Ready for Review">Ready for Review</option>
            <option value="Approved">Approved</option>
            <option value="Generated">PDF Generated</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-[#A855F7]"
          >
            <option value="ALL">All Events</option>
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>{ev.title}</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2 flex items-center gap-1.5">
          <ArrowUpDown className="w-3.5 h-3.5 text-text-muted shrink-0" />
          <select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split(':');
              setSortBy(field);
              setSortOrder(dir);
            }}
            className="w-full bg-[#11151D] border border-white/15 px-2.5 py-2 text-white focus:outline-none focus:border-[#A855F7]"
          >
            <option value="updatedAt:desc">Recently Updated</option>
            <option value="createdAt:desc">Newest Created</option>
            <option value="reportTitle:asc">Title (A-Z)</option>
            <option value="status:asc">Status</option>
          </select>
        </div>
      </div>

      {/* Reports Grid */}
      {loading ? (
        <div className="bg-[#1B2230] border border-white/15 p-10 text-center text-text-secondary">
          Loading Event Reports...
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-[#1B2230] border border-white/15 p-12 text-center space-y-4">
          <FileText className="w-10 h-10 text-[#A855F7] mx-auto" />
          <div className="space-y-1">
            <h3 className="font-display text-lg font-bold text-white">No event reports found</h3>
            <p className="text-xs text-text-secondary max-w-md mx-auto">
              Select an existing AWS SBG event or start a blank report to capture session highlights, organizing team details, and generate an A4 PDF report.
            </p>
          </div>
          <Link to="/admin/reports/new" className="btn-primary inline-flex py-2 px-4">
            <Plus className="w-4 h-4" />
            <span>Create first event report</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {reports.map((rep) => {
            const isBusy = busyId === rep._id;
            return (
              <div
                key={rep._id}
                className="bg-[#1B2230] border border-white/15 hover:border-[#A855F7]/50 transition-colors flex flex-col justify-between"
              >
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#C084FC] px-2 py-0.5 bg-[#11151D] border border-white/10">
                      {rep.reportCode} • v{rep.version || 1}
                    </span>
                    <ReportStatusBadge status={rep.status} />
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-bold text-white leading-snug">
                    {rep.reportTitle}
                  </h3>

                  <div className="bg-[#11151D] border border-white/10 p-3 space-y-1.5 text-xs text-text-secondary">
                    <div>
                      <span className="text-text-muted">Event: </span>
                      <span className="text-white font-medium">
                        {rep.overview?.eventName || rep.eventId?.title || 'Manual Entry'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-text-muted">
                      <span>{rep.overview?.eventDate || 'Date TBD'}</span>
                      <span>{rep.overview?.mode || 'Offline'}</span>
                    </div>
                    <div className="text-[11px] text-text-muted pt-1 border-t border-white/5 flex items-center justify-between">
                      <span>By {rep.createdBy?.name || 'Admin'}</span>
                      <span>{(rep.pdfHistory || []).length} PDF version(s)</span>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 bg-[#11151D] border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/admin/reports/${rep._id}`}
                      className="px-2.5 py-1.5 bg-[#1B2230] border border-white/15 hover:border-[#A855F7] text-white inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#A855F7]" />
                      <span>Details</span>
                    </Link>
                    <Link
                      to={`/admin/reports/${rep._id}/edit`}
                      className="px-2.5 py-1.5 bg-[#1B2230] border border-white/15 hover:border-yellow-400 text-yellow-400 inline-flex items-center gap-1"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Link>
                    <Link
                      to={`/admin/reports/${rep._id}/preview`}
                      className="px-2.5 py-1.5 bg-[#1B2230] border border-white/15 hover:border-emerald-400 text-emerald-300 inline-flex items-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </Link>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {rep.currentPdf?.gridFsFileId && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDownloadPdf(rep)}
                        className="p-1.5 bg-[#1B2230] border border-white/15 hover:border-[#A855F7] text-[#C084FC]"
                        title="Download latest PDF"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDuplicate(rep)}
                      className="p-1.5 bg-[#1B2230] border border-white/15 hover:border-white text-text-secondary hover:text-white"
                      title="Duplicate report"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(rep)}
                      className="p-1.5 bg-[#1B2230] border border-white/15 hover:border-red-400 text-red-400"
                      title="Delete report"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminReportsDashboard;
