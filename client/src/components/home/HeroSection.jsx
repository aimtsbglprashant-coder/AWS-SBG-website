import React from 'react';
import { Link } from 'react-router-dom';
import { Cloud, Sparkles, ArrowRight, Award, Terminal, Cpu, ShieldCheck, Database, Calendar } from 'lucide-react';

export const HeroSection = () => {
  return (
    <section className="relative overflow-hidden pt-8 pb-16 lg:pt-14 lg:pb-24 border-b-[3px] border-[#17131F]">
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Hero Content */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Badges Row - Clean, responsive, non-overlapping */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Institution Badge */}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#6325E8] text-white border-2 border-[#17131F] shadow-[3px_3px_0px_0px_#17131F]">
                <Cloud className="w-4 h-4 text-[#B7FF26]" />
                <span className="text-xs font-black tracking-wider uppercase">
                  AWS Student Builder Group • AIMT Lucknow
                </span>
              </div>

              {/* Cohort Milestone Sticker */}
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFD329] text-[#17131F] border-2 border-[#17131F] shadow-[3px_3px_0px_0px_#17131F] -rotate-1 font-black text-xs uppercase tracking-wider">
                <span>★</span>
                <span>100+ Learners Cohort</span>
              </div>
            </div>

            {/* Oversized Bold Headline */}
            <h1 className="font-display font-extrabold text-4xl sm:text-6xl lg:text-7xl text-[#17131F] tracking-tight leading-[1.04]">
              BUILD YOUR <br />
              <span className="bg-[#6325E8] text-white px-3 py-1 rounded-2xl border-[3px] border-[#17131F] shadow-[5px_5px_0px_0px_#17131F] inline-block -rotate-1">
                FUTURE
              </span> IN THE <br />
              <span className="bg-[#B7FF26] text-[#17131F] px-3 py-1 rounded-2xl border-[3px] border-[#17131F] shadow-[5px_5px_0px_0px_#17131F] inline-block rotate-1">
                CLOUD.
              </span>
            </h1>

            {/* Subtext */}
            <p className="text-base sm:text-lg text-gray-700 font-semibold max-w-xl leading-relaxed">
              Learn AWS. Explore Cloud Technologies. Build Real-World Solutions. Grow Together with the student builder community at Ambalika Institute of Management & Technology.
            </p>

            {/* Action CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/events"
                className="btn-brutal-purple px-6 py-3.5 rounded-2xl text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2"
              >
                <span>Explore Events</span>
                <ArrowRight className="w-4 h-4 text-[#B7FF26]" />
              </Link>
              <Link
                to="/certifications"
                className="btn-brutal-lime px-6 py-3.5 rounded-2xl text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2"
              >
                <Award className="w-4 h-4 text-[#17131F]" />
                <span>Get Certificates (CertifyHub)</span>
              </Link>
            </div>

            {/* Tech Badges Row */}
            <div className="pt-4 flex flex-wrap items-center gap-2 text-xs font-black">
              <span className="px-3 py-1 bg-white border-2 border-[#17131F] rounded-lg shadow-[2px_2px_0px_0px_#17131F]">
                Amazon EC2
              </span>
              <span className="px-3 py-1 bg-white border-2 border-[#17131F] rounded-lg shadow-[2px_2px_0px_0px_#17131F]">
                AWS Lambda
              </span>
              <span className="px-3 py-1 bg-[#FFD329] border-2 border-[#17131F] rounded-lg shadow-[2px_2px_0px_0px_#17131F]">
                Amazon Bedrock
              </span>
              <span className="px-3 py-1 bg-white border-2 border-[#17131F] rounded-lg shadow-[2px_2px_0px_0px_#17131F]">
                Amazon S3 & RDS
              </span>
            </div>

          </div>

          {/* Right Hero Poster Card */}
          <div className="lg:col-span-5">
            <div className="bg-white border-[3px] border-[#17131F] rounded-3xl p-6 sm:p-7 shadow-[8px_8px_0px_0px_#17131F] relative rotate-1 hover:rotate-0 transition-transform">
              
              {/* Card Header Strip */}
              <div className="flex items-center justify-between border-b-2 border-[#17131F] pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#D32F2F] border border-black" />
                  <div className="w-3 h-3 rounded-full bg-[#FFD329] border border-black" />
                  <div className="w-3 h-3 rounded-full bg-[#B7FF26] border border-black" />
                </div>
                <div className="flex items-center gap-1.5 bg-[#B7FF26] text-[#17131F] text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-[#17131F] shadow-[2px_2px_0px_0px_#17131F]">
                  <Sparkles className="w-3 h-3 text-[#6325E8]" />
                  <span>AIMT CSE DEPT</span>
                </div>
              </div>

              {/* Event Showcase: Cloud Quest */}
              <div className="space-y-4">
                <div className="bg-[#6325E8] text-white p-4 rounded-2xl border-2 border-[#17131F] shadow-[3px_3px_0px_0px_#17131F]">
                  <span className="text-[10px] font-black uppercase bg-[#B7FF26] text-[#17131F] px-2 py-0.5 rounded border border-[#17131F]">
                    Featured Past Milestone
                  </span>
                  <h3 className="font-display font-black text-xl text-white mt-2 leading-tight">
                    Cloud Quest – The First Step into AWS
                  </h3>
                  <p className="text-xs text-gray-200 mt-1">
                    Special session by <strong>Jaineet Deora</strong> (Cloud Support Engineer, AWS) on foundational cloud architectures.
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs font-bold pt-2 border-t border-white/20">
                    <span>Date: 26 Nov 2026</span>
                    <span className="text-[#B7FF26]">Completed ★</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#FFFEFA] border-2 border-[#17131F] p-3 rounded-xl shadow-[2px_2px_0px_0px_#17131F]">
                    <span className="text-[10px] font-bold text-gray-500 uppercase block">Registered Users</span>
                    <span className="font-display font-black text-xl text-[#17131F]">100+</span>
                  </div>
                  <div className="bg-[#FFFEFA] border-2 border-[#17131F] p-3 rounded-xl shadow-[2px_2px_0px_0px_#17131F]">
                    <span className="text-[10px] font-bold text-gray-500 uppercase block">E-Certificates</span>
                    <span className="font-display font-black text-xl text-[#6325E8]">GridFS Verified</span>
                  </div>
                </div>

                <Link
                  to="/events/cloud-quest-the-first-step-into-aws"
                  className="w-full btn-brutal-yellow py-3 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
                >
                  View Cloud Quest Highlights
                  <ArrowRight className="w-3.5 h-3.5 text-[#17131F]" />
                </Link>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
