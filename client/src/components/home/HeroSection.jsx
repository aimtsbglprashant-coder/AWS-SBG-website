import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Terminal, Sparkles, Award } from 'lucide-react';
import { GeometricDecoration } from '../common/grid/GeometricDecoration';

export const HeroSection = () => {
  return (
    <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-white/15 bg-grid-pattern">
      
      {/* Subtle ambient gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#11151D]/60 via-transparent to-[#171C26] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Editorial Content (Col 1-7) */}
          <div className="lg:col-span-7 space-y-7">
            
            {/* Top Monospace Tag */}
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/[0.04] border border-white/20">
              <span className="w-2 h-2 bg-[#A855F7]" />
              <span className="font-mono text-xs uppercase tracking-widest text-[#B8C0CC]">
                AWS STUDENT BUILDER GROUP • AIMT
              </span>
            </div>

            {/* Oversized Monospace Headline */}
            <div className="space-y-2">
              <h1 className="font-mono font-bold text-4xl sm:text-6xl lg:text-7xl text-white tracking-tight leading-[1.08] uppercase">
                BUILD YOUR <br />
                <span className="text-[#A855F7] relative inline-block">
                  FUTURE
                  <span className="absolute bottom-1 left-0 right-0 h-[3px] bg-[#EC45E8]" />
                </span> IN THE <br />
                <span className="text-white border-b-2 border-white/30 inline-block pb-1">
                  CLOUD.
                </span>
              </h1>
            </div>

            {/* Supporting Text */}
            <p className="font-mono text-sm sm:text-base text-text-secondary leading-relaxed max-w-xl">
              Explore AWS. Learn Cloud Technologies. Build Real-World Solutions.
            </p>

            <p className="text-xs sm:text-sm text-text-muted leading-relaxed max-w-lg">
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
                className="btn-secondary"
              >
                <span>Discover Our Community</span>
              </Link>
            </div>

            {/* Tech Capabilities Row */}
            <div className="pt-6 border-t border-white/10 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase text-text-muted mr-2">Core Tech:</span>
              {['Amazon EC2', 'AWS Lambda', 'Amazon Bedrock', 'Cloud Security', 'Serverless'].map((tech) => (
                <span
                  key={tech}
                  className="font-mono text-[11px] text-text-secondary bg-[#1B2230] border border-white/10 px-2.5 py-1"
                >
                  {tech}
                </span>
              ))}
            </div>

          </div>

          {/* Right Presentation Grid Composition (Col 8-12) */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <GeometricDecoration variant="hero" />
          </div>

        </div>

        {/* Hero Bottom Institutional Branding Bar */}
        <div className="mt-16 pt-8 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono text-xs text-text-secondary">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-[#A855F7]" />
            <span className="uppercase tracking-widest text-white font-bold">
              AWS STUDENT BUILDER GROUP
            </span>
            <span className="text-white/20">/</span>
            <span className="uppercase tracking-widest text-text-secondary">
              AMBALIKA INSTITUTE OF MANAGEMENT & TECHNOLOGY
            </span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-[#A855F7] tracking-wider uppercase">
            <span>• CSE Department</span>
            <span>• Lucknow Chapter</span>
          </div>
        </div>

      </div>

    </section>
  );
};

export default HeroSection;
