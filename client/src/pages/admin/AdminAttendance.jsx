import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Users,
  CheckCircle2,
  UserX,
  Percent,
  Search,
  Download,
  AlertCircle,
  Plus,
  RefreshCw,
  X,
  ChevronLeft,
  ChevronRight,
  Clock
} from 'lucide-react';
import api, { downloadAuthenticatedFile } from '../../api/axios';
import { AdminQrScanner } from '../../components/admin/AdminQrScanner';

const AUTO_SYNC_INTERVAL_MS = 12000;
const ERROR_BACKOFF_MS = 25000;

const formatRegistrationStatus = (status) => {
  switch (status) {
    case 'PARTICIPANT_CONFIRMED':
      return {
        label: 'Confirmed',
        className: 'border-[#A855F7]/40 text-[#A855F7] bg-[#A855F7]/10'
      };
    case 'WALK_IN':
      return {
        label: 'Walk-in',
        className: 'border-[#FF9800]/40 text-[#FF9800] bg-[#FF9800]/10'
      };
    default:
      return {
        label: 'Pending',
        className: 'border-white/15 text-text-muted bg-[#11151D]'
      };
  }
};

const formatVerificationType = (via) => {
  if (!via) return '—';
  switch (via) {
    case 'QR_SCAN':
    case 'PARTICIPANT_PASS':
      return 'QR pass';
    case 'QR_CODE':
      return 'Event QR';
    case 'ADMIN_MANUAL':
      return 'Manual';
    default:
      return via;
  }
};

export const AdminAttendance = () => {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);

  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState({
    totalRegistered: 0,
    totalAttended: 0,
    totalAbsent: 0,
    attendancePercentage: 0
  });
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    pages: 1,
    limit: 25
  });

  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters & sorting
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState('checkin_desc');
  const [page, setPage] = useState(1);

  // Manual check-in modal state
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    rollNumber: '',
    fullName: '',
    email: ''
  });
  const [marking, setMarking] = useState(false);

  const mountedRef = useRef(true);
  const overviewInFlightRef = useRef(false);
  const mutationInFlightRef = useRef(false);
  const backoffUntilRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Debounce search input to avoid excessive backend queries while typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchEvents = useCallback(async () => {
    try {
      if (mountedRef.current) {
        setLoadingEvents(true);
        setError('');
      }
      const eventsRes = await api.get('/api/events/admin/all');
      if (eventsRes.data?.success && mountedRef.current) {
        const evs = eventsRes.data.events || [];
        setEvents(evs);
        if (evs.length > 0 && !selectedEventId) {
          setSelectedEventId(evs[0]._id);
          setSelectedEvent(evs[0]);
        }
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(err.response?.data?.message || 'Failed to fetch events');
      }
    } finally {
      if (mountedRef.current) {
        setLoadingEvents(false);
      }
    }
  }, [selectedEventId]);

  const fetchOverview = useCallback(
    async ({ silent = false, fromAutoSync = false } = {}) => {
      if (!selectedEventId) return;
      if (overviewInFlightRef.current) return;
      if (fromAutoSync && (mutationInFlightRef.current || document.visibilityState === 'hidden')) {
        return;
      }

      overviewInFlightRef.current = true;
      try {
        if (!silent && mountedRef.current) {
          setLoadingOverview(true);
        }
        if (!fromAutoSync && mountedRef.current) {
          setError('');
        }

        const params = new URLSearchParams({
          eventId: selectedEventId,
          status: statusFilter,
          sort: sortOrder,
          page: String(page),
          limit: '25'
        });
        if (debouncedSearch) {
          params.set('search', debouncedSearch);
        }

        const res = await api.get(`/api/attendance/admin/overview?${params.toString()}`);
        if (res.data?.success && mountedRef.current) {
          setRecords(res.data.records || []);
          setStats(
            res.data.stats || {
              totalRegistered: 0,
              totalAttended: 0,
              totalAbsent: 0,
              attendancePercentage: 0
            }
          );
          setPagination(
            res.data.pagination || {
              total: 0,
              page: 1,
              pages: 1,
              limit: 25
            }
          );
        }
        backoffUntilRef.current = 0;
      } catch (err) {
        if (!mountedRef.current) return;
        if (fromAutoSync) {
          backoffUntilRef.current = Date.now() + ERROR_BACKOFF_MS;
        } else {
          setError(err.response?.data?.message || 'Failed to fetch attendance overview');
        }
      } finally {
        overviewInFlightRef.current = false;
        if (!silent && mountedRef.current) {
          setLoadingOverview(false);
        }
      }
    },
    [selectedEventId, statusFilter, sortOrder, page, debouncedSearch]
  );

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    if (selectedEventId) {
      const found = events.find((e) => e._id === selectedEventId);
      setSelectedEvent(found || null);
      fetchOverview();
    }
  }, [selectedEventId, events, fetchOverview]);

  // Silent live sync for attendance desk (skips while modal open, typing, mutating, or hidden)
  useEffect(() => {
    if (!selectedEventId) return;

    const runAutoSync = () => {
      if (document.visibilityState === 'hidden') return;
      if (showManualModal || marking || mutationInFlightRef.current || overviewInFlightRef.current) {
        return;
      }
      if (Date.now() < backoffUntilRef.current) return;

      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
        return;
      }
      if (document.querySelector('[role="dialog"], [aria-modal="true"]')) {
        return;
      }

      fetchOverview({ silent: true, fromAutoSync: true });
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
  }, [selectedEventId, showManualModal, marking, fetchOverview]);

  const handleManualMark = async (e) => {
    e.preventDefault();
    if (!manualForm.rollNumber.trim() || !manualForm.fullName.trim() || !manualForm.email.trim()) {
      setError('Full name, email address, and college roll number are required.');
      return;
    }

    mutationInFlightRef.current = true;
    setMarking(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/api/attendance/admin/manual', {
        eventId: selectedEventId,
        participantName: manualForm.fullName.trim(),
        rollNumber: manualForm.rollNumber.trim(),
        email: manualForm.email.trim()
      });

      if (res.data?.success && mountedRef.current) {
        setSuccess(`Attendance marked for ${manualForm.fullName.trim()}`);
        setManualForm({
          rollNumber: '',
          fullName: '',
          email: ''
        });
        setShowManualModal(false);
        backoffUntilRef.current = 0;
        await fetchOverview({ silent: true });
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(err.response?.data?.message || 'Failed to mark manual attendance');
      }
    } finally {
      mutationInFlightRef.current = false;
      if (mountedRef.current) {
        setMarking(false);
      }
    }
  };

  const handleExport = (format = 'csv') => {
    const isXlsx = format === 'xlsx';
    const queryParts = [];
    if (selectedEventId) queryParts.push(`eventId=${encodeURIComponent(selectedEventId)}`);
    if (isXlsx) queryParts.push('format=xlsx');
    const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    const slugPart = selectedEvent?.slug || 'all-events';
    const filename = `attendance-${slugPart}.${isXlsx ? 'xlsx' : 'csv'}`;
    setError('');
    downloadAuthenticatedFile(`/api/attendance/admin/export${query}`, filename).catch(() =>
      setError(`Failed to export attendance ${isXlsx ? 'Excel file' : 'CSV'}.`)
    );
  };

  return (
    <div className="space-y-6 font-sans text-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-xs text-[#A855F7] font-semibold">
            Attendance management
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            QR check-in &amp; attendance
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Scan participant event passes live, inspect attendance history, and export verified rosters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fetchOverview()}
            disabled={!selectedEventId || loadingOverview}
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setShowManualModal(true)}
            disabled={!selectedEventId}
            className="btn-primary py-2 px-3 text-xs disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Manual check-in</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            disabled={!selectedEventId}
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#FF9800]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            disabled={!selectedEventId}
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {success && (
        <div className="p-4 bg-[#A855F7]/10 border border-[#A855F7]/30 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#A855F7] shrink-0" />
            <span>{success}</span>
          </div>
          <button type="button" onClick={() => setSuccess('')} aria-label="Dismiss success">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError('')} aria-label="Dismiss error">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Event selector */}
      <div className="bg-[#1B2230] border border-white/15 p-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="w-full md:max-w-md">
          <label htmlFor="attendance-event-select" className="block text-xs text-text-muted mb-1 font-semibold">
            Selected event session
          </label>
          <select
            id="attendance-event-select"
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setPage(1);
            }}
            disabled={loadingEvents || events.length === 0}
            className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-white text-xs focus:outline-none focus:border-[#A855F7]"
          >
            {events.length === 0 ? (
              <option value="">No events created yet</option>
            ) : (
              events.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  {ev.title} ({ev.eventDate || ev.date ? new Date(ev.eventDate || ev.date).toLocaleDateString() : 'TBD'})
                </option>
              ))
            )}
          </select>
        </div>

        {selectedEvent && (
          <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary">
            <div>
              <span className="text-text-muted">Mode: </span>
              <span className="text-white font-semibold">{selectedEvent.eventMode || 'Session'}</span>
            </div>
            <div>
              <span className="text-text-muted">Venue: </span>
              <span className="text-white font-semibold">{selectedEvent.venue || 'AIMT Campus'}</span>
            </div>
          </div>
        )}
      </div>

      {/* 1. Attendance Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#1B2230] border border-white/15 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-muted font-medium">Total registered</span>
            <Users className="w-4 h-4 text-[#A855F7]" />
          </div>
          <p className="font-display text-2xl font-bold text-white">{stats.totalRegistered}</p>
          <p className="text-xs text-text-secondary">Confirmed participants</p>
        </div>

        <div className="bg-[#1B2230] border border-white/15 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-muted font-medium">Total attendees</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="font-display text-2xl font-bold text-emerald-400">{stats.totalAttended}</p>
          <p className="text-xs text-text-secondary">Verified check-ins</p>
        </div>

        <div className="bg-[#1B2230] border border-white/15 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-muted font-medium">Absent participants</span>
            <UserX className="w-4 h-4 text-[#FF9800]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#FF9800]">{stats.totalAbsent}</p>
          <p className="text-xs text-text-secondary">Awaiting scan</p>
        </div>

        <div className="bg-[#1B2230] border border-white/15 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-muted font-medium">Attendance rate</span>
            <Percent className="w-4 h-4 text-[#EC45E8]" />
          </div>
          <p className="font-display text-2xl font-bold text-white">{stats.attendancePercentage}%</p>
          <p className="text-xs text-text-secondary">Confirmed turnout</p>
        </div>
      </div>

      {/* 2. Primary Check-in Focus: Live QR Scanner */}
      <AdminQrScanner
        eventId={selectedEventId}
        eventTitle={selectedEvent?.title}
        onScanSuccess={() => fetchOverview({ silent: true })}
      />

      {/* 3 & 4. Participant Records & Attendance History */}
      <div className="space-y-4">
        <div className="bg-[#1B2230] border border-white/15 p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-6">
            <label htmlFor="attendance-search" className="block text-xs text-text-muted mb-1 font-semibold">
              Participant records &amp; attendance history
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                id="attendance-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, roll number, or email..."
                className="w-full pl-9 pr-4 py-2 bg-[#11151D] border border-white/15 text-white placeholder-text-muted focus:outline-none focus:border-[#A855F7]"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="attendance-status-filter" className="block text-xs text-text-muted mb-1 font-semibold">
              Attendance status
            </label>
            <select
              id="attendance-status-filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-white text-xs focus:outline-none focus:border-[#A855F7]"
            >
              <option value="ALL">All participants</option>
              <option value="PRESENT">Present only</option>
              <option value="ABSENT">Absent only</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="attendance-sort" className="block text-xs text-text-muted mb-1 font-semibold">
              Sort order
            </label>
            <select
              id="attendance-sort"
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value);
                setPage(1);
              }}
              className="w-full bg-[#11151D] border border-white/15 px-3 py-2 text-white text-xs focus:outline-none focus:border-[#A855F7]"
            >
              <option value="checkin_desc">Latest check-in first</option>
              <option value="checkin_asc">Earliest check-in first</option>
              <option value="name_asc">Participant name (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="bg-[#1B2230] border border-white/15 overflow-hidden">
          {loadingOverview ? (
            <div className="p-8 text-center text-text-secondary">
              Syncing participant roster and attendance ledger...
            </div>
          ) : records.length === 0 ? (
            <div className="p-8 text-center text-text-muted">
              No matching participant or attendance records found for this event.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#11151D] border-b border-white/10 text-xs font-semibold text-text-muted">
                      <th className="py-3 px-4">Participant name</th>
                      <th className="py-3 px-4">Roll number</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Registration</th>
                      <th className="py-3 px-4">Attendance</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4">Check-in timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-text-secondary">
                    {records.map((rec) => {
                      const regBadge = formatRegistrationStatus(rec.registrationStatus);
                      const isPresent = rec.attendanceStatus === 'PRESENT';
                      return (
                        <tr key={rec._id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-4 font-bold text-white text-sm whitespace-nowrap">
                            {rec.participantName}
                          </td>
                          <td className="py-3 px-4 text-white font-semibold whitespace-nowrap">
                            {rec.rollNumber}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-text-muted">
                            {rec.email}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className={`px-2 py-0.5 text-xs font-semibold border ${regBadge.className}`}>
                              {regBadge.label}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {isPresent ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold border border-emerald-500/40 text-emerald-400 bg-emerald-950/20">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Present</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold border border-white/15 text-text-muted bg-[#11151D]">
                                <Clock className="w-3 h-3" />
                                <span>Absent</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-xs text-text-secondary">
                            {formatVerificationType(rec.verifiedVia)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-text-muted">
                            {rec.attendedAt
                              ? new Date(rec.attendedAt).toLocaleString()
                              : 'Not checked in'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="px-4 py-3 bg-[#11151D] border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-text-secondary">
                <span>
                  Showing page {pagination.page} of {pagination.pages} ({pagination.total} total records)
                </span>
                {pagination.pages > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="btn-secondary py-1.5 px-3 text-xs flex items-center gap-1 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Previous</span>
                    </button>
                    <button
                      type="button"
                      disabled={page >= pagination.pages}
                      onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                      className="btn-secondary py-1.5 px-3 text-xs flex items-center gap-1 disabled:opacity-40"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* MANUAL CHECK-IN MODAL */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2230] border border-white/20 p-6 sm:p-8 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-display font-bold text-base text-white">Manual attendee check-in</h2>
              <button type="button" onClick={() => setShowManualModal(false)} aria-label="Close modal">
                <X className="w-4 h-4 text-text-muted" />
              </button>
            </div>

            <form onSubmit={handleManualMark} className="space-y-4">
              <div>
                <label className="block font-medium text-text-secondary mb-1">Full name *</label>
                <input
                  type="text"
                  required
                  value={manualForm.fullName}
                  onChange={(e) => setManualForm({ ...manualForm, fullName: e.target.value })}
                  placeholder="e.g. Alok Verma"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div>
                <label className="block font-medium text-text-secondary mb-1">College roll number *</label>
                <input
                  type="text"
                  required
                  value={manualForm.rollNumber}
                  onChange={(e) => setManualForm({ ...manualForm, rollNumber: e.target.value })}
                  placeholder="e.g. 2101650100001"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div>
                <label className="block font-medium text-text-secondary mb-1">Email address *</label>
                <input
                  type="email"
                  required
                  value={manualForm.email}
                  onChange={(e) => setManualForm({ ...manualForm, email: e.target.value })}
                  placeholder="alok@aimt.edu.in"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div className="pt-2 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="btn-secondary py-2 px-4 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={marking}
                  className="btn-primary py-2 px-5 text-xs disabled:opacity-50"
                >
                  {marking ? 'Marking...' : 'Record attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAttendance;