import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Lock,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getOrCreateDeviceId } from '../utils/deviceId';

const LOCK_STORAGE_PREFIX = 'aws_sbg_admin_lock_v1';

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

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [sessionCapNotice, setSessionCapNotice] = useState('');
  const [lockUntilMs, setLockUntilMs] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);

  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/admin';
  const target =
    from && from !== '/admin/login' && from !== '/admin/dashboard' && from.startsWith('/admin')
      ? from
      : '/admin';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, navigate, target]);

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

  // Live countdown ticker only while locked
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

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setError('Please enter both your administrator email ID and master password.');
      return;
    }

    const currentLock = readStoredLockUntil();
    if (currentLock > Date.now()) {
      setLockUntilMs(currentLock);
      setNowMs(Date.now());
      return;
    }

    try {
      setSubmitting(true);
      await login(normalizedEmail, password);

      writeStoredLockUntil(0);
      setLockUntilMs(0);
      navigate(target, { replace: true });
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data || {};

      // Concurrent session cap: show slot-full notice with NO timer/lock
      if (status === 409 || data.code === 'MAX_SESSIONS_REACHED') {
        setError('');
        writeStoredLockUntil(0);
        setLockUntilMs(0);
        setSessionCapNotice(
          data.message || 'Portal capacity is currently full. Try again after an active session ends.'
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
          data.message || 'This device is temporarily locked due to multiple failed attempts.'
        );
        return;
      }

      if (status === 429) {
        setError(
          data.message ||
            'Too many failed login attempts detected from this network. Please wait before trying again.'
        );
        return;
      }

      setError(
        data.message || err.message || 'Authentication failed. Please verify credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#171C26] bg-grid-pattern flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="max-w-md w-full space-y-6">
        {/* Header Branding */}
        <div className="text-center space-y-2 font-sans">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#A855F7]/10 border border-[#A855F7]/30 text-[#C084FC] text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Restricted access control</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            AWS SBG <span className="text-[#A855F7]">Organizer CMS</span>
          </h1>
          <p className="text-xs text-text-secondary">
            Ambalika Institute of Management &amp; Technology Chapter
          </p>
        </div>

        {/* Login Box */}
        <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 space-y-6 shadow-card-dark relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#A855F7]" />

          <div className="pb-4 border-b border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 bg-[#11151D] border border-white/15 flex items-center justify-center text-[#A855F7] font-sans">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-white text-sm">Verified admin session</h3>
              <p className="font-sans text-xs text-text-muted">
                Protected by session versioning &amp; brute-force lockout
              </p>
            </div>
          </div>

          {sessionCapNotice && (
            <div className="p-3 bg-amber-950/40 border border-amber-500/30 text-amber-200 font-sans text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{sessionCapNotice}</span>
            </div>
          )}

          {isLocked && (
            <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-300 font-sans text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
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
            <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-300 font-sans text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4 font-sans text-xs">
            <div>
              <label htmlFor="admin-login-id" className="block text-text-secondary font-medium mb-1">
                Administrator email ID
              </label>
              <input
                id="admin-login-id"
                name="sbg_admin_identifier"
                type="email"
                required
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter administrator email ID"
                className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white text-sm focus:outline-none focus:border-[#A855F7]"
              />
            </div>

            <div>
              <label htmlFor="admin-login-password" className="block text-text-secondary font-medium mb-1">
                Master password
              </label>
              <div className="relative">
                <input
                  id="admin-login-password"
                  name="sbg_admin_secret"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter strong master password"
                  className="w-full pl-3 pr-10 py-2 bg-[#11151D] border border-white/15 text-white text-sm focus:outline-none focus:border-[#A855F7]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-white p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || isLocked}
              className="w-full btn-primary justify-center py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              <span>
                {isLocked
                  ? `Locked (${formatRemainingTime(remainingLockMs)})`
                  : submitting
                    ? 'Authenticating...'
                    : 'Sign in to console'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="pt-3 border-t border-white/10 text-xs text-text-muted text-center font-sans">
            Sessions expire automatically when closed or after 8 hours. Up to 4 active admins; 5 failed attempts trigger a 25-minute device lockout.
          </p>
        </div>

        <div className="text-center">
          <Link
            to="/"
            className="font-sans text-xs text-text-secondary hover:text-white inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to public portal</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;