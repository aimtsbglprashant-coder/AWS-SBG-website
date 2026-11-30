import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Mail, ShieldCheck, Terminal, ArrowUpRight, MessageCircle, Linkedin, Instagram, Calendar } from 'lucide-react';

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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {/* Exact 12-Column Responsive Grid (4 + 3 + 2 + 3 = 12) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          
          {/* Col 1: Brand Info & Chapter Identity (Span 4) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/aws-builder-group-logo.png"
                alt="AWS Builder Group at AIMT"
                className="w-12 h-12 object-contain shrink-0"
              />
              <div>
                <h3 className="font-mono font-bold text-base text-white uppercase tracking-tight">
                  AWS Student Builder Group
                </h3>
                <p className="font-mono text-[11px] text-[#A855F7] uppercase tracking-wider">
                  AIMT Lucknow Chapter
                </p>
              </div>
            </div>

            <p className="text-text-secondary text-xs leading-relaxed max-w-sm font-normal">
              A student-led technical community driving hands-on cloud education, architectural masterclasses, GenAI workshops, and practical AWS builder readiness.
            </p>

            <div className="pt-2 text-xs font-mono text-text-secondary space-y-2">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-3.5 h-3.5 text-[#A855F7] shrink-0 mt-0.5" />
                <span className="text-[11px] leading-relaxed">Mohanlalganj, Raebareli Road, Lucknow, UP 226301</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-3.5 h-3.5 text-[#EC45E8] shrink-0" />
                <span className="text-[11px]">aws.sbg@ambalika.co.in</span>
              </div>
            </div>
          </div>

          {/* Col 2: Platform Index (Span 3) */}
          <div className="lg:col-span-3 space-y-4">
            <div className="font-mono text-xs font-bold uppercase tracking-widest text-white flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-[#A855F7]" />
              <span>Platform Index</span>
            </div>
            <ul className="grid grid-cols-2 sm:grid-cols-1 gap-y-2 font-mono text-xs text-text-secondary">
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
                  <span className="text-white/30 group-hover:text-[#A855F7]">&gt;</span> Photo Gallery
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors flex items-center gap-1 group">
                  <span className="text-white/30 group-hover:text-[#A855F7]">&gt;</span> Contact & Inquiries
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Community Channels (Span 2) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="font-mono text-xs font-bold uppercase tracking-widest text-white flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-[#25D366]" />
              <span>Channels</span>
            </div>
            <ul className="space-y-3 font-mono text-xs text-text-secondary">
              <li>
                <a
                  href="https://chat.whatsapp.com/L1Cp713PfCd6lZZAiRO58x"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center justify-between group"
                >
                  <span className="flex items-center gap-2">
                    <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                    <span>WhatsApp</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-white/30 group-hover:text-white transition-colors" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.meetup.com/aws-sbg-at-ambalika-institute-of-management-and-technology/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center justify-between group"
                >
                  <span className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-[#FF9800]" />
                    <span>Meetup</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-white/30 group-hover:text-white transition-colors" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.linkedin.com/company/aws-student-builder-group-at-ambalika-institute-of-management-and-technology/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center justify-between group"
                >
                  <span className="flex items-center gap-2">
                    <Linkedin className="w-3.5 h-3.5 text-[#0A66C2]" />
                    <span>LinkedIn</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-white/30 group-hover:text-white transition-colors" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.instagram.com/sbg_at_aimt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center justify-between group"
                >
                  <span className="flex items-center gap-2">
                    <Instagram className="w-3.5 h-3.5 text-[#EC45E8]" />
                    <span>Instagram</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-white/30 group-hover:text-white transition-colors" />
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Institutional Governance (Span 3) */}
          <div className="lg:col-span-3 space-y-4">
            <div className="font-mono text-xs font-bold uppercase tracking-widest text-white flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-[#FF9800]" />
              <span>Affiliation</span>
            </div>
            
            <p className="text-xs text-text-secondary leading-relaxed font-normal">
              Operating under the guidance of the Department of Computer Science & Engineering, Ambalika Institute of Management & Technology.
            </p>

            <div className="p-3 bg-[#171C26] border border-white/10 space-y-1.5 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-text-muted uppercase">Status</span>
                <span className="text-[10px] font-bold text-[#A855F7] uppercase">Active • 2026</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-text-muted uppercase">Department</span>
                <span className="text-[10px] text-white">AIMT CSE</span>
              </div>
            </div>

            <div className="pt-1">
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-2 font-mono text-xs text-text-secondary hover:text-white transition-colors px-3 py-1.5 border border-white/15 bg-white/[0.02] hover:border-[#A855F7]/40 w-full justify-center"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#A855F7]" />
                <span>Organizer Management Login</span>
              </Link>
            </div>
          </div>

        </div>

        {/* Bottom Credits & Copyright */}
        <div className="border-t border-white/10 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-text-secondary">
          <p>
            © {new Date().getFullYear()} AWS Student Builder Group • AIMT Lucknow Chapter.
          </p>
          <div className="flex items-center gap-3 text-[11px] text-text-muted">
            <span className="text-text-secondary">Learn • Build • Connect • Grow</span>
            <span className="text-white/20">•</span>
            <span>AIMT CSE Department</span>
          </div>
        </div>

      </div>

    </footer>
  );
};

export default Footer;
