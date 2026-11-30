import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Terminal, Sparkles, Award, MessageCircle, Linkedin, Instagram, Calendar } from 'lucide-react';
import { GeometricDecoration } from '../common/grid/GeometricDecoration';
import { AwsModularServiceGrid } from './AwsModularServiceGrid';

export const HeroSection = () => {
  return (
    <section className="relative overflow-hidden pt-6 pb-16 lg:pt-10 lg:pb-20 border-b border-slate-200 dark:border-white/15 bg-grid-pattern bg-[#F8FAFC] dark:bg-[#171C26] transition-colors">
      
      {/* Ambient gradient overlay (Dark Mode Only) */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#11151D]/60 via-transparent to-[#171C26] pointer-events-none hidden dark:block" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          
          {/* Left Editorial Content (Col 1-7) */}
          <div className="lg:col-span-7 space-y-5 lg:space-y-6">
            
            {/* Top Monospace Tag */}
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white dark:bg-white/[0.04] border border-slate-300 dark:border-white/20 shadow-xs">
              <span className="w-2 h-2 bg-[#A855F7]" />
              <span className="font-mono text-xs uppercase tracking-widest text-slate-800 dark:text-[#B8C0CC] font-bold">
                AWS STUDENT BUILDER GROUP • AIMT
              </span>
            </div>

            {/* Oversized Monospace Headline */}
            <div className="space-y-2">
              <h1 className="font-mono font-bold text-4xl sm:text-6xl lg:text-7xl text-slate-900 dark:text-white tracking-tight leading-[1.08] uppercase">
                BUILD YOUR <br />
                <span className="text-[#A855F7] inline-block">
                  FUTURE
                </span> IN THE <br />
                <span className="text-slate-900 dark:text-white inline-block">
                  CLOUD.
                </span>
              </h1>
            </div>

            {/* Supporting Text */}
            <p className="font-mono text-sm sm:text-base text-slate-800 dark:text-text-secondary leading-relaxed max-w-xl font-medium">
              Explore AWS. Learn Cloud Technologies. Build Real-World Solutions.
            </p>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-text-muted leading-relaxed max-w-lg">
              Ambalika Institute of Management & Technology's premier cloud computing chapter, connecting student builders with industry architectural practices, GenAI tooling, and hands-on AWS masterclasses.
            </p>

            {/* Minimal Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/events"
                className="btn-primary"
              >
                <span>Explore Events</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/about"
                className="font-mono text-xs uppercase font-semibold px-6 py-3 bg-white dark:bg-[#1B2230] text-slate-900 dark:text-white border border-slate-300 dark:border-white/16 hover:border-[#A855F7] dark:hover:border-[#A855F7] hover:bg-slate-50 dark:hover:bg-[#242D40] transition-all shadow-xs tracking-wider inline-flex items-center gap-2"
              >
                <span>Discover Our Community</span>
              </Link>
            </div>

            {/* Tech Capabilities Row */}
            <div className="pt-6 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase text-slate-700 dark:text-text-muted font-bold mr-2">Core Tech:</span>
              {['Amazon EC2', 'AWS Lambda', 'Amazon Bedrock', 'Cloud Security', 'Serverless'].map((tech) => (
                <span
                  key={tech}
                  className="font-mono text-[11px] text-slate-800 dark:text-text-secondary bg-white dark:bg-[#1B2230] border border-slate-300 dark:border-white/10 px-2.5 py-1 font-semibold shadow-xs"
                >
                  {tech}
                </span>
              ))}
            </div>

            {/* Quick Community Channels */}
            <div className="pt-2 flex flex-wrap items-center gap-2 font-mono text-xs">
              <span className="text-[10px] text-slate-700 dark:text-text-muted uppercase tracking-wider font-bold mr-1">Channels:</span>
              <a
                href="https://chat.whatsapp.com/L1Cp713PfCd6lZZAiRO58x"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#1B2230] hover:bg-[#25D366]/10 text-slate-800 dark:text-text-secondary hover:text-[#25D366] dark:hover:text-white border border-slate-300 dark:border-white/10 hover:border-[#25D366] transition-all text-[11px] shadow-xs font-medium"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                <span>WhatsApp</span>
              </a>
              <a
                href="https://www.meetup.com/aws-sbg-at-ambalika-institute-of-management-and-technology/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#1B2230] hover:bg-[#FF9800]/10 text-slate-800 dark:text-text-secondary hover:text-[#FF9800] dark:hover:text-white border border-slate-300 dark:border-white/10 hover:border-[#FF9800] transition-all text-[11px] shadow-xs font-medium"
              >
                <Calendar className="w-3.5 h-3.5 text-[#FF9800]" />
                <span>Meetup</span>
              </a>
              <a
                href="https://www.linkedin.com/company/aws-student-builder-group-at-ambalika-institute-of-management-and-technology/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#1B2230] hover:bg-[#0A66C2]/10 text-slate-800 dark:text-text-secondary hover:text-[#0A66C2] dark:hover:text-white border border-slate-300 dark:border-white/10 hover:border-[#0A66C2] transition-all text-[11px] shadow-xs font-medium"
              >
                <Linkedin className="w-3.5 h-3.5 text-[#0A66C2]" />
                <span>LinkedIn</span>
              </a>
              <a
                href="https://www.instagram.com/sbg_at_aimt"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#1B2230] hover:bg-[#EC45E8]/10 text-slate-800 dark:text-text-secondary hover:text-[#EC45E8] dark:hover:text-white border border-slate-300 dark:border-white/10 hover:border-[#EC45E8] transition-all text-[11px] shadow-xs font-medium"
              >
                <Instagram className="w-3.5 h-3.5 text-[#EC45E8]" />
                <span>Instagram</span>
              </a>
            </div>

          </div>

          {/* Right Presentation Modular AWS Service Grid (Col 8-12) */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <AwsModularServiceGrid />
          </div>

        </div>

        {/* Hero Bottom Institutional Branding Bar */}
        <div className="mt-10 lg:mt-12 pt-6 border-t border-slate-200 dark:border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono text-xs text-slate-600 dark:text-text-secondary">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-[#A855F7]" />
            <span className="uppercase tracking-widest text-slate-900 dark:text-white font-bold">
              AWS STUDENT BUILDER GROUP
            </span>
            <span className="text-slate-300 dark:text-white/20">/</span>
            <span className="uppercase tracking-widest text-slate-600 dark:text-text-secondary">
              AMBALIKA INSTITUTE OF MANAGEMENT & TECHNOLOGY
            </span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-[#A855F7] tracking-wider uppercase font-semibold">
            <span>• CSE Department</span>
            <span>• Lucknow Chapter</span>
          </div>
        </div>

      </div>

    </section>
  );
};

export default HeroSection;
