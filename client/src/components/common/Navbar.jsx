import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Shield, Terminal, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { admin } = useAuth();

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'About', path: '/about' },
    { label: 'Events', path: '/events' },
    { label: 'Team', path: '/team' },
    { label: 'Achievements', path: '/achievements' },
    { label: 'Gallery', path: '/gallery' },
    { label: 'Certifications', path: '/certifications', badge: 'CertifyHub' },
    { label: 'Contact', path: '/contact' },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-[#171C26]/95 backdrop-blur-md border-b border-white/10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Logo & Brand Identity */}
          <Link to="/" className="flex items-center gap-3.5 group select-none">
            {/* Geometric Square Brand Mark */}
            <div className="relative">
              <div className="w-10 h-10 bg-[#A855F7] flex items-center justify-center border border-white/20 transition-transform duration-200 group-hover:scale-105">
                <span className="font-mono text-xs font-bold text-white tracking-widest">AWS</span>
              </div>
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-[#EC45E8] border border-[#171C26]" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-lg tracking-tight text-white group-hover:text-[#A855F7] transition-colors">
                  AWS SBG
                </span>
                <span className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 border border-white/20 text-[#B8C0CC] bg-white/[0.04]">
                  AIMT
                </span>
              </div>
              <p className="font-mono text-[10px] text-text-secondary tracking-wider uppercase -mt-0.5">
                Student Builder Group
              </p>
            </div>
          </Link>

          {/* Desktop Nav Items */}
          <div className="hidden xl:flex items-center gap-1">
            {navLinks.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`font-mono text-xs uppercase px-3 py-2 transition-all relative group tracking-wider ${
                    active
                      ? 'text-white font-bold'
                      : 'text-text-secondary hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  
                  {item.badge && (
                    <span className="ml-1.5 text-[8px] bg-[#A855F7] text-white px-1.5 py-0.5 font-mono uppercase tracking-wider">
                      {item.badge}
                    </span>
                  )}

                  {/* Minimalist Bottom Indicator Line */}
                  <span
                    className={`absolute bottom-0 left-3 right-3 h-[2px] bg-[#A855F7] transition-all duration-200 ${
                      active ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0 group-hover:opacity-100 group-hover:scale-x-100'
                    }`}
                  />
                </Link>
              );
            })}
          </div>

          {/* Right Action: Admin / Organizer Portal */}
          <div className="hidden lg:flex items-center gap-3">
            {admin ? (
              <Link
                to="/admin"
                className="font-mono text-xs uppercase font-semibold px-4 py-2 bg-[#A855F7]/15 hover:bg-[#A855F7]/25 text-[#C084FC] border border-[#A855F7]/40 transition-all flex items-center gap-1.5 tracking-wider"
              >
                <Shield className="w-3.5 h-3.5 text-[#A855F7]" />
                <span>Admin CMS</span>
              </Link>
            ) : (
              <Link
                to="/admin/login"
                className="font-mono text-xs uppercase font-semibold px-4 py-2 bg-[#1B2230] hover:bg-[#242D40] text-text-secondary hover:text-white border border-white/15 hover:border-[#A855F7]/50 transition-all flex items-center gap-1.5 tracking-wider"
              >
                <Terminal className="w-3.5 h-3.5 text-[#A855F7]" />
                <span>Organizer</span>
              </Link>
            )}
          </div>

          {/* Mobile hamburger menu */}
          <div className="flex xl:hidden items-center gap-2">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 border border-white/15 bg-[#1B2230] text-white hover:border-[#A855F7]/50 transition-colors"
              aria-label="Toggle navigation"
            >
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="xl:hidden bg-[#11151D] border-b border-white/10 px-4 pt-4 pb-6 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setIsOpen(false)}
              className={`block font-mono text-xs uppercase px-3 py-2.5 transition-colors border-l-2 ${
                isActive(item.path)
                  ? 'border-[#A855F7] bg-white/[0.04] text-white font-bold'
                  : 'border-transparent text-text-secondary hover:text-white hover:bg-white/[0.02]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span>{item.label}</span>
                {item.badge && (
                  <span className="text-[9px] bg-[#A855F7] text-white px-1.5 py-0.5 font-mono">
                    {item.badge}
                  </span>
                )}
              </div>
            </Link>
          ))}

          <div className="pt-4 border-t border-white/10">
            {admin ? (
              <Link
                to="/admin"
                onClick={() => setIsOpen(false)}
                className="w-full font-mono text-xs uppercase font-semibold px-4 py-2.5 bg-[#A855F7] text-white flex items-center justify-center gap-2"
              >
                <Shield className="w-4 h-4" />
                <span>Admin CMS</span>
              </Link>
            ) : (
              <Link
                to="/admin/login"
                onClick={() => setIsOpen(false)}
                className="w-full font-mono text-xs uppercase font-semibold px-4 py-2.5 bg-[#1B2230] border border-white/15 text-white flex items-center justify-center gap-2"
              >
                <Terminal className="w-4 h-4 text-[#A855F7]" />
                <span>Organizer Portal</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
