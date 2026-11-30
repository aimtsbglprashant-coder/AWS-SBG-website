import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Lock, Mail, ShieldCheck, ArrowRight, AlertCircle, ArrowLeft, Terminal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/admin';

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate('/admin', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please provide both administrator email/username and master password.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      await login(email.trim(), password);
      const target = (from && from !== '/admin/login' && from !== '/admin/dashboard' && from.startsWith('/admin')) ? from : '/admin';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFillCredentials = () => {
    setEmail('admin@awssbg-aimt.org');
    setPassword('AwsSbg@Aimt2026!');
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#171C26] bg-grid-pattern flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="max-w-md w-full space-y-6">
        
        {/* Header Branding */}
        <div className="text-center space-y-2 font-mono">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#A855F7]/10 border border-[#A855F7]/30 text-[#C084FC] text-[10px] uppercase font-bold tracking-widest">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Restricted Access Control</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight uppercase">
            AWS SBG <span className="text-[#A855F7]">Organizer CMS</span>
          </h1>
          <p className="text-xs text-text-secondary">
            Ambalika Institute of Management & Technology Chapter
          </p>
        </div>

        {/* Login Box */}
        <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 space-y-6 shadow-card-dark relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#A855F7]" />

          <div className="pb-4 border-b border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 bg-[#11151D] border border-white/15 flex items-center justify-center text-[#A855F7] font-mono">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-mono font-bold text-white text-sm uppercase">JWT Session Handshake</h3>
              <p className="font-mono text-[10px] text-text-muted">Role-Based Admin Authentication</p>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-300 font-mono text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs">
            <div>
              <label className="block uppercase text-text-secondary mb-1">
                Admin Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@awssbg-aimt.org"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>
            </div>

            <div>
              <label className="block uppercase text-text-secondary mb-1">
                Master Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full btn-primary justify-center py-2.5 text-xs font-bold"
            >
              <span>{submitting ? 'Authenticating...' : 'Sign In to Console'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Auto-Fill Helper for Testing/Dev */}
          <div className="pt-4 border-t border-white/10 text-center font-mono">
            <button
              type="button"
              onClick={handleFillCredentials}
              className="text-[11px] text-[#A855F7] hover:underline cursor-pointer"
            >
              🔑 Auto-Fill Admin Credentials
            </button>
          </div>
        </div>

        <div className="text-center">
          <Link
            to="/"
            className="font-mono text-xs text-text-secondary hover:text-white inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Public Portal</span>
          </Link>
        </div>

      </div>
    </div>
  );
};

export default AdminLogin;
