import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Mail, ExternalLink, ShieldCheck, Terminal, ArrowUpRight, MessageCircle, Linkedin, Instagram, Calendar } from 'lucide-react';
import { GridBlock } from './grid/GridBlock';

const AwsLogo = ({ className = 'h-5 w-auto' }) => (
  <svg
    viewBox="0 0 300.73 179.82"
    className={className}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="AWS Logo"
  >
    <path d="M84.74 65.27C84.74 69.01 85.12 71.98 85.88 74.19 86.64 76.41 87.72 78.8 89.12 81.37 89.58 82.19 89.82 82.94 89.82 83.64 89.82 84.69 89.18 85.68 87.89 86.62L81.59 90.82C80.66 91.4 79.78 91.7 78.97 91.7 77.92 91.7 76.93 91.24 76 90.3 74.6 88.9 73.4 87.35 72.41 85.66 71.42 83.97 70.4 82.02 69.35 79.8 61.53 89.02 51.73 93.63 39.95 93.63 31.55 93.63 24.9 91.24 20 86.45 15.1 81.67 12.65 75.25 12.65 67.2 12.65 58.69 15.68 51.83 21.75 46.64 27.81 41.45 35.98 38.85 46.25 38.85 49.63 38.85 53.16 39.11 56.84 39.64 60.52 40.17 64.34 40.9 68.3 41.83L68.3 34.48C68.3 26.9 66.72 21.56 63.58 18.47 60.43 15.38 55 13.83 47.3 13.83 43.8 13.83 40.21 14.27 36.54 15.14 32.87 16.02 29.28 17.15 25.78 18.55 24.15 19.25 22.98 19.69 22.28 19.86 21.58 20.03 21.06 20.12 20.71 20.12 19.31 20.12 18.61 19.07 18.61 16.97L18.61 12.07C18.61 10.44 18.84 9.27 19.31 8.57 19.77 7.87 20.71 7.17 22.11 6.47 25.61 4.72 29.81 3.21 34.71 1.92 39.61 0.64 44.8-0.01 50.28-0.01 62.18-0.01 70.9 2.7 76.44 8.13 81.98 13.55 84.75 21.75 84.75 32.72L84.75 65.27ZM44.14 80.5C47.41 80.5 50.85 79.89 54.47 78.66 58.09 77.44 61.23 75.31 63.92 72.27 65.55 70.41 66.69 68.27 67.33 65.88 67.97 63.49 68.29 60.6 68.29 57.22L68.29 53.02C65.37 52.32 62.31 51.77 59.1 51.36 55.89 50.95 52.77 50.75 49.74 50.75 43.09 50.75 38.13 52.09 34.86 54.77 31.59 57.46 29.96 61.31 29.96 66.32 29.96 70.99 31.19 74.52 33.63 76.91 36.08 79.3 39.58 80.5 44.13 80.5ZM124.47 91.35C122.72 91.35 121.43 91.03 120.62 90.39 119.8 89.75 119.1 88.44 118.52 86.45L95.07 9.1C94.48 7.12 94.2 5.77 94.2 5.08 94.2 3.45 95.01 2.63 96.65 2.63L106.45 2.63C108.31 2.63 109.63 2.95 110.39 3.59 111.15 4.23 111.82 5.55 112.4 7.53L129.2 73.68 144.77 7.53C145.23 5.55 145.88 4.24 146.7 3.59 147.51 2.95 148.86 2.63 150.72 2.63L158.77 2.63C160.64 2.63 161.98 2.95 162.8 3.59 163.61 4.23 164.26 5.55 164.72 7.53L180.47 74.56 197.79 7.52C198.37 5.54 199.04 4.23 199.8 3.58 200.56 2.94 201.87 2.62 203.74 2.62L213.01 2.62C214.64 2.62 215.46 3.44 215.46 5.07 215.46 5.54 215.4 6.06 215.29 6.64 215.17 7.23 214.94 8.04 214.59 9.09L190.44 86.44C189.85 88.43 189.15 89.74 188.34 90.38 187.52 91.02 186.24 91.34 184.49 91.34L175.91 91.34C174.04 91.34 172.7 90.99 171.88 90.29 171.06 89.59 170.42 88.25 169.96 86.26L154.38 21.86 138.98 86.26C138.51 88.25 137.87 89.59 137.06 90.29 136.24 90.99 134.9 91.34 133.03 91.34L124.45 91.34ZM252.92 93.98C247.67 93.98 242.54 93.4 237.52 92.23 232.5 91.07 228.65 89.72 225.97 88.2 224.34 87.27 223.31 86.34 222.91 85.4 222.5 84.47 222.3 83.54 222.3 82.6L222.3 77.52C222.3 75.42 223.06 74.37 224.58 74.37 225.16 74.37 225.77 74.49 226.42 74.72 227.06 74.96 227.91 75.31 228.96 75.77 232.34 77.29 236.02 78.46 239.98 79.27 243.94 80.09 247.91 80.5 251.88 80.5 258.18 80.5 263.05 79.39 266.49 77.17 269.93 74.96 271.65 71.8 271.65 67.72 271.65 64.92 270.75 62.59 268.94 60.72 267.13 58.85 263.78 57.1 258.88 55.47L244.35 50.92C237 48.59 231.66 45.21 228.34 40.77 225.02 36.34 223.35 31.5 223.35 26.25 223.35 22.05 224.25 18.35 226.06 15.14 227.87 11.93 230.26 9.19 233.23 6.91 236.2 4.64 239.68 2.91 243.64 1.75 247.6 0.59 251.8 3.55271e-15 256.24 3.55271e-15 258.45 3.55271e-15 260.7 0.15 262.98 0.44 265.26 0.73 267.41 1.11 269.45 1.58 271.49 2.05 273.39 2.57 275.14 3.15 276.89 3.74 278.29 4.32 279.34 4.9 280.74 5.72 281.73 6.54 282.32 7.35 282.9 8.17 283.19 9.27 283.19 10.68L283.19 15.4C283.19 17.5 282.43 18.55 280.91 18.55 280.09 18.55 278.81 18.14 277.06 17.32 271.34 14.76 264.92 13.47 257.81 13.47 252.09 13.47 247.66 14.41 244.51 16.27 241.36 18.14 239.79 21.11 239.79 25.2 239.79 28 240.78 30.36 242.76 32.29 244.74 34.21 248.42 36.05 253.79 37.8L267.96 42.35C275.19 44.69 280.36 47.89 283.45 51.98 286.54 56.06 288.09 60.73 288.09 65.98 288.09 70.3 287.22 74.18 285.47 77.62 283.72 81.06 281.3 84.01 278.21 86.46 275.12 88.91 271.41 90.78 267.1 92.06 262.78 93.34 258.06 93.98 252.93 93.98ZM267.05 134.91C230.14 150.57 190.02 158.14 153.53 158.14 99.43 158.14 47.06 143.3 4.71 118.65 1 116.49-1.74 120.3 1.34 123.08 40.6 158.53 92.47 179.82 150.08 179.82 191.18 179.82 238.92 166.9 271.84 142.6 277.29 138.57 272.62 132.55 267.05 134.91ZM276.87 164.5C275.67 167.5 278.25 168.71 280.97 166.44 298.63 151.66 303.2 120.7 299.58 116.23 295.99 111.8 265.11 107.98 246.26 121.21 243.36 123.24 243.86 126.05 247.08 125.67 257.7 124.4 281.32 121.56 285.53 126.95 289.75 132.35 280.85 154.57 276.87 164.49Z" />
  </svg>
);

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
              <img
                src="/aws-builder-group-logo.png"
                alt="AWS Builder Group at AIMT"
                className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
              />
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

            {/* Quick Community Channels */}
            <div className="pt-2 flex flex-wrap items-center gap-2">
              <a
                href="https://www.meetup.com/aws-sbg-at-ambalika-institute-of-management-and-technology/"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 bg-[#171C26] border border-white/15 text-text-secondary hover:text-white hover:border-[#FF9800] transition-colors"
                title="Meetup Community"
              >
                <Calendar className="w-4 h-4 text-[#FF9800]" />
              </a>
              <a
                href="https://chat.whatsapp.com/L1Cp713PfCd6lZZAiRO58x"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 bg-[#171C26] border border-white/15 text-text-secondary hover:text-white hover:border-[#A855F7] transition-colors"
                title="WhatsApp Builder Group"
              >
                <MessageCircle className="w-4 h-4 text-[#A855F7]" />
              </a>
              <a
                href="https://www.linkedin.com/company/aws-student-builder-group-at-ambalika-institute-of-management-and-technology/"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 bg-[#171C26] border border-white/15 text-text-secondary hover:text-white hover:border-[#A855F7] transition-colors"
                title="LinkedIn Page"
              >
                <Linkedin className="w-4 h-4 text-[#A855F7]" />
              </a>
              <a
                href="https://www.instagram.com/sbg_at_aimt"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 bg-[#171C26] border border-white/15 text-text-secondary hover:text-white hover:border-[#EC45E8] transition-colors"
                title="Instagram Stories"
              >
                <Instagram className="w-4 h-4 text-[#EC45E8]" />
              </a>
            </div>
          </div>

          {/* Quick Navigation (Col 5-7) */}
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

          {/* Community Links (Col 8-9) */}
          <div className="md:col-span-2 space-y-4">
            <div className="font-mono text-xs font-bold uppercase tracking-widest text-white flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-[#25D366]" />
              <span>Channels</span>
            </div>
            <ul className="space-y-2.5 font-mono text-xs text-text-secondary">
              <li>
                <a
                  href="https://chat.whatsapp.com/L1Cp713PfCd6lZZAiRO58x"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1.5 group"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                  <span>WhatsApp</span>
                  <ArrowUpRight className="w-3 h-3 text-white/30 group-hover:text-white" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.meetup.com/aws-sbg-at-ambalika-institute-of-management-and-technology/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1.5 group"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#FF9800]" />
                  <span>Meetup</span>
                  <ArrowUpRight className="w-3 h-3 text-white/30 group-hover:text-white" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.linkedin.com/company/aws-student-builder-group-at-ambalika-institute-of-management-and-technology/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1.5 group"
                >
                  <Linkedin className="w-3.5 h-3.5 text-[#0A66C2]" />
                  <span>LinkedIn</span>
                  <ArrowUpRight className="w-3 h-3 text-white/30 group-hover:text-white" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.instagram.com/sbg_at_aimt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1.5 group"
                >
                  <Instagram className="w-3.5 h-3.5 text-[#EC45E8]" />
                  <span>Instagram</span>
                  <ArrowUpRight className="w-3 h-3 text-white/30 group-hover:text-white" />
                </a>
              </li>
            </ul>
          </div>

          {/* Institutional Governance (Col 10-12) */}
          <div className="md:col-span-3 space-y-4">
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
