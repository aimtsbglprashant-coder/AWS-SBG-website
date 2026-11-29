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
  Cloud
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
        <div className="bg-red-50 border-3 border-dark rounded-2xl p-6 shadow-neo">
          <h3 className="font-black text-dark text-base uppercase mb-2">Module Encountered an Error</h3>
          <p className="text-xs text-red-700 font-bold mb-4">{this.state.error?.message || 'Unexpected error'}</p>
          <button
            onClick={() => { this.setState({ hasError: false }); window.location.reload(); }}
            className="btn-brutal-purple px-4 py-2 rounded-xl text-xs uppercase cursor-pointer"
          >
            Reload Module
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const AdminLayout = () => {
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
    { name: 'Team Leadership', path: '/admin/team', icon: UserCheck },
    { name: 'Gallery', path: '/admin/gallery', icon: Image },
    { name: 'Messages', path: '/admin/messages', icon: Mail },
    { name: 'Website Settings', path: '/admin/settings', icon: Settings }
  ];

  return (
    <div className="min-h-screen bg-bg-offwhite flex flex-col md:flex-row font-sans">
      
      {/* Mobile Top Header */}
      <div className="md:hidden bg-dark text-white p-4 border-b-3 border-dark flex items-center justify-between z-30">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary text-white border border-accent-lime flex items-center justify-center font-black text-sm">
            <Cloud className="w-4 h-4 text-accent-lime" />
          </div>
          <div>
            <div className="text-xs font-black tracking-wider text-accent-lime uppercase">AWS SBG AIMT</div>
            <div className="text-[10px] text-white/70 font-semibold">Admin CMS</div>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 rounded-lg border-2 border-white/20 bg-dark text-white"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r-3 border-dark flex flex-col transition-transform duration-200 md:static md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-6 border-b-3 border-dark bg-white">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary text-white border-2 border-dark flex items-center justify-center shadow-neo-sm">
              <Cloud className="w-5 h-5 text-accent-lime" />
            </div>
            <div>
              <div className="font-black text-dark text-sm tracking-tight leading-tight uppercase">
                AWS Student Builder
              </div>
              <div className="text-[11px] font-bold text-primary flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-green-600" />
                CMS Console
              </div>
            </div>
          </Link>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wide border-2 transition-all ${
                    isActive
                      ? 'bg-primary text-white border-dark shadow-neo-sm translate-x-1'
                      : 'border-transparent text-dark/70 hover:bg-bg-offwhite hover:border-dark/30 hover:text-dark'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-accent-lime' : 'text-dark/60'}`} />
                      <span>{item.name}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={`text-[9px] font-black px-1.5 py-0.5 rounded border ${
                          isActive
                            ? 'bg-accent-lime text-dark border-dark'
                            : 'bg-primary/10 text-primary border-primary/20'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Admin User & Bottom Actions */}
        <div className="p-4 border-t-3 border-dark bg-bg-offwhite space-y-3">
          <div className="flex items-center gap-2.5 px-2">
            <div className="w-8 h-8 rounded-full bg-accent-yellow border-2 border-dark flex items-center justify-center font-black text-xs text-dark">
              {admin?.name ? admin.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="overflow-hidden">
              <div className="text-xs font-black text-dark truncate">{admin?.name || 'Administrator'}</div>
              <div className="text-[10px] font-semibold text-dark/60 truncate">{admin?.email}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-dark/15">
            <Link
              to="/"
              target="_blank"
              className="flex items-center justify-center gap-1.5 py-2 px-2 bg-white hover:bg-yellow-50 text-dark text-[11px] font-bold border-2 border-dark rounded-lg shadow-neo-sm text-center"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-1.5 py-2 px-2 bg-red-100 hover:bg-red-200 text-red-700 text-[11px] font-bold border-2 border-dark rounded-lg shadow-neo-sm cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Admin Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="bg-white border-b-3 border-dark px-6 py-4 flex items-center justify-between shadow-sm hidden md:flex">
          <div>
            <span className="text-xs font-black text-primary uppercase tracking-widest bg-primary/10 px-2.5 py-1 rounded-md border border-primary/20">
              AIMT Chapter • Central CMS
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/"
              target="_blank"
              className="flex items-center gap-1 text-xs font-bold text-dark hover:text-primary transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Public Portal</span>
            </Link>
            <div className="h-4 w-px bg-dark/20"></div>
            <div className="text-xs font-bold text-dark">
              Role: <span className="text-primary font-black uppercase">{admin?.role || 'Super Admin'}</span>
            </div>
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8 flex-1">
          <AdminErrorBoundary>
            <Outlet />
          </AdminErrorBoundary>
        </div>
      </main>

    </div>
  );
};

export default AdminLayout;
