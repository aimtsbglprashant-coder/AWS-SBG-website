import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Terminal, Sparkles, Award, MessageCircle, Linkedin, Instagram, Calendar } from 'lucide-react';
import { GeometricDecoration } from '../common/grid/GeometricDecoration';
import { AwsModularServiceGrid } from './AwsModularServiceGrid';

export const HeroSection = () => {
  return (
    <section className="relative overflow-hidden pt-5 pb-10 lg:pt-7 lg:pb-12 border-b border-slate-200 dark:border-white/15 bg-grid-pattern bg-[#F8FAFC] dark:bg-[#171C26] transition-colors">
      
      {/* Ambient gradient overlay (Dark Mode Only) */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#11151D]/60 via-transparent to-[#171C26] pointer-events-none hidden dark:block" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Editorial Content (Col 1-6) */}
          <div className="lg:col-span-6 min-w-0 space-y-4 lg:space-y-5">
            
            {/* Top Tag */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-white/[0.04] border border-slate-300 dark:border-white/20 shadow-xs">
              <span className="w-2 h-2 bg-[#A855F7]" />
              <span className="font-sans text-xs font-semibold text-slate-800 dark:text-text-secondary">
                AWS Student Builder Group • AIMT
              </span>
            </div>

            {/* Oversized Display Headline (Kept in capitals per design requirement) */}
            <div className="space-y-2">
              <h1 className="font-display font-bold text-4xl sm:text-6xl lg:text-7xl text-slate-900 dark:text-white tracking-tight leading-[1.08] uppercase">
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
            <p className="font-sans text-base sm:text-lg text-slate-800 dark:text-text-secondary leading-relaxed max-w-xl font-medium">
              Explore AWS. Learn Cloud Technologies. Build Real-World Solutions.
            </p>

            <p className="text-sm text-slate-600 dark:text-text-muted leading-relaxed max-w-lg">
              Ambalika Institute of Management & Technology's premier cloud computing chapter, connecting student builders with industry architectural practices, GenAI tooling, and hands-on AWS masterclasses.
            </p>

            {/* Minimal Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/events"
                className="btn-primary"
              >
                <span>Explore events</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/about"
                className="font-sans text-sm font-semibold px-6 py-3 bg-white dark:bg-[#1B2230] text-slate-900 dark:text-white border border-slate-300 dark:border-white/16 hover:border-[#A855F7] dark:hover:border-[#A855F7] hover:bg-slate-50 dark:hover:bg-[#242D40] transition-all shadow-xs inline-flex items-center gap-2"
              >
                <span>Discover our community</span>
              </Link>
            </div>

          </div>

          {/* Right Presentation Modular AWS Service Grid (Col 7-12) */}
          <div className="lg:col-span-6 min-w-0 flex justify-center lg:pl-10">
            <AwsModularServiceGrid />
          </div>

        </div>

        {/* Full-Width Core Tech & Channels Bar */}
        <div className="mt-7 pt-5 border-t border-slate-200 dark:border-white/10 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          {/* Tech Capabilities Row */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-sans text-xs text-slate-700 dark:text-text-muted font-semibold mr-1">Core tech:</span>
            {['Amazon EC2', 'AWS Lambda', 'Amazon Bedrock', 'Cloud Security', 'Serverless'].map((tech) => (
              <span
                key={tech}
                className="font-sans text-xs text-slate-800 dark:text-text-secondary bg-white dark:bg-[#1B2230] border border-slate-300 dark:border-white/10 px-2.5 py-1 font-medium shadow-xs"
              >
                {tech}
              </span>
            ))}
          </div>

          {/* Quick Community Channels */}
          <div className="flex flex-wrap items-center gap-2 font-sans text-xs">
            <span className="text-xs text-slate-700 dark:text-text-muted font-semibold mr-1">Channels:</span>
            <a
              href="https://chat.whatsapp.com/L1Cp713PfCd6lZZAiRO58x"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#1B2230] hover:bg-[#25D366]/10 text-slate-800 dark:text-text-secondary hover:text-[#25D366] dark:hover:text-white border border-slate-300 dark:border-white/10 hover:border-[#25D366] transition-all text-xs shadow-xs font-medium"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
              <span>WhatsApp</span>
            </a>
            <a
              href="https://www.meetup.com/aws-sbg-at-ambalika-institute-of-management-and-technology/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#1B2230] hover:bg-[#FF9800]/10 text-slate-800 dark:text-text-secondary hover:text-[#FF9800] dark:hover:text-white border border-slate-300 dark:border-white/10 hover:border-[#FF9800] transition-all text-xs shadow-xs font-medium"
            >
              <Calendar className="w-3.5 h-3.5 text-[#FF9800]" />
              <span>Meetup</span>
            </a>
            <a
              href="https://www.linkedin.com/company/aws-student-builder-group-at-ambalika-institute-of-management-and-technology/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#1B2230] hover:bg-[#0A66C2]/10 text-slate-800 dark:text-text-secondary hover:text-[#0A66C2] dark:hover:text-white border border-slate-300 dark:border-white/10 hover:border-[#0A66C2] transition-all text-xs shadow-xs font-medium"
            >
              <Linkedin className="w-3.5 h-3.5 text-[#0A66C2]" />
              <span>LinkedIn</span>
            </a>
            <a
              href="https://www.instagram.com/sbg_at_aimt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#1B2230] hover:bg-[#EC45E8]/10 text-slate-800 dark:text-text-secondary hover:text-[#EC45E8] dark:hover:text-white border border-slate-300 dark:border-white/10 hover:border-[#EC45E8] transition-all text-xs shadow-xs font-medium"
            >
              <Instagram className="w-3.5 h-3.5 text-[#EC45E8]" />
              <span>Instagram</span>
            </a>
          </div>
        </div>

        {/* Hero Bottom Institutional Branding Bar */}
        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-sans text-xs text-slate-600 dark:text-text-secondary">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-[#A855F7]" />
            <span className="text-slate-900 dark:text-white font-semibold">
              AWS Student Builder Group
            </span>
            <span className="text-slate-300 dark:text-text-muted">/</span>
            <span className="text-slate-600 dark:text-text-secondary">
              Ambalika Institute of Management & Technology
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#A855F7] font-semibold">
            <span>• CSE Department</span>
            <span>• Lucknow Chapter</span>
          </div>
        </div>

      </div>

    </section>
  );
};

export default HeroSection;
