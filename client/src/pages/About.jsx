import React from 'react';
import { Link } from 'react-router-dom';
import { Target, Eye, Building2, ArrowRight, Check } from 'lucide-react';
import { SectionHeading } from '../components/common/grid/SectionHeading';

export const About = () => {
  return (
    <div className="bg-grid-subtle">
      <div className="py-10 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
      
      {/* SECTION 1: Editorial Intro Header */}
      <section className="border-b border-white/15 pb-12 sm:pb-14">
        <div className="max-w-4xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/[0.04] border border-white/20">
            <span className="w-2 h-2 bg-[#A855F7]" />
            <span className="font-sans text-xs font-semibold text-text-secondary">
              Chapter overview & mission
            </span>
          </div>

          <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl text-white tracking-tight leading-[1.08]">
            About AWS <br className="hidden sm:inline" />
            <span className="text-[#A855F7]">Student Builder Group.</span>
          </h1>

          <p className="font-sans text-base sm:text-lg text-text-secondary leading-relaxed max-w-3xl">
            An energetic, student-led technical community under the Department of Computer Science & Engineering at Ambalika Institute of Management & Technology (AIMT), Lucknow.
          </p>

          <p className="text-sm sm:text-base text-text-muted leading-relaxed max-w-3xl">
            We provide structured, practical cloud computing pathways where university builders learn AWS architectures by deploying live systems, building GenAI solutions, and preparing for AWS Industry Certifications.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link to="/events" className="btn-primary">
              <span>View active sessions</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/team" className="btn-secondary">
              <span>Meet chapter leaders</span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 2: Mission & Vision Cards */}
      <section className="space-y-8">
        <SectionHeading
          badge="Strategic purpose"
          title="Mission & vision."
          subtitle="Building practical competence, accelerating peer collaboration, and democratizing cloud access."
          tag="Core principles"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Mission Card */}
          <div className="bg-[#1B2230] border border-white/15 p-8 relative overflow-hidden group hover:border-[#A855F7]/40 transition-all">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#A855F7]" />
            
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
              <span className="font-sans text-xs font-bold text-[#A855F7]">
                Directive 01
              </span>
              <Target className="w-5 h-5 text-text-muted group-hover:text-[#A855F7] transition-colors" />
            </div>

            <h3 className="font-display font-bold text-2xl text-white tracking-tight mb-3">
              Our mission
            </h3>
            
            <p className="text-text-secondary text-sm leading-relaxed font-normal">
              To bridge academic computer science curriculum with production industry cloud engineering by equipping every student at AIMT with hands-on AWS laboratory training, live terminal deployments, automated CI/CD workflows, and peer-to-peer technical mentorship.
            </p>

            <div className="mt-6 pt-4 border-t border-white/5 flex items-center gap-2 font-sans text-xs text-text-muted">
              <Check className="w-3.5 h-3.5 text-[#A855F7]" />
              <span>Real deployments over theory</span>
            </div>
          </div>

          {/* Vision Card */}
          <div className="bg-[#1B2230] border border-white/15 p-8 relative overflow-hidden group hover:border-[#EC45E8]/40 transition-all">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#EC45E8]" />
            
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
              <span className="font-sans text-xs font-bold text-[#EC45E8]">
                Directive 02
              </span>
              <Eye className="w-5 h-5 text-text-muted group-hover:text-[#EC45E8] transition-colors" />
            </div>

            <h3 className="font-display font-bold text-2xl text-white tracking-tight mb-3">
              Our vision
            </h3>
            
            <p className="text-text-secondary text-sm leading-relaxed font-normal">
              To cultivate a cohort of certified cloud solutions architects, DevOps engineers, and AI innovators capable of designing, securing, and scaling resilient cloud infrastructure across international enterprise systems.
            </p>

            <div className="mt-6 pt-4 border-t border-white/5 flex items-center gap-2 font-sans text-xs text-text-muted">
              <Check className="w-3.5 h-3.5 text-[#EC45E8]" />
              <span>Industry-ready builders</span>
            </div>
          </div>

        </div>
      </section>

      {/* SECTION 3: Learning Pillars (Grid Presentation Matrix) */}
      <section className="bg-[#11151D] border border-white/15 p-8 sm:p-12 space-y-8">
        <div className="max-w-2xl space-y-3">
          <div className="font-sans text-xs text-[#A855F7] font-bold">
            Guiding philosophy
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
            "Learn by building, scale by sharing."
          </h2>
          <p className="text-text-secondary text-sm leading-relaxed font-normal">
            Real software mastery cannot be achieved through passive slide viewing. Our workshops prioritize active terminal sessions, infrastructure whiteboarding, and deploying live production services on AWS.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-white/10">
          <div className="bg-[#1B2230] p-5 border border-white/10 space-y-2">
            <span className="font-sans text-xs text-[#A855F7] font-bold">Pillar 01</span>
            <h4 className="font-display text-sm font-bold text-white">Live deployments</h4>
            <p className="text-xs text-text-secondary">EC2 web clusters, Lambda serverless APIs, and DynamoDB data tiers.</p>
          </div>

          <div className="bg-[#1B2230] p-5 border border-white/10 space-y-2">
            <span className="font-sans text-xs text-[#EC45E8] font-bold">Pillar 02</span>
            <h4 className="font-display text-sm font-bold text-white">Expert mentorship</h4>
            <p className="text-xs text-text-secondary">Direct masterclasses led by certified AWS Solutions Architects and alumni.</p>
          </div>

          <div className="bg-[#1B2230] p-5 border border-white/10 space-y-2">
            <span className="font-sans text-xs text-[#FF9800] font-bold">Pillar 03</span>
            <h4 className="font-display text-sm font-bold text-white">Verified credentialing</h4>
            <p className="text-xs text-text-secondary">Cryptographically verified e-certificates issued via CertifyHub on MongoDB GridFS.</p>
          </div>

          <div className="bg-[#1B2230] p-5 border border-white/10 space-y-2">
            <span className="font-sans text-xs text-[#A855F7] font-bold">Pillar 04</span>
            <h4 className="font-display text-sm font-bold text-white">Cross-discipline teams</h4>
            <p className="text-xs text-text-secondary">Collaborative hackathons, architecture reviews, and student builder projects.</p>
          </div>
        </div>
      </section>

      {/* SECTION 4: Institutional Affiliation Banner */}
      <section className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#A855F7]" />
            <span className="font-display font-bold text-base text-white tracking-tight">
              Ambalika Institute of Management & Technology (AIMT), Lucknow
            </span>
          </div>
          <p className="text-text-secondary text-sm font-normal max-w-2xl">
            Operating under the direct academic mentorship and governance of the Department of Computer Science & Engineering, AIMT. Committed to engineering rigor, student leadership, and industry alignment.
          </p>
        </div>

        <Link
          to="/team"
          className="btn-secondary text-xs shrink-0 whitespace-nowrap"
        >
          <span>Meet governing mentors</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#A855F7]" />
        </Link>
      </section>

      </div>
    </div>
  );
};

export default About;
