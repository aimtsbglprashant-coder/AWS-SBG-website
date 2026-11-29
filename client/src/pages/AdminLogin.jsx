import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Lock, Mail, ShieldCheck, ArrowRight, AlertCircle, ArrowLeft } from 'lucide-react';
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
    <div className="min-h-screen bg-[#FFFEFA] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="max-w-md w-full">
        
        {/* Header Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-[#B7FF26] text-[#17131F] border-2 border-[#17131F] px-4 py-1.5 rounded-full font-black text-xs uppercase tracking-wider shadow-[3px_3px_0px_0px_#17131F] mb-4">
            <ShieldCheck className="w-4 h-4 text-[#17131F]" />
            <span>Restricted Access</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-black text-[#17131F] tracking-tight uppercase">
            AWS SBG <span className="text-[#6325E8]">Admin CMS</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 font-semibold mt-1">
            Ambalika Institute of Management & Technology Chapter
          </p>
        </div>

        {/* Login Box */}
        <div className="bg-white border-[3px] border-[#17131F] rounded-3xl p-6 sm:p-8 shadow-[8px_8px_0px_0px_#17131F] relative">
          
          <div className="pb-5 mb-6 border-b-2 border-[#17131F]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#6325E8] text-white border-2 border-[#17131F] flex items-center justify-center shadow-[3px_3px_0px_0px_#17131F] shrink-0">
                <Lock className="w-5 h-5 text-[#B7FF26]" />
              </div>
              <div>
                <h3 className="font-display font-black text-[#17131F] text-base uppercase">Secure Authentication</h3>
                <p className="text-[11px] font-bold text-gray-500">JWT Protected Session</p>
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-6 bg-red-50 border-2 border-[#17131F] p-3.5 rounded-xl flex items-start gap-2.5 shadow-[2px_2px_0px_0px_#17131F]">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="text-xs font-bold text-red-700">
                {error}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase text-[#17131F] mb-1.5 tracking-wider">
                Admin Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500">
                  <Mail className="w-4 h-4 text-[#17131F]" />
                </div>
                <input
                  type="text"
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@awssbg-aimt.org"
                  className="w-full pl-10 pr-4 py-3 bg-[#FFFEFA] border-2 border-[#17131F] rounded-xl font-bold text-[#17131F] text-sm focus:outline-none focus:border-[#6325E8] shadow-[2px_2px_0px_0px_#17131F]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-black uppercase text-[#17131F] mb-1.5 tracking-wider">
                Master Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500">
                  <Lock className="w-4 h-4 text-[#17131F]" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter master password"
                  className="w-full pl-10 pr-4 py-3 bg-[#FFFEFA] border-2 border-[#17131F] rounded-xl font-bold text-[#17131F] text-sm focus:outline-none focus:border-[#6325E8] shadow-[2px_2px_0px_0px_#17131F]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#6325E8] hover:bg-[#4F18C4] text-white font-black uppercase text-sm tracking-wider py-4 rounded-xl border-[3px] border-[#17131F] shadow-[4px_4px_0px_0px_#17131F] hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-5"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight className="w-4 h-4 text-[#B7FF26]" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleFillCredentials}
              className="w-full bg-[#FFD329] hover:bg-[#E6BA15] text-[#17131F] font-black uppercase text-xs tracking-wider py-3 rounded-xl border-2 border-[#17131F] shadow-[3px_3px_0px_0px_#17131F] hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-2"
            >
              <span>🔑 Auto-Fill Admin Credentials</span>
            </button>
          </form>

          {/* Return link */}
          <div className="mt-6 pt-5 border-t border-gray-200 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#17131F] hover:text-[#6325E8] transition-colors uppercase tracking-wider"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Public Website</span>
            </Link>
          </div>

        </div>

      </div>
    </div>
  );
};

export default AdminLogin;
