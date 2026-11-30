import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Mail, ExternalLink, ShieldCheck, Terminal, ArrowUpRight } from 'lucide-react';
import { GridBlock } from './grid/GridBlock';

export const Footer = () => {
  return (
    <footer className="relative bg-[#11151D] text-white border-t border-white/15 overflow-hidden">
      
      {/* Subtle Top Decorative Strip with Geometric Blocks */}
      <div className="border-b border-white/10 py-3 px-4 sm:px-8 bg-[#171C26]/50">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-xs font-mono text-text-secondary">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-[#A855F7]" />
              <span className="w-2 h-2 bg-[#EC45E8]" />
              <span className="w-2 h-2 bg-[#FF9800]" />
            </div>
            <span className="uppercase tracking-widest text-[11px] text-white font-bold">
              AWS STUDENT BUILDER GROUP
            </span>
            <span className="text-white/30 hidden sm:inline">•</span>
            <span className="uppercase tracking-widest text-[11px] text-text-secondary hidden sm:inline">
              AMBALIKA INSTITUTE OF MANAGEMENT & TECHNOLOGY
            </span>
          </div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#A855F7] hidden md:flex items-center gap-1.5">
            <Terminal className="w-3 h-3" />
            <span>AIMT CSE CHAPTER</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
          
          {/* Brand Info & Mission (Col 1-5) */}
          <div className="md:col-span-5 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 bg-[#A855F7] flex items-center justify-center border border-white/20 shrink-0">
                <span className="font-mono text-sm font-bold text-white tracking-widest">AWS</span>
              </div>
              <div>
                <h3 className="font-mono font-bold text-lg text-white uppercase tracking-tight">
                  AWS Student Builder Group
                </h3>
                <p className="font-mono text-xs text-[#A855F7] uppercase tracking-wider">
                  Ambalika Institute of Management & Technology
                </p>
              </div>
            </div>

            <p className="text-text-secondary text-xs sm:text-sm leading-relaxed max-w-md font-normal">
              A student-led technical community driving cloud education, hands-on workshops, serverless engineering, and real-world builder architectures at AIMT Lucknow.
            </p>

            <div className="pt-2 text-xs font-mono text-text-secondary space-y-2">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#A855F7] shrink-0 mt-0.5" />
                <span>Mohanlalganj, Raebareli Road, Lucknow, Uttar Pradesh 226301</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#EC45E8] shrink-0" />
                <span>aws.sbg@ambalika.co.in</span>
              </div>
            </div>
          </div>

          {/* Quick Navigation (Col 6-8) */}
          <div className="md:col-span-3 space-y-4">
            <div className="font-mono text-xs font-bold uppercase tracking-widest text-white flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-[#A855F7]" />
              <span>Platform Index</span>
            </div>
            <ul className="space-y-2 font-mono text-xs text-text-secondary">
              <li>
                <Link to="/" className="hover:text-white transition-colors flex items-center gap-1 group">
                  <span className="text-white/30 group-hover:text-[#A855F7]">&gt;</span> Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors flex items-center gap-1 group">
                  <span className="text-white/30 group-hover:text-[#A855F7]">&gt;</span> About Chapter
                </Link>
              </li>
              <li>
                <Link to="/events" className="hover:text-white transition-colors flex items-center gap-1 group">
                  <span className="text-white/30 group-hover:text-[#A855F7]">&gt;</span> Events & Workshops
                </Link>
              </li>
              <li>
                <Link to="/team" className="hover:text-white transition-colors flex items-center gap-1 group">
                  <span className="text-white/30 group-hover:text-[#A855F7]">&gt;</span> Leadership Roster
                </Link>
              </li>
              <li>
                <Link to="/achievements" className="hover:text-white transition-colors flex items-center gap-1 group">
                  <span className="text-white/30 group-hover:text-[#A855F7]">&gt;</span> Achievements
                </Link>
              </li>
              <li>
                <Link to="/certifications" className="hover:text-white transition-colors flex items-center gap-1 group">
                  <span className="text-white/30 group-hover:text-[#A855F7]">&gt;</span> CertifyHub Verification
                </Link>
              </li>
              <li>
                <Link to="/gallery" className="hover:text-white transition-colors flex items-center gap-1 group">
                  <span className="text-white/30 group-hover:text-[#A855F7]">&gt;</span> Event Photo Gallery
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors flex items-center gap-1 group">
                  <span className="text-white/30 group-hover:text-[#A855F7]">&gt;</span> Contact & Inquiries
                </Link>
              </li>
            </ul>
          </div>

          {/* Institutional Governance (Col 9-12) */}
          <div className="md:col-span-4 space-y-4">
            <div className="font-mono text-xs font-bold uppercase tracking-widest text-white flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-[#FF9800]" />
              <span>Institutional Governance</span>
            </div>
            
            <p className="text-xs text-text-secondary leading-relaxed">
              Operating under the guidance of the Department of Computer Science & Engineering, Ambalika Institute of Management & Technology. Certified student community advancing practical industry readiness.
            </p>

            <div className="p-4 bg-[#171C26] border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-text-secondary uppercase">Chapter Status</span>
                <span className="font-mono text-[10px] font-bold text-[#A855F7] uppercase">Active • 2026</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-text-secondary uppercase">Affiliation</span>
                <span className="font-mono text-[10px] text-white">AIMT CSE Dept</span>
              </div>
            </div>

            <div className="pt-1">
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-2 font-mono text-xs text-text-secondary hover:text-white transition-colors px-3 py-1.5 border border-white/15 bg-white/[0.02] hover:border-[#A855F7]/40"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#A855F7]" />
                <span>Organizer Management Login</span>
              </Link>
            </div>
          </div>

        </div>

        {/* Bottom Credits & Copyright */}
        <div className="border-t border-white/10 mt-14 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-text-secondary">
          <p>
            © {new Date().getFullYear()} AWS Student Builder Group • AIMT Lucknow Chapter.
          </p>
          <div className="flex items-center gap-4 text-[11px]">
            <span>Cloud Architecture Labs</span>
            <span className="text-white/20">•</span>
            <span>AIMT Lucknow</span>
          </div>
        </div>
      </div>

    </footer>
  );
};

export default Footer;
