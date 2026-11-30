import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  Users,
  CheckSquare,
  Award,
  UserCheck,
  Image,
  Mail,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  ShieldCheck,
  Terminal,
  Trophy
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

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
        <div className="bg-[#1B2230] border border-red-500/30 p-6 space-y-3 font-mono">
          <h3 className="text-white text-base uppercase font-bold">Module Encountered an Error</h3>
          <p className="text-xs text-red-400">{this.state.error?.message || 'Unexpected error'}</p>
          <button
            onClick={() => { this.setState({ hasError: false }); window.location.reload(); }}
            className="btn-primary py-1.5 px-3 text-xs"
          >
            Reload Module
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export const AdminLayout = () => {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const navItems = [
    { name: 'Overview', path: '/admin', icon: LayoutDashboard, end: true },
    { name: 'Events', path: '/admin/events', icon: Calendar },
    { name: 'Registrations', path: '/admin/registrations', icon: Users },
    { name: 'Attendance', path: '/admin/attendance', icon: CheckSquare },
    { name: 'Certifications', path: '/admin/certifications', icon: Award, badge: 'CertifyHub' },
    { name: 'Team Roster', path: '/admin/team', icon: UserCheck },
    { name: 'Achievements', path: '/admin/achievements', icon: Trophy },
    { name: 'Gallery', path: '/admin/gallery', icon: Image },
    { name: 'Messages', path: '/admin/messages', icon: Mail },
    { name: 'Site Settings', path: '/admin/settings', icon: Settings }
  ];

  return (
    <div className="min-h-screen bg-[#171C26] flex flex-col md:flex-row font-sans text-white">
      
      {/* Mobile Top Header */}
      <div className="md:hidden bg-[#11151D] text-white p-4 border-b border-white/10 flex items-center justify-between z-30 font-mono">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-sm overflow-hidden bg-white/5 border border-white/20 flex items-center justify-center p-0.5 shrink-0">
            <img src="/aws-builder-group-logo.png" alt="AWS SBG AIMT" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="text-xs font-bold text-white uppercase">AWS SBG AIMT</div>
            <div className="text-[10px] text-text-secondary">Admin Console</div>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 border border-white/20 bg-[#1B2230] text-white"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#11151D] border-r border-white/10 flex flex-col transition-transform duration-200 md:static md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-6 border-b border-white/10">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-sm overflow-hidden bg-white/5 border border-white/20 flex items-center justify-center p-0.5 shrink-0">
              <img src="/aws-builder-group-logo.png" alt="AWS SBG AIMT" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="font-mono font-bold text-sm text-white uppercase tracking-tight group-hover:text-[#A855F7] transition-colors">
                SBG Console
              </div>
              <div className="font-mono text-[10px] text-[#A855F7] uppercase tracking-wider">
                AIMT Chapter CMS
              </div>
            </div>
          </Link>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 font-mono text-xs uppercase tracking-wider transition-all ${
                    isActive
                      ? 'bg-[#1B2230] text-white font-bold border-l-2 border-[#A855F7]'
                      : 'text-text-secondary hover:text-white hover:bg-white/[0.02] border-l-2 border-transparent'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <span className="text-[8px] bg-[#A855F7] text-white px-1.5 py-0.5 font-mono">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Bottom User & Sign Out */}
        <div className="p-4 border-t border-white/10 space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-white font-bold text-xs truncate">
                {admin?.email || 'Administrator'}
              </div>
              <div className="text-[10px] text-text-muted uppercase">Super Admin</div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 text-text-muted hover:text-red-400 transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <div className="pt-2 border-t border-white/5">
            <Link
              to="/"
              className="text-[11px] text-text-secondary hover:text-white flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3 h-3 text-[#A855F7]" />
              <span>View Public Portal</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 bg-[#171C26] bg-grid-subtle flex flex-col">
        {/* Top bar on desktop */}
        <header className="hidden md:flex items-center justify-between px-8 py-4 border-b border-white/10 bg-[#11151D]/60 backdrop-blur-sm">
          <div className="font-mono text-xs text-text-secondary flex items-center gap-2">
            <Terminal className="w-3.5 h-3.5 text-[#A855F7]" />
            <span>AWS Student Builder Group Management Console</span>
          </div>

          <div className="flex items-center gap-4 font-mono text-xs">
            <span className="text-text-muted">Node: AIMT-LKO-AZ1</span>
            <div className="w-2 h-2 rounded-full bg-green-400 animate-ping" />
          </div>
        </header>

        {/* Routed Admin Sub-Page */}
        <div className="flex-1 p-6 sm:p-8 lg:p-10 max-w-7xl w-full mx-auto">
          <AdminErrorBoundary>
            <Outlet />
          </AdminErrorBoundary>
        </div>
      </main>

    </div>
  );
};

export default AdminLayout;
