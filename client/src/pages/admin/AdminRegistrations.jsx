import React, { useState, useEffect, useCallback, useRef, useMemo, useDeferredValue } from 'react';
import {
  Search,
  Download,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  QrCode,
  Clock,
  X
} from 'lucide-react';
import api, { downloadAuthenticatedFile } from '../../api/axios';

const STATUS_BADGE = {
  PARTICIPANT_CONFIRMED: {
    label: 'Approved / Confirmed',
    classes: 'border-emerald-500/40 text-emerald-300 bg-emerald-950/30'
  },
  PENDING_ADMIN_APPROVAL: {
    label: 'Pending Approval',
    classes: 'border-amber-500/40 text-amber-300 bg-amber-950/30'
  },
  PENDING_MEETUP_CONFIRMATION: {
    label: 'Pending Meetup',
    classes: 'border-white/20 text-text-secondary bg-[#11151D]'
  },
  REJECTED: {
    label: 'Rejected',
    classes: 'border-red-500/40 text-red-300 bg-red-950/30'
  },
  CANCELLED: {
    label: 'Cancelled',
    classes: 'border-zinc-500/40 text-zinc-400 bg-zinc-900/40'
  }
};

const AUTO_SYNC_INTERVAL_MS = 12000;
const ERROR_BACKOFF_MS = 25000;

export const AdminRegistrations = () => {
  const [registrations, setRegistrations] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const mountedRef = useRef(true);
  const fetchInFlightRef = useRef(false);
  const mutationInFlightRef = useRef(false);
  const backoffUntilRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchData = useCallback(async ({ silent = false, fromAutoSync = false } = {}) => {
    if (fetchInFlightRef.current) return;
    if (fromAutoSync && (mutationInFlightRef.current || document.visibilityState === 'hidden')) {
      return;
    }

    fetchInFlightRef.current = true;
    try {
      if (!silent && mountedRef.current) {
        setLoading(true);
      }
      if (!fromAutoSync && mountedRef.current) {
        setError('');
      }

      const [regRes, eventsRes] = await Promise.all([
        api.get('/api/events/admin/registrations', {
          params: { limit: 500, _t: Date.now() }
        }),
        api.get('/api/events/admin/all', {
          params: { _t: Date.now() }
        })
      ]);

      if (!mountedRef.current) return;

      if (regRes.data?.success) {
        setRegistrations(regRes.data.registrations || []);
      }
      if (eventsRes.data?.success) {
        setEvents(eventsRes.data.events || []);
      }
      backoffUntilRef.current = 0;
    } catch (err) {
      if (!mountedRef.current) return;
      if (fromAutoSync) {
        backoffUntilRef.current = Date.now() + ERROR_BACKOFF_MS;
      } else {
        setError(err.response?.data?.message || 'Failed to fetch registrations data');
      }
    } finally {
      fetchInFlightRef.current = false;
      if (!silent && mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Silent live sync for admin desk (skips while typing, mutating, or tab hidden)
  useEffect(() => {
    const runAutoSync = () => {
      if (document.visibilityState === 'hidden') return;
      if (mutationInFlightRef.current || fetchInFlightRef.current) return;
      if (Date.now() < backoffUntilRef.current) return;

      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
        return;
      }

      fetchData({ silent: true, fromAutoSync: true });
    };

    const timer = setInterval(runAutoSync, AUTO_SYNC_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        runAutoSync();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchData]);

  const runStatusMutation = async ({ id, requestFn, fallbackSuccess, fallbackError }) => {
    mutationInFlightRef.current = true;
    try {
      setBusyId(id);
      setError('');
      setActionSuccess('');
      const res = await requestFn();
      if (res.data?.success && mountedRef.current) {
        const persisted = res.data.registration;
        setActionSuccess(res.data.message || fallbackSuccess);
        if (persisted) {
          setRegistrations((prev) =>
            prev.map((r) => (r._id === id ? { ...r, ...persisted } : r))
          );
        }
        backoffUntilRef.current = 0;
        await fetchData({ silent: true });
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(err.response?.data?.message || fallbackError);
      }
    } finally {
      mutationInFlightRef.current = false;
      if (mountedRef.current) {
        setBusyId('');
      }
    }
  };

  const handleApprove = (id) =>
    runStatusMutation({
      id,
      requestFn: () => api.post(`/api/events/admin/registrations/${id}/approve`),
      fallbackSuccess: 'Application approved and QR code issued.',
      fallbackError: 'Failed to approve registration'
    });

  const handleReject = (id) =>
    runStatusMutation({
      id,
      requestFn: () => api.post(`/api/events/admin/registrations/${id}/reject`),
      fallbackSuccess: 'Application rejected.',
      fallbackError: 'Failed to reject registration'
    });

  const handleStatusChange = (id, newStatus) =>
    runStatusMutation({
      id,
      requestFn: () =>
        api.patch(`/api/events/admin/registrations/${id}/status`, {
          status: newStatus
        }),
      fallbackSuccess: `Registration updated to ${newStatus}`,
      fallbackError: 'Failed to update registration status'
    });

  const handleExport = (format = 'csv') => {
    const isXlsx = format === 'xlsx';
    const url = isXlsx
      ? '/api/events/admin/registrations/export?format=xlsx'
      : '/api/events/admin/registrations/export';
    const filename = isXlsx ? 'registrations.xlsx' : 'registrations.csv';
    setError('');
    downloadAuthenticatedFile(url, filename).catch(() =>
      setError(`Failed to export registrations ${isXlsx ? 'Excel file' : 'CSV'}.`)
    );
  };

  const deferredSearch = useDeferredValue(search);

  const pendingApprovalCount = useMemo(
    () => registrations.filter((r) => r.registrationStatus === 'PENDING_ADMIN_APPROVAL').length,
    [registrations]
  );

  const filteredRegistrations = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return registrations.filter((reg) => {
      const matchesEvent =
        selectedEventId === 'all' ||
        (reg.eventId && (reg.eventId._id === selectedEventId || reg.eventId === selectedEventId));
      const matchesStatus = statusFilter === 'all' || reg.registrationStatus === statusFilter;
      const matchesSearch =
        !q ||
        (reg.participantName && reg.participantName.toLowerCase().includes(q)) ||
        (reg.email && reg.email.toLowerCase().includes(q)) ||
        (reg.rollNumber && reg.rollNumber.toLowerCase().includes(q)) ||
        (reg.department && reg.department.toLowerCase().includes(q)) ||
        (reg.branch && reg.branch.toLowerCase().includes(q));
      return matchesEvent && matchesStatus && matchesSearch;
    });
  }, [registrations, selectedEventId, statusFilter, deferredSearch]);

  return (
    <div className="space-y-6 font-sans text-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-xs text-[#A855F7] font-semibold">RSVP &amp; approval operations</span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Attendee registrations
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Review event applications, approve participants to generate unique QR passes, and export rosters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pendingApprovalCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === 'PENDING_ADMIN_APPROVAL' ? 'all' : 'PENDING_ADMIN_APPROVAL'
                )
              }
              className="py-2 px-3 text-xs border border-amber-500/40 bg-amber-950/30 text-amber-300 font-semibold flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{pendingApprovalCount} pending approval</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#FF9800]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={() => fetchData()}
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#A855F7]" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-4 bg-[#A855F7]/10 border border-[#A855F7]/30 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#A855F7]" />
            <span>{actionSuccess}</span>
          </div>
          <button type="button" onClick={() => setActionSuccess('')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError('')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="bg-[#1B2230] border border-white/15 p-4 flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, roll number, email, department, or branch..."
            className="w-full pl-9 pr-4 py-2 bg-[#11151D] border border-white/15 text-white placeholder-text-muted focus:outline-none focus:border-[#A855F7]"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="bg-[#11151D] border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-[#A855F7] w-full md:w-auto"
          >
            <option value="all">All Events ({registrations.length})</option>
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.title}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#11151D] border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-[#A855F7] w-full md:w-auto"
          >
            <option value="all">All Statuses</option>
            <option value="PENDING_ADMIN_APPROVAL">Pending Approval ({pendingApprovalCount})</option>
            <option value="PARTICIPANT_CONFIRMED">Approved / Confirmed</option>
            <option value="PENDING_MEETUP_CONFIRMATION">Pending Meetup</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Registrations Table */}
      <div className="bg-[#1B2230] border border-white/15 overflow-hidden">
        {loading ? (
          <div
            className="divide-y divide-white/5 animate-pulse"
            aria-busy="true"
            aria-label="Loading registrations"
          >
            <div className="h-10 bg-[#11151D] border-b border-white/10" />
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="px-4 py-4 grid grid-cols-1 md:grid-cols-5 gap-4 items-center"
              >
                <div className="space-y-2">
                  <div className="h-3.5 w-32 bg-white/10 rounded" />
                  <div className="h-2.5 w-44 bg-white/5 rounded" />
                </div>
                <div className="space-y-2">
                  <div className="h-3 w-24 bg-white/10 rounded" />
                  <div className="h-2.5 w-36 bg-white/5 rounded" />
                </div>
                <div className="h-3 w-40 bg-white/10 rounded" />
                <div className="h-5 w-28 bg-white/10 rounded" />
                <div className="h-7 w-28 bg-white/10 rounded md:ml-auto" />
              </div>
            ))}
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div className="p-8 text-center text-text-muted">No registrations found matching the filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#11151D] border-b border-white/10 text-xs font-semibold text-text-muted">
                  <th className="py-3 px-4">Participant details</th>
                  <th className="py-3 px-4">Roll &amp; academic info</th>
                  <th className="py-3 px-4">Event</th>
                  <th className="py-3 px-4">Status &amp; QR pass</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-text-secondary">
                {filteredRegistrations.map((reg) => {
                  const statusMeta = STATUS_BADGE[reg.registrationStatus] || {
                    label: reg.registrationStatus || 'Unknown',
                    classes: 'border-white/15 text-text-secondary bg-[#11151D]'
                  };
                  const hasAcademic = reg.department || reg.branch || reg.year || reg.section;
                  const academicSummary = [
                    reg.department,
                    reg.branch,
                    reg.year,
                    reg.section ? `Sec ${reg.section}` : ''
                  ]
                    .filter(Boolean)
                    .join(' • ');

                  const isPendingApproval = reg.registrationStatus === 'PENDING_ADMIN_APPROVAL';
                  const isBusy = busyId === reg._id;

                  return (
                    <tr key={reg._id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-white text-sm">{reg.participantName}</div>
                        <div className="text-xs text-text-muted">{reg.email}</div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-white">{reg.rollNumber}</div>
                        {hasAcademic && (
                          <div className="text-xs text-text-muted mt-0.5">{academicSummary}</div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="text-white font-semibold truncate max-w-xs">
                          {reg.eventId?.title || 'Unknown Event'}
                        </div>
                        {reg.eventId?.registrationMode === 'approval_required' && (
                          <span className="text-xs text-amber-300">Approval required</span>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap space-y-1">
                        <div>
                          <span className={`px-2 py-0.5 text-xs font-semibold border inline-block ${statusMeta.classes}`}>
                            {statusMeta.label}
                          </span>
                        </div>
                        {reg.registrationStatus === 'PARTICIPANT_CONFIRMED' && reg.qrTokenIssuedAt && (
                          <div className="flex items-center gap-1 text-xs text-[#A855F7]">
                            <QrCode className="w-3 h-3" />
                            <span>QR issued</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          {isPendingApproval && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleApprove(reg._id)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                                title="Approve application and generate QR code"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleReject(reg._id)}
                                className="px-2.5 py-1 bg-red-600/90 hover:bg-red-500 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                                title="Reject application"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}

                          <select
                            disabled={isBusy}
                            value={reg.registrationStatus || 'PENDING_MEETUP_CONFIRMATION'}
                            onChange={(e) => handleStatusChange(reg._id, e.target.value)}
                            aria-label={`Change status for ${reg.participantName}`}
                            className="bg-[#11151D] border border-white/15 px-2 py-1 text-white text-xs focus:outline-none focus:border-[#A855F7] disabled:opacity-50"
                          >
                            <option value="PENDING_ADMIN_APPROVAL">Pending Approval</option>
                            <option value="PARTICIPANT_CONFIRMED">Approved / Confirmed</option>
                            <option value="PENDING_MEETUP_CONFIRMATION">Pending Meetup</option>
                            <option value="REJECTED">Rejected</option>
                            <option value="CANCELLED">Cancelled</option>
                          </select>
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
    </div>
  );
};

export default AdminRegistrations;