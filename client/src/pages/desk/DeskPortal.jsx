import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  QrCode,
  Coffee,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Search,
  RefreshCw,
  Camera,
  X,
  LogOut,
  Users,
  UserCheck,
  UserX,
  ChevronLeft,
  ChevronRight,
  ArrowLeft
} from 'lucide-react';
import {
  deskAuthApi,
  deskOpsApi,
  getDeskSessionId,
  clearDeskToken
} from '../../api/deskApi';
import { DeskQrScanner } from '../../components/desk/DeskQrScanner';

const EMPTY_ATTENDANCE_STATS = {
  totalRegistered: 0,
  totalAttended: 0,
  totalAbsent: 0,
  attendancePercentage: 0
};

const EMPTY_REFRESHMENT_SUMMARY = {
  eligibleCount: 0,
  distributedCount: 0,
  pendingCount: 0,
  duplicateAttempts: 0
};

const AUTO_SYNC_INTERVAL_MS = 12000;
const ERROR_BACKOFF_MS = 25000;

export const DeskPortal = () => {
  const navigate = useNavigate();

  const [deskUser, setDeskUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [authRetryTick, setAuthRetryTick] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mode, setMode] = useState('attendance'); // 'attendance' | 'refreshment'

  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState('');

  // Attendance state
  const [attStats, setAttStats] = useState(EMPTY_ATTENDANCE_STATS);
  const [attRecords, setAttRecords] = useState([]);
  const [attPagination, setAttPagination] = useState({ total: 0, page: 1, pages: 1, limit: 50 });
  const [attSearch, setAttSearch] = useState('');
  const [attStatus, setAttStatus] = useState('ALL');
  const [attPage, setAttPage] = useState(1);
  const [attError, setAttError] = useState('');

  // Refreshment state
  const [qrInput, setQrInput] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [refSummary, setRefSummary] = useState(EMPTY_REFRESHMENT_SUMMARY);
  const [refHistory, setRefHistory] = useState([]);
  const [refResult, setRefResult] = useState(null);
  const [refLoading, setRefLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [refError, setRefError] = useState('');

  const mountedRef = useRef(true);
  const loadInFlightRef = useRef(false);
  const mutationInFlightRef = useRef(false);
  const backoffUntilRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Validate isolated desk session (preserve stored sessionId on transient network/5xx errors)
  useEffect(() => {
    let active = true;
    setAuthLoading(true);
    setAuthError('');

    deskAuthApi
      .me()
      .then(async (res) => {
        if (!active) return;
        if (!res.data?.success) {
          clearDeskToken();
          navigate('/desk/login', { replace: true });
          return;
        }
        setDeskUser(res.data.desk);
        try {
          const evRes = await deskOpsApi.getEvents();
          if (!active) return;
          const list = Array.isArray(evRes.data?.events) ? evRes.data.events : [];
          setEvents(list);
          if (list.length === 1) {
            setEventId(list[0]._id);
          }
        } catch {
          // Events stay empty if fetch fails; operator can retry
        }
      })
      .catch((err) => {
        if (!active) return;
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          clearDeskToken();
          navigate('/desk/login', { replace: true });
          return;
        }
        setAuthError(
          err?.response?.data?.message ||
            'Unable to verify scan desk session right now. Please check your connection and retry.'
        );
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, [navigate, authRetryTick]);

  const handleUnauthorized = useCallback(
    (err) => {
      if (err?.response?.status === 401) {
        clearDeskToken();
        navigate('/desk/login', { replace: true });
        return true;
      }
      return false;
    },
    [navigate]
  );

  const loadAttendance = useCallback(
    async (
      targetEventId = eventId,
      {
        search = attSearch,
        status = attStatus,
        page = attPage,
        silent = false,
        fromAutoSync = false
      } = {}
    ) => {
      if (!targetEventId) {
        if (mountedRef.current) {
          if (!fromAutoSync) setAttError('');
          setAttStats(EMPTY_ATTENDANCE_STATS);
          setAttRecords([]);
          setAttPagination({ total: 0, page: 1, pages: 1, limit: 50 });
        }
        return;
      }
      if (loadInFlightRef.current) return;
      if (fromAutoSync && (mutationInFlightRef.current || document.visibilityState === 'hidden')) {
        return;
      }

      loadInFlightRef.current = true;
      try {
        if (!silent && mountedRef.current) setAttError('');
        const res = await deskOpsApi.getAttendanceOverview({
          eventId: targetEventId,
          search,
          status,
          sort: 'checkin_desc',
          page,
          limit: 50
        });
        if (!mountedRef.current) return;
        setAttStats(res.data?.stats || EMPTY_ATTENDANCE_STATS);
        setAttRecords(Array.isArray(res.data?.records) ? res.data.records : []);
        setAttPagination(res.data?.pagination || { total: 0, page: 1, pages: 1, limit: 50 });
        backoffUntilRef.current = 0;
      } catch (err) {
        if (!mountedRef.current || handleUnauthorized(err)) return;
        if (fromAutoSync) {
          backoffUntilRef.current = Date.now() + ERROR_BACKOFF_MS;
        } else {
          setAttError(err.response?.data?.message || 'Failed to load attendance overview.');
        }
      } finally {
        loadInFlightRef.current = false;
      }
    },
    [eventId, attSearch, attStatus, attPage, handleUnauthorized]
  );

  const loadRefreshment = useCallback(
    async (targetEventId = eventId, { silent = false, fromAutoSync = false } = {}) => {
      if (!targetEventId) {
        if (mountedRef.current) {
          if (!fromAutoSync) setRefError('');
          setRefSummary(EMPTY_REFRESHMENT_SUMMARY);
          setRefHistory([]);
        }
        return;
      }
      if (loadInFlightRef.current) return;
      if (fromAutoSync && (mutationInFlightRef.current || document.visibilityState === 'hidden')) {
        return;
      }

      loadInFlightRef.current = true;
      try {
        if (!silent && mountedRef.current) setRefError('');
        const params = { eventId: targetEventId };
        const [sumRes, histRes] = await Promise.all([
          deskOpsApi.getRefreshmentSummary(params),
          deskOpsApi.getRefreshmentHistory(params)
        ]);
        if (!mountedRef.current) return;
        setRefSummary(sumRes.data?.data || EMPTY_REFRESHMENT_SUMMARY);
        setRefHistory(Array.isArray(histRes.data?.data) ? histRes.data.data : []);
        backoffUntilRef.current = 0;
      } catch (err) {
        if (!mountedRef.current || handleUnauthorized(err)) return;
        if (fromAutoSync) {
          backoffUntilRef.current = Date.now() + ERROR_BACKOFF_MS;
        } else {
          setRefSummary(EMPTY_REFRESHMENT_SUMMARY);
          setRefHistory([]);
          setRefError(err.response?.data?.message || 'Failed to load refreshment dashboard.');
        }
      } finally {
        loadInFlightRef.current = false;
      }
    },
    [eventId, handleUnauthorized]
  );

  // Trigger data load on event / mode / filter changes
  useEffect(() => {
    if (!deskUser || !eventId) return;
    if (mode === 'attendance') {
      loadAttendance(eventId, { search: attSearch, status: attStatus, page: attPage });
    } else {
      loadRefreshment(eventId);
    }
  }, [deskUser, eventId, mode, attStatus, attPage, attSearch, loadAttendance, loadRefreshment]);

  // Silent background sync (pauses while scanning refreshment QR, mutating, typing, or hidden)
  useEffect(() => {
    if (!deskUser || !eventId) return;

    const runAutoSync = () => {
      if (document.visibilityState === 'hidden') return;
      if (
        (mode === 'refreshment' && scannerOpen) ||
        refLoading ||
        confirming ||
        mutationInFlightRef.current ||
        loadInFlightRef.current
      ) {
        return;
      }
      if (Date.now() < backoffUntilRef.current) return;

      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
        return;
      }

      if (mode === 'attendance') {
        loadAttendance(eventId, { silent: true, fromAutoSync: true });
      } else {
        loadRefreshment(eventId, { silent: true, fromAutoSync: true });
      }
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
  }, [deskUser, eventId, mode, scannerOpen, refLoading, confirming, loadAttendance, loadRefreshment]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    // Capture sessionId before clearing so backend releases the exact MongoDB slot even without cross-origin cookies
    const sessionId = getDeskSessionId();

    try {
      await deskAuthApi.logout(sessionId);
    } catch {
      // Clear local token and sessionId even if server session already expired
    } finally {
      clearDeskToken();
      navigate('/desk/login', { replace: true });
    }
  };

  const handleEventChange = (nextId) => {
    setEventId(nextId);
    setAttPage(1);
    setAttSearch('');
    setAttStatus('ALL');
    setAttError('');
    setRefResult(null);
    setRefError('');
    setQrInput('');
    if (!nextId) {
      setAttStats(EMPTY_ATTENDANCE_STATS);
      setAttRecords([]);
      setRefSummary(EMPTY_REFRESHMENT_SUMMARY);
      setRefHistory([]);
    }
  };

  const verifyQrToken = async (rawToken) => {
    const token = String(rawToken || '').trim();
    if (!token) return;
    mutationInFlightRef.current = true;
    setQrInput(token);
    setRefLoading(true);
    setRefError('');
    try {
      const res = await deskOpsApi.verifyRefreshment({
        qrToken: token,
        eventId: eventId || undefined
      });
      if (mountedRef.current) {
        setRefResult(res.data);
      }
    } catch (err) {
      if (handleUnauthorized(err)) return;
      const payload = err.response?.data;
      if (mountedRef.current) {
        setRefResult(payload || null);
        setRefError(payload?.message || 'VERIFICATION FAILED – RETRY');
      }
    } finally {
      mutationInFlightRef.current = false;
      if (mountedRef.current) {
        setRefLoading(false);
      }
    }
  };

  const handleRefreshmentVerifySubmit = async (e) => {
    e?.preventDefault?.();
    await verifyQrToken(qrInput);
  };

  const handleConfirmRefreshment = async () => {
    if (!refResult?.participant?.registrationId) return;
    mutationInFlightRef.current = true;
    setConfirming(true);
    setRefError('');
    try {
      const res = await deskOpsApi.confirmRefreshment({
        registrationId: refResult.participant.registrationId,
        eventId: eventId || undefined
      });
      if (!mountedRef.current) return;
      setRefResult((prev) => ({
        ...prev,
        eligible: false,
        statusCode: res.data?.statusCode || 'RECEIVED',
        message: res.data?.message || 'REFRESHMENT SUCCESSFULLY ISSUED',
        participant: {
          ...prev?.participant,
          refreshmentStatus: res.data?.participant?.refreshmentStatus || 'RECEIVED',
          receivedAt: res.data?.participant?.receivedAt || new Date().toISOString()
        }
      }));
      backoffUntilRef.current = 0;
      await loadRefreshment(eventId, { silent: true });
    } catch (err) {
      if (handleUnauthorized(err)) return;
      const payload = err.response?.data;
      if (mountedRef.current) {
        setRefResult((prev) =>
          prev ? { ...prev, eligible: false, ...(payload || {}) } : payload || null
        );
        setRefError(payload?.message || 'VERIFICATION FAILED – RETRY');
      }
      await loadRefreshment(eventId, { silent: true });
    } finally {
      mutationInFlightRef.current = false;
      if (mountedRef.current) {
        setConfirming(false);
      }
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#11151D] gap-4 font-sans">
        <div className="w-10 h-10 border-2 border-white/20 border-t-[#A855F7] rounded-full animate-spin" />
        <p className="text-xs text-text-secondary">Validating scan desk credentials...</p>
      </div>
    );
  }

  if (authError && !deskUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#11151D] px-4 font-sans">
        <div className="max-w-md w-full bg-[#1B2230] border border-white/15 p-6 space-y-4 text-center">
          <ShieldAlert className="w-8 h-8 text-amber-400 mx-auto" />
          <p className="text-sm text-white font-medium">{authError}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setAuthRetryTick((n) => n + 1)}
              className="btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectedEventTitle = events.find((e) => e._id === eventId)?.title || '';
  const participant = refResult?.participant;
  const isReceived =
    participant?.refreshmentStatus === 'RECEIVED' || refResult?.statusCode === 'ALREADY_RECEIVED';

  return (
    <div className="min-h-screen bg-[#11151D] text-white font-sans">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#171C26]/95 backdrop-blur border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#A855F7]/15 border border-[#A855F7]/40 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-[#A855F7]" />
            </div>
            <div>
              <h1 className="font-display text-base sm:text-lg font-bold leading-tight text-white">
                AWS SBG Scan Desk
              </h1>
              <p className="text-[11px] text-text-secondary">
                Signed in as <span className="text-white font-medium">{deskUser?.name}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={eventId}
              onChange={(e) => handleEventChange(e.target.value)}
              className="bg-[#1B2230] border border-white/15 text-white text-xs sm:text-sm px-3 py-2 max-w-[240px] focus:outline-none focus:border-[#A855F7]"
            >
              <option value="">Select event...</option>
              {events.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  {ev.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!eventId}
              onClick={() =>
                mode === 'attendance' ? loadAttendance(eventId) : loadRefreshment(eventId)
              }
              className="btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync</span>
            </button>

            <Link
              to="/"
              title="Back to main website"
              aria-label="Back to main website"
              className="btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#A855F7]" />
              <span>Website</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 border-red-500/30 text-red-300 hover:border-red-400 disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Mode Switcher */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
          <button
            type="button"
            onClick={() => {
              setScannerOpen(false);
              setMode('attendance');
            }}
            className={`px-4 py-2 text-sm font-semibold inline-flex items-center gap-2 border transition-colors ${
              mode === 'attendance'
                ? 'bg-[#A855F7] border-[#A855F7] text-white'
                : 'bg-[#1B2230] border-white/15 text-text-secondary hover:text-white'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Attendance Desk</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('refreshment');
            }}
            className={`px-4 py-2 text-sm font-semibold inline-flex items-center gap-2 border transition-colors ${
              mode === 'refreshment'
                ? 'bg-[#A855F7] border-[#A855F7] text-white'
                : 'bg-[#1B2230] border-white/15 text-text-secondary hover:text-white'
            }`}
          >
            <Coffee className="w-4 h-4" />
            <span>Refreshment Desk</span>
          </button>
        </div>

        {/* ATTENDANCE MODE */}
        {mode === 'attendance' ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#1B2230] border border-white/15 p-4">
                <p className="text-xs text-text-muted flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>Confirmed</span>
                </p>
                <p className="text-2xl font-bold text-white mt-1">{attStats.totalRegistered}</p>
              </div>
              <div className="bg-[#1B2230] border border-white/15 p-4">
                <p className="text-xs text-text-muted flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Checked In</span>
                </p>
                <p className="text-2xl font-bold text-emerald-400 mt-1">{attStats.totalAttended}</p>
              </div>
              <div className="bg-[#1B2230] border border-white/15 p-4">
                <p className="text-xs text-text-muted flex items-center gap-1.5">
                  <UserX className="w-3.5 h-3.5" />
                  <span>Pending</span>
                </p>
                <p className="text-2xl font-bold text-amber-400 mt-1">{attStats.totalAbsent}</p>
              </div>
              <div className="bg-[#1B2230] border border-white/15 p-4">
                <p className="text-xs text-text-muted">Turnout</p>
                <p className="text-2xl font-bold text-[#C084FC] mt-1">
                  {attStats.attendancePercentage}%
                </p>
              </div>
            </div>

            <DeskQrScanner
              eventId={eventId}
              eventTitle={selectedEventTitle}
              regionId="aws-sbg-desk-attendance-qr"
              onScanSuccess={() => {
                backoffUntilRef.current = 0;
                loadAttendance(eventId, { silent: true });
              }}
            />

            {attError && (
              <div className="p-3.5 bg-rose-500/15 border border-rose-500/40 text-rose-200 text-sm flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{attError}</span>
              </div>
            )}

            {/* Attendance Filters */}
            <div className="bg-[#1B2230] border border-white/15 p-4 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={attSearch}
                  onChange={(e) => {
                    setAttSearch(e.target.value);
                    setAttPage(1);
                  }}
                  placeholder="Search by participant name..."
                  className="w-full bg-[#11151D] border border-white/15 text-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <select
                value={attStatus}
                onChange={(e) => {
                  setAttStatus(e.target.value);
                  setAttPage(1);
                }}
                className="bg-[#11151D] border border-white/15 text-white px-3 py-2 text-sm focus:outline-none focus:border-[#A855F7]"
              >
                <option value="ALL">All statuses</option>
                <option value="PRESENT">Present only</option>
                <option value="ABSENT">Pending / Absent</option>
              </select>
            </div>

            {/* PII-Free Attendance Table */}
            <div className="bg-[#1B2230] border border-white/15 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-xs text-text-muted">
                  <tr>
                    <th className="p-3">Participant Name</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Method</th>
                    <th className="p-3">Checked In At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {attRecords.map((row) => (
                    <tr key={row._id}>
                      <td className="p-3 text-white font-medium">{row.participantName}</td>
                      <td className="p-3 text-xs text-text-secondary">
                        {row.registrationStatus === 'WALK_IN' ? 'Walk-in' : 'Confirmed'}
                      </td>
                      <td className="p-3">
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 ${
                            row.attendanceStatus === 'PRESENT'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {row.attendanceStatus}
                        </span>
                      </td>
                      <td className="p-3 text-xs text-text-secondary">{row.verifiedVia || '-'}</td>
                      <td className="p-3 text-xs text-text-secondary">
                        {row.attendedAt ? new Date(row.attendedAt).toLocaleString() : '-'}
                      </td>
                    </tr>
                  ))}
                  {attRecords.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-text-muted">
                        {eventId
                          ? 'No matching participant records.'
                          : 'Select an event to scan passes and view live check-ins.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {attPagination.pages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-white/10 text-xs text-text-secondary">
                  <span>
                    Page {attPagination.page} of {attPagination.pages} ({attPagination.total} total)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={attPage <= 1}
                      onClick={() => setAttPage((p) => Math.max(1, p - 1))}
                      className="btn-secondary px-2.5 py-1 text-xs disabled:opacity-40"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={attPage >= attPagination.pages}
                      onClick={() => setAttPage((p) => Math.min(attPagination.pages, p + 1))}
                      className="btn-secondary px-2.5 py-1 text-xs disabled:opacity-40"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* REFRESHMENT MODE */
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#1B2230] border border-white/15 p-4">
                <p className="text-xs text-text-muted">Eligible Students</p>
                <p className="text-2xl font-bold text-white mt-1">{refSummary.eligibleCount}</p>
              </div>
              <div className="bg-[#1B2230] border border-white/15 p-4">
                <p className="text-xs text-text-muted">Distributed</p>
                <p className="text-2xl font-bold text-emerald-400 mt-1">
                  {refSummary.distributedCount}
                </p>
              </div>
              <div className="bg-[#1B2230] border border-white/15 p-4">
                <p className="text-xs text-text-muted">Pending</p>
                <p className="text-2xl font-bold text-amber-400 mt-1">{refSummary.pendingCount}</p>
              </div>
              <div className="bg-[#1B2230] border border-white/15 p-4">
                <p className="text-xs text-text-muted">Duplicate Attempts</p>
                <p className="text-2xl font-bold text-rose-400 mt-1">
                  {refSummary.duplicateAttempts}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleRefreshmentVerifySubmit}
              className="bg-[#1B2230] border border-white/15 p-5 flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="Scan or paste existing registration QR token / verification URL..."
                className="flex-1 bg-[#11151D] border border-white/15 text-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#A855F7]"
              />
              <button
                type="button"
                onClick={() => setScannerOpen((prev) => !prev)}
                className="btn-secondary px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2"
              >
                {scannerOpen ? <X className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                <span>{scannerOpen ? 'Close QR' : 'Scan QR'}</span>
              </button>
              <button
                type="submit"
                disabled={refLoading}
                className="btn-primary px-5 py-2.5 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Search className="w-4 h-4" />
                <span>{refLoading ? 'Verifying...' : 'Verify QR'}</span>
              </button>
            </form>

            {scannerOpen && (
              <DeskQrScanner
                eventId={eventId || undefined}
                eventTitle={selectedEventTitle}
                regionId="aws-sbg-desk-refreshment-qr"
                onScanError={(msg) => setRefError(msg)}
                onTokenDecoded={async (rawToken) => {
                  await verifyQrToken(rawToken);
                  setScannerOpen(false);
                }}
              />
            )}

            {refError && (
              <div className="p-3.5 bg-rose-500/15 border border-rose-500/40 text-rose-200 text-sm flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{refError}</span>
              </div>
            )}

            {refResult && (
              <div className="bg-[#1B2230] border border-white/15 p-5 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    {refResult.eligible ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-400" />
                    )}
                    <span>{refResult.message}</span>
                  </div>
                  <span className="text-xs px-2.5 py-1 bg-white/10 text-white font-mono">
                    {refResult.statusCode}
                  </span>
                </div>

                {participant && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm border-t border-white/10 pt-4">
                    <div>
                      <span className="text-text-muted">Student Name:</span>{' '}
                      <span className="text-white font-medium">{participant.participantName}</span>
                    </div>
                    {participant.eventTitle && (
                      <div>
                        <span className="text-text-muted">Event:</span>{' '}
                        <span className="text-white">{participant.eventTitle}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-text-muted">Approval:</span>{' '}
                      <span className="text-white">{participant.approvalStatus}</span>
                    </div>
                    <div>
                      <span className="text-text-muted">Attendance:</span>{' '}
                      <span className="text-white">{participant.attendanceStatus}</span>
                    </div>
                    <div>
                      <span className="text-text-muted">Refreshment:</span>{' '}
                      <span className="text-white">{participant.refreshmentStatus}</span>
                    </div>
                  </div>
                )}

                {refResult.eligible && !isReceived && (
                  <button
                    type="button"
                    disabled={confirming}
                    onClick={handleConfirmRefreshment}
                    className="btn-primary px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
                  >
                    {confirming ? 'Confirming...' : 'CONFIRM REFRESHMENT ISSUED'}
                  </button>
                )}
              </div>
            )}

            <div className="bg-[#1B2230] border border-white/15 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-xs text-text-muted">
                  <tr>
                    <th className="p-3">Student Name</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Distributed At</th>
                    <th className="p-3">Verified By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {refHistory.map((row) => (
                    <tr key={row.id}>
                      <td className="p-3 text-white">{row.participantName}</td>
                      <td className="p-3 text-emerald-400">{row.status}</td>
                      <td className="p-3 text-text-secondary">
                        {row.receivedAt ? new Date(row.receivedAt).toLocaleString() : '-'}
                      </td>
                      <td className="p-3 text-text-secondary">{row.verifiedBy || '-'}</td>
                    </tr>
                  ))}
                  {refHistory.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-text-muted">
                        {eventId
                          ? 'No refreshments issued yet.'
                          : 'Select an event to view refreshment metrics and history.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default DeskPortal;