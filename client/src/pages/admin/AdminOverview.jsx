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
  Sparkles,
  RefreshCw,
  PlusCircle,
  FileSpreadsheet,
  QrCode
} from 'lucide-react';
import api from '../../api/axios';

const AdminOverview = () => {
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
      setError(err.response?.data?.message || 'Failed to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <div className="w-10 h-10 border-4 border-primary border-t-accent-lime rounded-full animate-spin"></div>
        <p className="font-black text-sm uppercase text-dark tracking-wider">Loading CMS Overview...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top Welcome Banner */}
      <div className="bg-primary text-white border-3 border-dark rounded-3xl p-6 sm:p-8 shadow-neo relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 bg-accent-lime text-dark px-3 py-1 rounded-full font-black text-xs uppercase tracking-wider mb-2 border border-dark">
              <Sparkles className="w-3.5 h-3.5" />
              AWS SBG AIMT Admin Control
            </div>
            <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
              Community <span className="text-accent-yellow">Mission Control</span>
            </h1>
            <p className="text-white/80 text-xs sm:text-sm font-medium mt-1 max-w-xl">
              Live metrics across events, Meetup registration pipelines, QR attendance validations, and GridFS CertifyHub credentials.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              onClick={fetchDashboardData}
              className="bg-white hover:bg-yellow-50 text-dark font-black text-xs uppercase px-4 py-2.5 rounded-xl border-2 border-dark shadow-neo-sm flex items-center gap-2 cursor-pointer transition-transform hover:scale-105"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh Metrics
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-100 border-2 border-dark p-4 rounded-xl flex items-center gap-3 shadow-neo-sm">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <p className="text-xs font-bold text-red-800">{error}</p>
        </div>
      )}

      {/* Primary KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Events KPI */}
        <div className="bg-white border-3 border-dark rounded-2xl p-5 shadow-neo">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black uppercase text-dark/70 tracking-wider">Events</span>
            <div className="w-10 h-10 rounded-xl bg-primary text-white border-2 border-dark flex items-center justify-center">
              <Calendar className="w-5 h-5 text-accent-lime" />
            </div>
          </div>
          <div className="text-3xl font-black text-dark">{stats?.totalEvents ?? 0}</div>
          <div className="mt-2 text-xs font-bold text-dark/60 flex items-center gap-1.5">
            <span className="text-primary font-black">{stats?.upcomingEvents ?? 0} Upcoming</span>
            <span>•</span>
            <span>{stats?.completedEvents ?? 0} Completed</span>
          </div>
        </div>

        {/* Registrations KPI */}
        <div className="bg-white border-3 border-dark rounded-2xl p-5 shadow-neo">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black uppercase text-dark/70 tracking-wider">Registrations</span>
            <div className="w-10 h-10 rounded-xl bg-accent-lime text-dark border-2 border-dark flex items-center justify-center">
              <Users className="w-5 h-5 text-dark" />
            </div>
          </div>
          <div className="text-3xl font-black text-dark">{stats?.totalRegistrations ?? 0}</div>
          <div className="mt-2 text-xs font-bold text-dark/60 flex items-center gap-1.5">
            <span className="text-green-700 font-black">{stats?.participantConfirmations ?? 0} Confirmed</span>
            <span>•</span>
            <span className="text-amber-600">{stats?.pendingMeetupConfirmations ?? 0} Pending Meetup</span>
          </div>
        </div>

        {/* Attendance KPI */}
        <div className="bg-white border-3 border-dark rounded-2xl p-5 shadow-neo">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black uppercase text-dark/70 tracking-wider">QR Attendance</span>
            <div className="w-10 h-10 rounded-xl bg-accent-yellow text-dark border-2 border-dark flex items-center justify-center">
              <CheckSquare className="w-5 h-5 text-dark" />
            </div>
          </div>
          <div className="text-3xl font-black text-dark">{stats?.totalAttendance ?? 0}</div>
          <div className="mt-2 text-xs font-bold text-dark/60">
            Direct QR Scans & Verified Check-ins
          </div>
        </div>

        {/* CertifyHub KPI */}
        <div className="bg-white border-3 border-dark rounded-2xl p-5 shadow-neo">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black uppercase text-dark/70 tracking-wider">Certificates</span>
            <div className="w-10 h-10 rounded-xl bg-primary text-white border-2 border-dark flex items-center justify-center">
              <Award className="w-5 h-5 text-accent-yellow" />
            </div>
          </div>
          <div className="text-3xl font-black text-dark">{stats?.totalCertificates ?? 0}</div>
          <div className="mt-2 text-xs font-bold text-dark/60 flex items-center gap-1.5">
            <span className="text-primary font-black">{stats?.totalCertificateDownloads ?? 0} Downloads</span>
            <span>•</span>
            <span>GridFS Persistent</span>
          </div>
        </div>

      </div>

      {/* Quick Action Shortcuts */}
      <div className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo">
        <h2 className="text-base font-black text-dark uppercase tracking-tight mb-4 flex items-center gap-2">
          <span>Quick Admin Workflows</span>
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Link
            to="/admin/events"
            className="flex flex-col items-center text-center p-4 rounded-xl border-2 border-dark bg-bg-offwhite hover:bg-primary hover:text-white transition-all shadow-neo-sm group cursor-pointer"
          >
            <PlusCircle className="w-6 h-6 mb-2 text-primary group-hover:text-accent-lime transition-colors" />
            <span className="font-black text-xs uppercase">Manage Events</span>
          </Link>

          <Link
            to="/admin/certifications"
            className="flex flex-col items-center text-center p-4 rounded-xl border-2 border-dark bg-bg-offwhite hover:bg-primary hover:text-white transition-all shadow-neo-sm group cursor-pointer"
          >
            <Award className="w-6 h-6 mb-2 text-primary group-hover:text-accent-lime transition-colors" />
            <span className="font-black text-xs uppercase">Upload Certs (ZIP/CSV)</span>
          </Link>

          <Link
            to="/admin/attendance"
            className="flex flex-col items-center text-center p-4 rounded-xl border-2 border-dark bg-bg-offwhite hover:bg-primary hover:text-white transition-all shadow-neo-sm group cursor-pointer"
          >
            <QrCode className="w-6 h-6 mb-2 text-primary group-hover:text-accent-lime transition-colors" />
            <span className="font-black text-xs uppercase">Event QR Code</span>
          </Link>

          <Link
            to="/admin/registrations"
            className="flex flex-col items-center text-center p-4 rounded-xl border-2 border-dark bg-bg-offwhite hover:bg-primary hover:text-white transition-all shadow-neo-sm group cursor-pointer"
          >
            <FileSpreadsheet className="w-6 h-6 mb-2 text-primary group-hover:text-accent-lime transition-colors" />
            <span className="font-black text-xs uppercase">Export Roster</span>
          </Link>
        </div>
      </div>

      {/* Grid: Registration Pipeline Details & Activity Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Registration & Attendance Status Overview (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo">
            <h3 className="text-base font-black text-dark uppercase tracking-tight mb-4">
              Two-Step Meetup Funnel
            </h3>
            
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-black uppercase text-dark mb-1">
                  <span>Step 1: Pending Meetup Redirect</span>
                  <span className="text-amber-600">{stats?.pendingMeetupConfirmations ?? 0}</span>
                </div>
                <div className="w-full bg-bg-offwhite h-3 rounded-full border-2 border-dark overflow-hidden">
                  <div
                    className="bg-accent-yellow h-full transition-all"
                    style={{
                      width: `${
                        stats?.totalRegistrations
                          ? Math.min(100, Math.round((stats.pendingMeetupConfirmations / stats.totalRegistrations) * 100))
                          : 0
                      }%`
                    }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-black uppercase text-dark mb-1">
                  <span>Step 2: Participant Confirmed</span>
                  <span className="text-green-700">{stats?.participantConfirmations ?? 0}</span>
                </div>
                <div className="w-full bg-bg-offwhite h-3 rounded-full border-2 border-dark overflow-hidden">
                  <div
                    className="bg-accent-lime h-full transition-all"
                    style={{
                      width: `${
                        stats?.totalRegistrations
                          ? Math.min(100, Math.round((stats.participantConfirmations / stats.totalRegistrations) * 100))
                          : 0
                      }%`
                    }}
                  ></div>
                </div>
              </div>

              <div className="pt-4 border-t-2 border-dark/15 text-xs text-dark/70 font-medium">
                Participants must complete registration on external AWS Meetup and confirm with declaration before seat confirmation.
              </div>
            </div>
          </div>

          {/* Unread Inquiries Card */}
          <div className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-black text-dark text-sm uppercase">Inbound Messages</h4>
                <p className="text-xs text-dark/60 font-medium mt-0.5">
                  {stats?.unreadMessages ?? 0} unread community inquiries
                </p>
              </div>
              <Link
                to="/admin/messages"
                className="bg-accent-yellow text-dark font-black text-xs uppercase px-3 py-1.5 rounded-lg border-2 border-dark shadow-neo-sm hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
              >
                View Messages
              </Link>
            </div>
          </div>
        </div>

        {/* Activity Stream (7 cols) */}
        <div className="lg:col-span-7">
          <div className="bg-white border-3 border-dark rounded-2xl p-6 shadow-neo">
            <h3 className="text-base font-black text-dark uppercase tracking-tight mb-4 flex items-center justify-between">
              <span>Recent Activity Logs</span>
              <span className="text-xs text-dark/60 font-bold">Audit Trail</span>
            </h3>

            {activityLogs.length === 0 ? (
              <div className="text-center py-10 text-dark/60 text-xs font-bold">
                No recent activity recorded yet.
              </div>
            ) : (
              <div className="divide-y-2 divide-dark/10">
                {activityLogs.map((log) => (
                  <div key={log._id} className="py-3 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/30 text-primary flex items-center justify-center shrink-0 mt-0.5">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-xs uppercase text-dark truncate">
                          {log.action?.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[10px] font-semibold text-dark/50 shrink-0">
                          {new Date(log.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-dark/80 font-medium mt-0.5 truncate">
                        {typeof log.details === 'string'
                          ? log.details
                          : log.details && typeof log.details === 'object'
                            ? (log.details.adminEmail
                                ? `Session: ${log.details.adminEmail} (${log.details.role || 'admin'})`
                                : log.details.title || log.details.name || log.details.action || JSON.stringify(log.details))
                            : (log.entityType || 'Action logged successfully')}
                      </p>
                      <div className="text-[10px] font-bold text-primary mt-0.5">
                        By: {log.performedBy?.name || 'Administrator'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};

export default AdminOverview;
