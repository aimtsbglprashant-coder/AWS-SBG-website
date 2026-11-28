import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Cloud, Calendar, Users, Award, Image, CheckCircle, Mail, Menu, X, Shield, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { admin } = useAuth();

  const isActive = (path) => location.pathname === path;

  // Strict list of navigation items (NO Projects, NO Join Us, NO Mentors)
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
    <nav className="sticky top-0 z-50 bg-[#FFFEFA]/95 backdrop-blur-md border-b-[3px] border-[#17131F]">
      
      {/* Top Notification Strip */}
      <div className="bg-[#B7FF26] text-[#17131F] py-1 px-4 border-b-2 border-[#17131F] text-[11px] font-black tracking-wider uppercase flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#6325E8] animate-ping" />
          <span>Ambalika Institute of Management & Technology (AIMT), Lucknow</span>
        </div>
        <div className="hidden sm:flex items-center gap-4 text-[10px]">
          <span>⚡ Student-Led Cloud Computing Community</span>
          <span>★ Department of Computer Science & Engineering</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Logo & Brand Identity */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-12 h-12 rounded-2xl bg-[#6325E8] border-[3px] border-[#17131F] shadow-[3px_3px_0px_0px_#17131F] flex items-center justify-center group-hover:rotate-6 transition-transform">
              <Cloud className="w-7 h-7 text-[#B7FF26]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display font-black text-xl sm:text-2xl tracking-tight text-[#17131F]">
                  AWS <span className="text-[#6325E8]">SBG</span>
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#FFD329] text-[#17131F] border border-[#17131F] uppercase shadow-[1px_1px_0px_0px_#17131F]">
                  AIMT
                </span>
              </div>
              <p className="text-[10px] font-extrabold text-[#6B6875] -mt-1 tracking-wider uppercase">
                Student Builder Group
              </p>
            </div>
          </Link>

          {/* Desktop Nav Items */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`font-bold text-xs uppercase px-3 py-2 rounded-xl transition-all relative ${
                  isActive(item.path)
                    ? 'bg-[#B7FF26] text-[#17131F] border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F]'
                    : 'text-[#17131F] hover:text-[#6325E8]'
                }`}
              >
                <span>{item.label}</span>
                {item.badge && (
                  <span className="absolute -top-2 -right-1 text-[8px] bg-[#6325E8] text-white px-1 py-0.2 rounded border border-[#17131F] font-black">
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}
          </div>

          {/* Right Action: Admin / Organizer Portal */}
          <div className="hidden lg:flex items-center gap-3">
            {admin ? (
              <Link
                to="/admin/dashboard"
                className="btn-brutal-purple px-4 py-2 rounded-xl text-xs uppercase flex items-center gap-1.5"
              >
                <Shield className="w-3.5 h-3.5 text-[#B7FF26]" />
                Admin CMS
              </Link>
            ) : (
              <Link
                to="/admin/login"
                className="btn-brutal-white px-3.5 py-2 rounded-xl text-xs uppercase flex items-center gap-1.5 font-bold"
              >
                <Shield className="w-3.5 h-3.5 text-[#6325E8]" />
                Organizer Portal
              </Link>
            )}
          </div>

          {/* Mobile hamburger menu */}
          <div className="flex lg:hidden items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-xl border-[2.5px] border-[#17131F] bg-white shadow-[2px_2px_0px_0px_#17131F]"
              aria-label="Toggle navigation"
            >
              {isOpen ? <X className="w-6 h-6 text-[#17131F]" /> : <Menu className="w-6 h-6 text-[#17131F]" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {isOpen && (
        <div className="lg:hidden border-t-[3px] border-[#17131F] bg-[#FFFEFA] px-4 pt-3 pb-6 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setIsOpen(false)}
              className={`block px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider ${
                isActive(item.path)
                  ? 'bg-[#B7FF26] text-[#17131F] border-2 border-[#17131F]'
                  : 'text-[#17131F] hover:bg-gray-100'
              }`}
            >
              {item.label}
              {item.badge && (
                <span className="ml-2 text-[9px] bg-[#6325E8] text-white px-1.5 py-0.5 rounded font-black">
                  {item.badge}
                </span>
              )}
            </Link>
          ))}
          <div className="pt-2">
            {admin ? (
              <Link
                to="/admin/dashboard"
                onClick={() => setIsOpen(false)}
                className="btn-brutal-purple block text-center py-2.5 rounded-xl text-xs uppercase"
              >
                Go to Admin CMS
              </Link>
            ) : (
              <Link
                to="/admin/login"
                onClick={() => setIsOpen(false)}
                className="btn-brutal-white block text-center py-2.5 rounded-xl text-xs uppercase"
              >
                Organizer / Admin Sign In
              </Link>
            )}
          </div>
        </div>
      )}

    </nav>
  );
};

export default Navbar;
