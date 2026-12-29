import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  Users,
  CheckSquare,
  Coffee,
  Award,
  UserCheck,
  Image,
  Mail,
  LogOut,
  ExternalLink,
  Menu,
  X,
  ShieldCheck,
  Terminal,
  Trophy,
  HelpCircle,
  KeyRound,
  FileText
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Set to true whenever you want to show the CertifyHub tab in the admin sidebar again
const SHOW_CERTIFYHUB_TAB = false;

class AdminErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('[Admin CMS ErrorBoundary caught]:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-[#1B2230] border border-red-500/30 p-6 space-y-3 font-sans">
          <h3 className="font-display text-white text-base font-bold">Module encountered an error</h3>
          <p className="text-xs text-red-400">{this.state.error?.message || 'Unexpected error'}</p>
          <button
            onClick={() => { this.setState({ hasError: false }); window.location.reload(); }}
            className="btn-primary py-1.5 px-3 text-xs"
          >
            Reload module
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export const AdminLayout = () => {
  const { admin, logout, changePassword } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Password rotation modal state
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);

  const handlePasswordRotate = async (e) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');
    if (newPassword !== confirmNewPassword) {
      setPwdError('New passwords do not match.');
      return;
    }
    try {
      setPwdSaving(true);
      await changePassword(currentPassword, newPassword);
      setPwdSuccess('Master password updated and older sessions revoked.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      setPwdError(err.response?.data?.message || err.message || 'Failed to update password.');
    } finally {
      setPwdSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const navItems = [
    { name: 'Overview', path: '/admin', icon: LayoutDashboard, end: true },
    { name: 'Events', path: '/admin/events', icon: Calendar },
    { name: 'Event Reports', path: '/admin/reports', icon: FileText },
    { name: 'Registrations', path: '/admin/registrations', icon: Users },
    { name: 'Attendance', path: '/admin/attendance', icon: CheckSquare },
    { name: 'Refreshment', path: '/admin/refreshment', icon: Coffee },
    ...(SHOW_CERTIFYHUB_TAB
      ? [{ name: 'Certifications', path: '/admin/certifications', icon: Award, badge: 'CertifyHub' }]
      : []),
    { name: 'Quiz Challenges', path: '/admin/quizzes', icon: HelpCircle, badge: 'Weekly' },
    { name: 'Team Roster', path: '/admin/team', icon: UserCheck },
    { name: 'Achievements', path: '/admin/achievements', icon: Trophy },
    { name: 'Gallery', path: '/admin/gallery', icon: Image },
    { name: 'Messages', path: '/admin/messages', icon: Mail }
  ];

  return (
    <div className="min-h-screen bg-[#171C26] flex flex-col md:flex-row font-sans text-white">
      
      {/* Mobile Top Header */}
      <div className="md:hidden bg-[#11151D] text-white p-4 border-b border-white/10 flex items-center justify-between z-30 font-sans print:hidden">
        <div className="flex items-center gap-2.5">
          <img src="/aws-builder-group-logo.png" alt="AWS SBG AIMT" className="w-8 h-8 object-contain shrink-0" />
          <div>
            <div className="font-display text-sm font-bold text-white">AWS SBG</div>
            <div className="text-xs text-text-secondary">Admin console</div>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 border border-white/20 bg-[#1B2230] text-white"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Navigation (Fixed on all viewports, slide-over on mobile) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#11151D] border-r border-white/10 flex flex-col transition-transform duration-200 md:translate-x-0 print:hidden ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-white/10 shrink-0">
          <Link to="/" className="flex items-center gap-3 group">
            <img src="/aws-builder-group-logo.png" alt="AWS SBG AIMT" className="w-10 h-10 object-contain shrink-0 group-hover:scale-105 transition-transform" />
            <div>
              <div className="font-display font-bold text-sm text-white tracking-tight group-hover:text-[#A855F7] transition-colors">
                SBG Console
              </div>
              <div className="font-sans text-xs text-[#A855F7] font-medium">
                AIMT Chapter CMS
              </div>
            </div>
          </Link>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 font-sans text-xs transition-all ${
                    isActive
                      ? 'bg-[#1B2230] text-white font-semibold border-l-2 border-[#A855F7]'
                      : 'text-text-secondary hover:text-white hover:bg-white/[0.02] border-l-2 border-transparent font-medium'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <span className="text-xs bg-[#A855F7] text-white px-1.5 py-0.5 font-sans font-medium">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Bottom User & Sign Out */}
        <div className="p-4 border-t border-white/10 space-y-3 font-sans text-xs">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-white font-semibold text-xs truncate">
                {admin?.email || 'Administrator'}
              </div>
              <div className="text-xs text-text-muted">Super admin</div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setPwdError('');
                  setPwdSuccess('');
                  setShowPwdModal(true);
                }}
                className="p-1.5 text-text-muted hover:text-[#A855F7] transition-colors"
                title="Change master password"
                aria-label="Change master password"
              >
                <KeyRound className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="p-1.5 text-text-muted hover:text-red-400 transition-colors"
                title="Logout"
                aria-label="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-white/5">
            <Link
              to="/"
              className="text-xs text-text-secondary hover:text-white flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#A855F7]" />
              <span>View public portal</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 md:pl-64 print:pl-0 bg-[#171C26] print:bg-white bg-grid-subtle flex flex-col">
        {/* Top bar on desktop */}
        <header className="hidden md:flex print:hidden items-center justify-between px-8 py-4 border-b border-white/10 bg-[#11151D]/60 backdrop-blur-sm">
          <div className="font-sans text-xs text-text-secondary flex items-center gap-2 font-medium">
            <Terminal className="w-3.5 h-3.5 text-[#A855F7]" />
            <span>AWS Student Builder Group Management Console</span>
          </div>

          <div className="flex items-center gap-4 font-sans text-xs">
            <span className="text-text-muted">Node: AIMT-LKO-AZ1</span>
            <div className="w-2 h-2 rounded-full bg-green-400 animate-ping" />
          </div>
        </header>

        {/* Routed Admin Sub-Page */}
        <div className="flex-1 p-6 sm:p-8 lg:p-10 print:p-0 max-w-7xl print:max-w-none w-full mx-auto">
          <AdminErrorBoundary>
            <Outlet />
          </AdminErrorBoundary>
        </div>
      </main>

      {/* Change Password Modal */}
      {showPwdModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2230] border border-white/20 p-6 max-w-md w-full space-y-4 font-sans text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-display font-bold text-base text-white">Rotate master password</h2>
              <button
                type="button"
                onClick={() => setShowPwdModal(false)}
                aria-label="Close password modal"
              >
                <X className="w-4 h-4 text-text-muted" />
              </button>
            </div>

            {pwdError && (
              <div className="p-2.5 bg-red-950/40 border border-red-500/30 text-red-300">
                {pwdError}
              </div>
            )}
            {pwdSuccess && (
              <div className="p-2.5 bg-emerald-950/30 border border-emerald-500/30 text-emerald-300">
                {pwdSuccess}
              </div>
            )}

            <form onSubmit={handlePasswordRotate} autoComplete="off" className="space-y-3">
              <div>
                <label className="block font-medium text-text-secondary mb-1">Current password *</label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>
              <div>
                <label className="block font-medium text-text-secondary mb-1">
                  New strong password * (12+ chars, upper, lower, digit, symbol)
                </label>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>
              <div>
                <label className="block font-medium text-text-secondary mb-1">Confirm new password *</label>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-[#11151D] border border-white/15 text-white focus:outline-none focus:border-[#A855F7]"
                />
              </div>

              <div className="pt-2 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPwdModal(false)}
                  className="btn-secondary py-2 px-4 text-xs"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={pwdSaving}
                  className="btn-primary py-2 px-4 text-xs disabled:opacity-50"
                >
                  {pwdSaving ? 'Updating...' : 'Update password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminLayout;