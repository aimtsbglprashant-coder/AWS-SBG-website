import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Coffee,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Search,
  RefreshCw,
  Camera,
  X
} from 'lucide-react';
import api from '../../api/axios';
import { AdminQrScanner } from '../../components/admin/AdminQrScanner';

const EMPTY_SUMMARY = {
  eligibleCount: 0,
  distributedCount: 0,
  pendingCount: 0,
  duplicateAttempts: 0
};

const AUTO_SYNC_INTERVAL_MS = 12000;
const ERROR_BACKOFF_MS = 25000;

export const AdminRefreshment = () => {
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState('');
  const [qrInput, setQrInput] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [history, setHistory] = useState([]);
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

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

  const loadDashboard = useCallback(
    async (targetEventId = eventId, { silent = false, fromAutoSync = false } = {}) => {
      if (!targetEventId) {
        if (mountedRef.current) {
          if (!fromAutoSync) setError('');
          setSummary(EMPTY_SUMMARY);
          setHistory([]);
        }
        return;
      }

      if (loadInFlightRef.current) return;
      if (fromAutoSync && (mutationInFlightRef.current || document.visibilityState === 'hidden')) {
        return;
      }

      loadInFlightRef.current = true;
      try {
        if (!silent && mountedRef.current) {
          setError('');
        }
        const params = { eventId: targetEventId };
        const [sumRes, histRes] = await Promise.all([
          api.get('/api/refreshment/summary', { params }),
          api.get('/api/refreshment/history', { params })
        ]);
        if (!mountedRef.current) return;
        setSummary(sumRes.data?.data || EMPTY_SUMMARY);
        setHistory(Array.isArray(histRes.data?.data) ? histRes.data.data : []);
        backoffUntilRef.current = 0;
      } catch (err) {
        if (!mountedRef.current) return;
        if (fromAutoSync) {
          backoffUntilRef.current = Date.now() + ERROR_BACKOFF_MS;
        } else {
          setSummary(EMPTY_SUMMARY);
          setHistory([]);
          setError(err.response?.data?.message || 'Failed to load refreshment dashboard.');
        }
      } finally {
        loadInFlightRef.current = false;
      }
    },
    [eventId]
  );

  useEffect(() => {
    api.get('/api/events/admin/all')
      .then((res) => {
        if (!mountedRef.current) return;
        const list = res.data?.events || res.data?.data || [];
        setEvents(list);
      })
      .catch(() => {});
  }, []);

  // Silent live sync for refreshment desk (skips while scanning, typing, confirming, or hidden)
  useEffect(() => {
    if (!eventId) return;

    const runAutoSync = () => {
      if (document.visibilityState === 'hidden') return;
      if (
        scannerOpen ||
        loading ||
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

      loadDashboard(eventId, { silent: true, fromAutoSync: true });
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
  }, [eventId, scannerOpen, loading, confirming, loadDashboard]);

  const verifyQrToken = async (rawToken) => {
    const token = String(rawToken || '').trim();
    if (!token) return;
    mutationInFlightRef.current = true;
    setQrInput(token);
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/refreshment/verify', {
        qrToken: token,
        eventId: eventId || undefined
      });
      if (mountedRef.current) {
        setScanResult(res.data);
      }
    } catch (err) {
      const payload = err.response?.data;
      if (mountedRef.current) {
        setScanResult(payload || null);
        setError(payload?.message || 'VERIFICATION FAILED – RETRY');
      }
    } finally {
      mutationInFlightRef.current = false;
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  const handleVerify = async (e) => {
    e?.preventDefault?.();
    await verifyQrToken(qrInput);
  };

  const handleConfirm = async () => {
    if (!scanResult?.participant?.registrationId) return;
    mutationInFlightRef.current = true;
    setConfirming(true);
    setError('');
    try {
      const res = await api.post('/api/refreshment/confirm', {
        registrationId: scanResult.participant.registrationId,
        eventId: eventId || undefined
      });
      if (!mountedRef.current) return;
      setScanResult((prev) => ({
        ...prev,
        eligible: false,
        statusCode: 'RECEIVED',
        message: res.data?.message || 'REFRESHMENT SUCCESSFULLY ISSUED',
        participant: {
          ...prev.participant,
          refreshmentStatus: 'RECEIVED',
          receivedAt: res.data?.participant?.receivedAt || new Date().toISOString()
        }
      }));
      backoffUntilRef.current = 0;
      await loadDashboard(eventId, { silent: true });
    } catch (err) {
      const payload = err.response?.data;
      if (mountedRef.current) {
        setScanResult((prev) => (prev ? { ...prev, eligible: false, ...(payload || {}) } : payload || null));
        setError(payload?.message || 'VERIFICATION FAILED – RETRY');
      }
      await loadDashboard(eventId, { silent: true });
    } finally {
      mutationInFlightRef.current = false;
      if (mountedRef.current) {
        setConfirming(false);
      }
    }
  };

  const participant = scanResult?.participant;
  const isReceived = participant?.refreshmentStatus === 'RECEIVED' || scanResult?.statusCode === 'ALREADY_RECEIVED';
  const selectedEventTitle = events.find((e) => e._id === eventId)?.title || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Coffee className="w-6 h-6 text-[#A855F7]" />
            <span>Refreshment Verification</span>
          </h1>
          <p className="text-sm text-text-secondary">
            Reuses existing registration QR codes with atomic duplicate protection.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={eventId}
            onChange={(e) => {
              const nextId = e.target.value;
              setEventId(nextId);
              setScanResult(null);
              loadDashboard(nextId);
            }}
            className="bg-[#1B2230] border border-white/15 text-white text-sm px-3 py-2"
          >
            <option value="">No event selected</option>
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>{ev.title}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadDashboard(eventId)}
            disabled={!eventId}
            className="btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#1B2230] border border-white/15 p-4">
          <p className="text-xs text-text-muted">Eligible Students</p>
          <p className="text-2xl font-bold text-white mt-1">{summary.eligibleCount}</p>
        </div>
        <div className="bg-[#1B2230] border border-white/15 p-4">
          <p className="text-xs text-text-muted">Distributed</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">{summary.distributedCount}</p>
        </div>
        <div className="bg-[#1B2230] border border-white/15 p-4">
          <p className="text-xs text-text-muted">Pending</p>
          <p className="text-2xl font-bold text-amber-400 mt-1">{summary.pendingCount}</p>
        </div>
        <div className="bg-[#1B2230] border border-white/15 p-4">
          <p className="text-xs text-text-muted">Duplicate Attempts</p>
          <p className="text-2xl font-bold text-rose-400 mt-1">{summary.duplicateAttempts}</p>
        </div>
      </div>

      {/* QR Scan / Token Input */}
      <form onSubmit={handleVerify} className="bg-[#1B2230] border border-white/15 p-5 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={qrInput}
          onChange={(e) => setQrInput(e.target.value)}
          placeholder="Scan or paste existing registration QR token / verification URL..."
          className="flex-1 bg-[#11151D] border border-white/15 text-white px-3.5 py-2.5 text-sm"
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
          disabled={loading}
          className="btn-primary px-5 py-2.5 text-sm inline-flex items-center justify-center gap-2"
        >
          <Search className="w-4 h-4" />
          <span>{loading ? 'Verifying...' : 'Verify QR'}</span>
        </button>
      </form>

      {scannerOpen && (
        <AdminQrScanner
          eventId={eventId || undefined}
          eventTitle={selectedEventTitle}
          regionId="aws-sbg-refreshment-qr-region"
          onTokenDecoded={async (rawToken) => {
            await verifyQrToken(rawToken);
            setScannerOpen(false);
          }}
        />
      )}

      {error && (
        <div className="p-3.5 bg-rose-500/15 border border-rose-500/40 text-rose-200 text-sm flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Verification Result */}
      {scanResult && (
        <div className="bg-[#1B2230] border border-white/15 p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              {scanResult.eligible ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-400" />
              )}
              <span>{scanResult.message}</span>
            </div>
            <span className="text-xs px-2.5 py-1 bg-white/10 text-white font-mono">
              {scanResult.statusCode}
            </span>
          </div>

          {participant && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm border-t border-white/10 pt-4">
              <div><span className="text-text-muted">Student Name:</span> <span className="text-white font-medium">{participant.participantName}</span></div>
              <div><span className="text-text-muted">Registration ID:</span> <span className="text-white font-mono">{participant.registrationId}</span></div>
              <div><span className="text-text-muted">Approval:</span> <span className="text-white">{participant.approvalStatus}</span></div>
              <div><span className="text-text-muted">Attendance:</span> <span className="text-white">{participant.attendanceStatus}</span></div>
              <div><span className="text-text-muted">Refreshment:</span> <span className="text-white">{participant.refreshmentStatus}</span></div>
            </div>
          )}

          {scanResult.eligible && !isReceived && (
            <button
              type="button"
              disabled={confirming}
              onClick={handleConfirm}
              className="btn-primary px-5 py-2.5 text-sm font-semibold"
            >
              {confirming ? 'Confirming...' : 'CONFIRM REFRESHMENT ISSUED'}
            </button>
          )}
        </div>
      )}

      {/* Distribution History */}
      <div className="bg-[#1B2230] border border-white/15 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs text-text-muted">
            <tr>
              <th className="p-3">Student Name</th>
              <th className="p-3">Registration ID</th>
              <th className="p-3">Status</th>
              <th className="p-3">Distributed At</th>
              <th className="p-3">Verified By</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {history.map((row) => (
              <tr key={row.id}>
                <td className="p-3 text-white">{row.participantName}</td>
                <td className="p-3 font-mono text-xs text-text-secondary">{row.registrationId}</td>
                <td className="p-3 text-emerald-400">{row.status}</td>
                <td className="p-3 text-text-secondary">{row.receivedAt ? new Date(row.receivedAt).toLocaleString() : '-'}</td>
                <td className="p-3 text-text-secondary">{row.verifiedBy || '-'}</td>
              </tr>
            ))}
            {history.length === 0 && (
              <tr>
                <td colSpan={5} className="p-4 text-center text-text-muted">
                  {eventId ? 'No refreshments issued yet.' : 'Select an event to view refreshment metrics and history.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminRefreshment;