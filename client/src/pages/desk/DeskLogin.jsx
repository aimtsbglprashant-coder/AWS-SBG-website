import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { QrCode, Lock, Mail, Eye, EyeOff, AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { deskAuthApi, setDeskToken, clearDeskToken, getDeskToken } from '../../api/deskApi';
import { getOrCreateDeviceId } from '../../utils/deviceId';

const LOCK_STORAGE_PREFIX = 'aws_sbg_desk_lock_v1';

const getLockStorageKey = () => {
  let deviceId = 'no-device';
  try {
    deviceId = getOrCreateDeviceId() || 'no-device';
  } catch {
    deviceId = 'no-device';
  }
  return `${LOCK_STORAGE_PREFIX}:${deviceId}`;
};

const readStoredLockUntil = () => {
  try {
    const key = getLockStorageKey();
    const raw = window.localStorage?.getItem(key);
    if (!raw) return 0;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= Date.now()) {
      window.localStorage?.removeItem(key);
      return 0;
    }
    return parsed;
  } catch {
    return 0;
  }
};

const writeStoredLockUntil = (lockUntilMs) => {
  try {
    const key = getLockStorageKey();
    if (!lockUntilMs || lockUntilMs <= Date.now()) {
      window.localStorage?.removeItem(key);
      return;
    }
    window.localStorage?.setItem(key, String(lockUntilMs));
  } catch {
    // Ignore storage errors
  }
};

const formatRemainingTime = (remainingMs) => {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
};

const DeskLogin = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sessionCapNotice, setSessionCapNotice] = useState('');
  const [lockUntilMs, setLockUntilMs] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Validate existing desk session without wiping sessionId on unmount or transient network/5xx errors
  useEffect(() => {
    let active = true;
    const verifyExistingSession = async () => {
      try {
        const token = getDeskToken();
        if (!token) {
          if (active) setCheckingSession(false);
          return;
        }
        const res = await deskAuthApi.me();
        if (!active) return;
        if (res.data?.success) {
          navigate('/desk', { replace: true });
          return;
        }
        clearDeskToken();
      } catch (err) {
        if (!active) return;
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          clearDeskToken();
        } else {
          setError(
            err?.response?.data?.message ||
              'Unable to verify existing session right now. Please try again.'
          );
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    };

    verifyExistingSession();
    return () => {
      active = false;
    };
  }, [navigate]);

  // Restore device-scoped lock deadline and keep it synced across tabs
  useEffect(() => {
    const syncLock = () => {
      setLockUntilMs(readStoredLockUntil());
      setNowMs(Date.now());
    };
    const handleStorage = (e) => {
      if (!e.key || e.key === getLockStorageKey()) {
        syncLock();
      }
    };

    syncLock();
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    if (!lockUntilMs) return undefined;

    const tick = () => {
      const current = Date.now();
      setNowMs(current);
      if (lockUntilMs <= current) {
        writeStoredLockUntil(0);
        setLockUntilMs(0);
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [lockUntilMs]);

  const isLocked = !sessionCapNotice && lockUntilMs > nowMs;
  const remainingLockMs = isLocked ? lockUntilMs - nowMs : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSessionCapNotice('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setError('Please enter both email and password.');
      return;
    }

    const currentLock = readStoredLockUntil();
    if (currentLock > Date.now()) {
      setLockUntilMs(currentLock);
      setNowMs(Date.now());
      return;
    }

    setSubmitting(true);
    try {
      const res = await deskAuthApi.login({
        email: trimmedEmail,
        password
      });

      if (res.data?.success) {
        writeStoredLockUntil(0);
        setLockUntilMs(0);
        if (res.data.token) {
          setDeskToken(res.data.token);
        }
        // sessionId is auto-captured by deskApi.js response interceptor
        navigate('/desk', { replace: true });
      } else {
        setError(res.data?.message || 'Login failed. Please try again.');
      }
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data || {};
      const serverMsg = data.message;

      // Concurrent scan-desk session cap: show slot-full notice with NO timer/lock
      if (status === 409 || data.code === 'MAX_SESSIONS_REACHED') {
        setError('');
        writeStoredLockUntil(0);
        setLockUntilMs(0);
        setSessionCapNotice(
          serverMsg || 'Portal capacity is currently full. Try again after an active session ends.'
        );
        return;
      }

      // Per-device 423 lockout (wrong password only): persist exact backend lockUntil
      if (status === 423) {
        const retryAfterSec = Number(data.retryAfterSeconds);
        const parsedLockUntil = data.lockUntil ? Date.parse(data.lockUntil) : NaN;
        const resolvedLockUntil =
          Number.isFinite(parsedLockUntil) && parsedLockUntil > Date.now()
            ? parsedLockUntil
            : Number.isFinite(retryAfterSec) && retryAfterSec > 0
              ? Date.now() + retryAfterSec * 1000
              : Date.now() + 25 * 60 * 1000;

        writeStoredLockUntil(resolvedLockUntil);
        setLockUntilMs(resolvedLockUntil);
        setNowMs(Date.now());
        setSessionCapNotice('');
        setError(
          serverMsg || 'This device is temporarily locked due to multiple failed attempts.'
        );
        return;
      }

      if (status === 429) {
        setError(
          serverMsg ||
            'Too many failed login attempts detected from this network. Please wait before trying again.'
        );
      } else {
        setError(serverMsg || 'Invalid credentials or server error. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#11151D] flex items-center justify-center p-4">
        <div className="flex items-center gap-2.5 text-sm text-text-secondary font-sans">
          <Loader2 className="w-4 h-4 animate-spin text-[#A855F7]" />
          <span>Checking scan desk session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#11151D] text-white flex flex-col items-center justify-center px-4 py-10 font-sans">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 mx-auto bg-[#A855F7]/15 border border-[#A855F7]/40 flex items-center justify-center">
            <QrCode className="w-6 h-6 text-[#A855F7]" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white">
              AWS SBG Scan Desk
            </h1>
            <p className="text-xs text-text-secondary mt-1">
              Sign in with your desk operator credentials to check in participants
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#1B2230] border border-white/15 p-6 sm:p-7 space-y-5"
        >
          {sessionCapNotice && (
            <div className="p-3 bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{sessionCapNotice}</span>
            </div>
          )}

          {isLocked && (
            <div className="p-3 bg-red-950/40 border border-red-500/40 text-red-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>
                This device is locked. Try again in{' '}
                <strong className="font-semibold text-white">
                  {formatRemainingTime(remainingLockMs)}
                </strong>
                .
              </span>
            </div>
          )}

          {!isLocked && !sessionCapNotice && error && (
            <div className="p-3 bg-red-950/40 border border-red-500/40 text-red-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="desk-email" className="block text-xs font-medium text-text-secondary">
              Operator Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="desk-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="desk@aimt.local"
                disabled={submitting}
                className="w-full bg-[#11151D] border border-white/15 pl-9 pr-3 py-2.5 text-sm text-white placeholder:text-text-muted focus:outline-none focus:border-[#A855F7] disabled:opacity-60"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="desk-password" className="block text-xs font-medium text-text-secondary">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="desk-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                disabled={submitting}
                className="w-full bg-[#11151D] border border-white/15 pl-9 pr-10 py-2.5 text-sm text-white placeholder:text-text-muted focus:outline-none focus:border-[#A855F7] disabled:opacity-60"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-white transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || isLocked}
            className="w-full btn-primary py-2.5 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : isLocked ? (
              <span>Locked ({formatRemainingTime(remainingLockMs)})</span>
            ) : (
              <span>Sign in to Scan Desk</span>
            )}
          </button>
        </form>

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to main website</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default DeskLogin;