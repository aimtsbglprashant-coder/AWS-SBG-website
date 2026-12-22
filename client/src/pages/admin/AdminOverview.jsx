import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Users,
  CheckSquare,
  Award,
  Download,
  Mail,
  AlertCircle,
  Clock,
  ArrowUpRight,
  RefreshCw,
  PlusCircle,
  FileSpreadsheet,
  QrCode,
  Terminal,
  Activity
} from 'lucide-react';
import api, { downloadAuthenticatedFile } from '../../api/axios';

// Set to true whenever you want to show the CertifyHub tab/link again
const SHOW_CERTIFYHUB_TAB = false;

export const AdminOverview = () => {
  const [stats, setStats] = useState(null);
  const [activityLogs, setActivityLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      const [statsRes, logsRes] = await Promise.all([
        api.get('/api/dashboard/stats'),
        api.get('/api/dashboard/recent-activity')
      ]);

      if (statsRes.data?.success) {
        setStats(statsRes.data.stats);
      }
      if (logsRes.data?.success) {
        setActivityLogs(logsRes.data.logs || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard telemetry.');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = (url, filename, label) => {
    setError('');
    downloadAuthenticatedFile(url, filename).catch(() =>
      setError(`Failed to export ${label}.`)
    );
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <div className="w-8 h-8 border-2 border-white/20 border-t-[#A855F7] rounded-full animate-spin" />
        <p className="font-sans text-xs text-text-secondary">Loading telemetry...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 font-sans">
      
      {/* Top Welcome Banner */}
      <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#A855F7]" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 bg-[#A855F7]/15 border border-[#A855F7]/40 text-[#C084FC] text-xs font-semibold">
              <Terminal className="w-3.5 h-3.5" />
              <span>AWS SBG AIMT node dashboard</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Mission control & telemetry
            </h1>
            <p className="text-text-secondary text-xs font-normal max-w-xl">
              Real-time monitoring across event pipelines, Meetup syncs, QR validations, and GridFS CertifyHub credentials.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <button
              onClick={fetchDashboardData}
              className="btn-secondary py-2 px-3.5 text-xs flex items-center gap-2"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#A855F7]" />
              <span>Refresh telemetry</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Events */}
        <div className="bg-[#1B2230] border border-white/15 p-6 relative">
          <div className="flex items-center justify-between mb-3 text-xs text-text-secondary">
            <span className="text-xs font-medium">Total events</span>
            <Calendar className="w-4 h-4 text-[#A855F7]" />
          </div>
          <div className="font-display text-3xl sm:text-4xl font-bold text-white">
            {stats?.totalEvents ?? 0}
          </div>
          <p className="text-xs text-text-muted mt-2">Active & completed sessions</p>
        </div>

        {/* Total Registrations */}
        <div className="bg-[#1B2230] border border-white/15 p-6 relative">
          <div className="flex items-center justify-between mb-3 text-xs text-text-secondary">
            <span className="text-xs font-medium">Registrations</span>
            <Users className="w-4 h-4 text-[#EC45E8]" />
          </div>
          <div className="font-display text-3xl sm:text-4xl font-bold text-white">
            {stats?.totalRegistrations ?? 0}
          </div>
          <p className="text-xs text-text-muted mt-2">Confirmed Meetup RSVPs</p>
        </div>

        {/* Total Attendance */}
        <div className="bg-[#1B2230] border border-white/15 p-6 relative">
          <div className="flex items-center justify-between mb-3 text-xs text-text-secondary">
            <span className="text-xs font-medium">Attendance</span>
            <CheckSquare className="w-4 h-4 text-[#FF9800]" />
          </div>
          <div className="font-display text-3xl sm:text-4xl font-bold text-white">
            {stats?.totalAttendance ?? 0}
          </div>
          <p className="text-xs text-text-muted mt-2">QR validated attendees</p>
        </div>

        {/* Total Certificates */}
        <div className="bg-[#1B2230] border border-white/15 p-6 relative">
          <div className="flex items-center justify-between mb-3 text-xs text-text-secondary">
            <span className="text-xs font-medium">Certificates</span>
            <Award className="w-4 h-4 text-[#A855F7]" />
          </div>
          <div className="font-display text-3xl sm:text-4xl font-bold text-white">
            {stats?.totalCertificates ?? 0}
          </div>
          <p className="text-xs text-text-muted mt-2">Stored on MongoDB GridFS</p>
        </div>

      </div>

      {/* Quick Launch & CSV / Excel Exports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Quick Launch Actions */}
        <div className="bg-[#1B2230] border border-white/15 p-6 space-y-4">
          <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#A855F7]" />
            <span>Fast navigation actions</span>
          </h3>

          <div
            className={
              SHOW_CERTIFYHUB_TAB
                ? 'grid grid-cols-2 gap-3 text-xs'
                : 'grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs'
            }
          >
            <Link
              to="/admin/events"
              className="p-3 bg-[#11151D] border border-white/10 hover:border-[#A855F7] transition-colors flex items-center justify-between group"
            >
              <span>Manage events</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-text-muted group-hover:text-[#A855F7]" />
            </Link>

            <Link
              to="/admin/registrations"
              className="p-3 bg-[#11151D] border border-white/10 hover:border-[#A855F7] transition-colors flex items-center justify-between group"
            >
              <span>RSVP pipeline</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-text-muted group-hover:text-[#A855F7]" />
            </Link>

            {SHOW_CERTIFYHUB_TAB && (
              <Link
                to="/admin/certifications"
                className="p-3 bg-[#11151D] border border-white/10 hover:border-[#A855F7] transition-colors flex items-center justify-between group"
              >
                <span>Issue certificates</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-text-muted group-hover:text-[#A855F7]" />
              </Link>
            )}

            <Link
              to="/admin/team"
              className="p-3 bg-[#11151D] border border-white/10 hover:border-[#A855F7] transition-colors flex items-center justify-between group"
            >
              <span>Team & photos</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-text-muted group-hover:text-[#A855F7]" />
            </Link>
          </div>
        </div>

        {/* Data Exports (Preserving Test 8 requirement) */}
        <div className="bg-[#1B2230] border border-white/15 p-6 space-y-4">
          <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#FF9800]" />
            <span>Export community records</span>
          </h3>

          <div className="space-y-2.5 text-xs">
            <button
              type="button"
              onClick={() =>
                handleExport(
                  '/api/events/admin/registrations/export',
                  'registrations.csv',
                  'registrations CSV'
                )
              }
              className="w-full p-3 bg-[#11151D] border border-white/10 hover:border-[#FF9800] transition-colors flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2">
                <Download className="w-4 h-4 text-[#FF9800]" />
                <span>Export registrations (CSV)</span>
              </div>
              <span className="text-xs text-text-muted">Excel-safe text</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleExport(
                  '/api/events/admin/registrations/export?format=xlsx',
                  'registrations.xlsx',
                  'registrations Excel file'
                )
              }
              className="w-full p-3 bg-[#11151D] border border-white/10 hover:border-emerald-400 transition-colors flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2">
                <Download className="w-4 h-4 text-emerald-400" />
                <span>Export registrations (Excel .xlsx)</span>
              </div>
              <span className="text-xs text-text-muted">Roll numbers safe</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleExport(
                  '/api/attendance/admin/export',
                  'attendance-scans.csv',
                  'attendance CSV'
                )
              }
              className="w-full p-3 bg-[#11151D] border border-white/10 hover:border-[#FF9800] transition-colors flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2">
                <Download className="w-4 h-4 text-[#FF9800]" />
                <span>Export attendance scans (CSV)</span>
              </div>
              <span className="text-xs text-text-muted">Excel-safe text</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleExport(
                  '/api/attendance/admin/export?format=xlsx',
                  'attendance-scans.xlsx',
                  'attendance Excel file'
                )
              }
              className="w-full p-3 bg-[#11151D] border border-white/10 hover:border-emerald-400 transition-colors flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2">
                <Download className="w-4 h-4 text-emerald-400" />
                <span>Export attendance scans (Excel .xlsx)</span>
              </div>
              <span className="text-xs text-text-muted">Roll numbers safe</span>
            </button>
          </div>
        </div>

      </div>

      {/* Recent Activity Audit Table */}
      <div className="bg-[#1B2230] border border-white/15 p-6 space-y-4">
        <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
          <Clock className="w-4 h-4 text-text-muted" />
          <span>Recent activity & audit log</span>
        </h3>

        {activityLogs.length === 0 ? (
          <p className="text-xs text-text-muted">No recent activity logged in this session.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-text-muted text-xs font-semibold">
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Entity</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-text-secondary">
                {activityLogs.slice(0, 8).map((log, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-3 whitespace-nowrap text-text-muted">
                      {log.createdAt ? new Date(log.createdAt).toLocaleTimeString() : 'Recent'}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-white">{log.action || 'Activity'}</td>
                    <td className="py-2.5 px-3 truncate max-w-xs">{log.entityType || 'Record'}</td>
                    <td className="py-2.5 px-3 text-[#A855F7] text-xs font-medium capitalize">{log.status || 'Success'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default AdminOverview;