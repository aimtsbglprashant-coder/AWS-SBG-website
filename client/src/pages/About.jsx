import React from 'react';
import { Link } from 'react-router-dom';
import { Target, Eye, Building2, Terminal, ArrowRight, ShieldCheck, Check } from 'lucide-react';
import { GeometricDecoration } from '../components/common/grid/GeometricDecoration';
import { SectionHeading } from '../components/common/grid/SectionHeading';

export const About = () => {
  return (
    <div className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20 bg-grid-subtle">
      
      {/* SECTION 1: Asymmetric Split Hero Section (Inspired by Reference Image 2) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center border-b border-white/15 pb-16">
        
        {/* Left Editorial Content */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/[0.04] border border-white/20">
            <span className="w-2 h-2 bg-[#A855F7]" />
            <span className="font-mono text-xs uppercase tracking-widest text-[#B8C0CC]">
              CHAPTER OVERVIEW & MISSION
            </span>
          </div>

          <h1 className="font-mono font-bold text-4xl sm:text-5xl lg:text-6xl text-white tracking-tight leading-[1.1] uppercase">
            ABOUT AWS <br />
            <span className="text-[#A855F7]">STUDENT BUILDER</span> <br />
            GROUP.
          </h1>

          <p className="font-mono text-sm sm:text-base text-text-secondary leading-relaxed max-w-xl">
            An energetic, student-led technical community under the Department of Computer Science & Engineering at Ambalika Institute of Management & Technology (AIMT), Lucknow.
          </p>

          <p className="text-xs sm:text-sm text-text-muted leading-relaxed max-w-lg">
            We provide structured, practical cloud computing pathways where university builders learn AWS architectures by deploying live systems, building GenAI solutions, and preparing for AWS Industry Certifications.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link to="/events" className="btn-primary">
              <span>View Active Sessions</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/team" className="btn-secondary">
              <span>Meet Chapter Leaders</span>
            </Link>
          </div>
        </div>

        {/* Right CSS Geometric Grid with AWS Branding */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <GeometricDecoration variant="split" />
        </div>

      </section>

      {/* SECTION 2: Mission & Vision Cards */}
      <section className="space-y-8">
        <SectionHeading
          badge="Strategic Purpose"
          title="MISSION & VISION."
          subtitle="Building practical competence, accelerating peer collaboration, and democratizing cloud access."
          tag="Core Principles"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Mission Card */}
          <div className="bg-[#1B2230] border border-white/15 p-8 relative overflow-hidden group hover:border-[#A855F7]/40 transition-all">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#A855F7]" />
            
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#A855F7]">
                Directive 01
              </span>
              <Target className="w-5 h-5 text-white/50 group-hover:text-[#A855F7] transition-colors" />
            </div>

            <h3 className="font-mono font-bold text-2xl text-white uppercase tracking-tight mb-3">
              Our Mission
            </h3>
            
            <p className="text-text-secondary text-xs sm:text-sm leading-relaxed font-normal">
              To bridge academic computer science curriculum with production industry cloud engineering by equipping every student at AIMT with hands-on AWS laboratory training, live terminal deployments, automated CI/CD workflows, and peer-to-peer technical mentorship.
            </p>

            <div className="mt-6 pt-4 border-t border-white/5 flex items-center gap-2 font-mono text-[11px] text-text-muted">
              <Check className="w-3.5 h-3.5 text-[#A855F7]" />
              <span>Real Deployments over Theory</span>
            </div>
          </div>

          {/* Vision Card */}
          <div className="bg-[#1B2230] border border-white/15 p-8 relative overflow-hidden group hover:border-[#EC45E8]/40 transition-all">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#EC45E8]" />
            
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#EC45E8]">
                Directive 02
              </span>
              <Eye className="w-5 h-5 text-white/50 group-hover:text-[#EC45E8] transition-colors" />
            </div>

            <h3 className="font-mono font-bold text-2xl text-white uppercase tracking-tight mb-3">
              Our Vision
            </h3>
            
            <p className="text-text-secondary text-xs sm:text-sm leading-relaxed font-normal">
              To cultivate a cohort of certified cloud solutions architects, DevOps engineers, and AI innovators capable of designing, securing, and scaling resilient cloud infrastructure across international enterprise systems.
            </p>

            <div className="mt-6 pt-4 border-t border-white/5 flex items-center gap-2 font-mono text-[11px] text-text-muted">
              <Check className="w-3.5 h-3.5 text-[#EC45E8]" />
              <span>Industry-Ready Builders</span>
            </div>
          </div>

        </div>
      </section>

      {/* SECTION 3: Learning Pillars (Grid Presentation Matrix) */}
      <section className="bg-[#11151D] border border-white/15 p-8 sm:p-12 space-y-8">
        <div className="max-w-2xl space-y-3">
          <div className="font-mono text-xs text-[#A855F7] uppercase tracking-widest font-bold">
            Guiding Philosophy
          </div>
          <h2 className="font-mono font-bold text-2xl sm:text-3xl text-white uppercase tracking-tight">
            "LEARN BY BUILDING, SCALE BY SHARING."
          </h2>
          <p className="text-text-secondary text-xs sm:text-sm leading-relaxed font-normal">
            Real software mastery cannot be achieved through passive slide viewing. Our workshops prioritize active terminal sessions, infrastructure whiteboarding, and deploying live production services on AWS.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-white/10">
          <div className="bg-[#1B2230] p-5 border border-white/10 space-y-2">
            <span className="font-mono text-xs text-[#A855F7] font-bold">PILLAR 01</span>
            <h4 className="font-mono text-sm font-bold text-white uppercase">Live Deployments</h4>
            <p className="text-xs text-text-secondary">EC2 web clusters, Lambda serverless APIs, and DynamoDB data tiers.</p>
          </div>

          <div className="bg-[#1B2230] p-5 border border-white/10 space-y-2">
            <span className="font-mono text-xs text-[#EC45E8] font-bold">PILLAR 02</span>
            <h4 className="font-mono text-sm font-bold text-white uppercase">Expert Mentorship</h4>
            <p className="text-xs text-text-secondary">Direct masterclasses led by certified AWS Solutions Architects and alumni.</p>
          </div>

          <div className="bg-[#1B2230] p-5 border border-white/10 space-y-2">
            <span className="font-mono text-xs text-[#FF9800] font-bold">PILLAR 03</span>
            <h4 className="font-mono text-sm font-bold text-white uppercase">Verified Credentialing</h4>
            <p className="text-xs text-text-secondary">Cryptographically verified e-certificates issued via CertifyHub on MongoDB GridFS.</p>
          </div>

          <div className="bg-[#1B2230] p-5 border border-white/10 space-y-2">
            <span className="font-mono text-xs text-[#A855F7] font-bold">PILLAR 04</span>
            <h4 className="font-mono text-sm font-bold text-white uppercase">Cross-Discipline Teams</h4>
            <p className="text-xs text-text-secondary">Collaborative hackathons, architecture reviews, and student builder projects.</p>
          </div>
        </div>
      </section>

      {/* SECTION 4: Institutional Affiliation Banner */}
      <section className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#A855F7]" />
            <span className="font-mono font-bold text-base text-white uppercase tracking-tight">
              Ambalika Institute of Management & Technology (AIMT), Lucknow
            </span>
          </div>
          <p className="text-text-secondary text-xs sm:text-sm font-normal max-w-2xl">
            Operating under the direct academic mentorship and governance of the Department of Computer Science & Engineering, AIMT. Committed to engineering rigor, student leadership, and industry alignment.
          </p>
        </div>

        <Link
          to="/team"
          className="btn-secondary text-xs shrink-0 whitespace-nowrap"
        >
          <span>Meet Governing Mentors</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#A855F7]" />
        </Link>
      </section>

    </div>
  );
};

export default About;
