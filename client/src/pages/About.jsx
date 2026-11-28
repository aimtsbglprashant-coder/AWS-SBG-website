import React from 'react';
import { Cloud, Target, Eye, Compass, BookOpen, Building2, CheckCircle2 } from 'lucide-react';

export const About = () => {
  return (
    <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
      
      {/* Page Title */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-block bg-[#B7FF26] text-[#17131F] border-2 border-[#17131F] px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_0px_#17131F]">
          ★ About Our Community
        </div>
        <h1 className="font-display font-black text-4xl sm:text-5xl text-[#17131F]">
          AWS Student Builder Group at AIMT
        </h1>
        <p className="text-gray-700 text-sm sm:text-base font-semibold leading-relaxed">
          An energetic, student-led technical community under the Department of Computer Science & Engineering at Ambalika Institute of Management & Technology (AIMT), Lucknow, UP, India.
        </p>
      </div>

      {/* Main Dual Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Mission */}
        <div className="bg-white border-[3px] border-[#17131F] rounded-2xl p-8 shadow-[6px_6px_0px_0px_#17131F] space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#6325E8] border-2 border-[#17131F] flex items-center justify-center">
            <Target className="w-6 h-6 text-[#B7FF26]" />
          </div>
          <h2 className="font-display font-black text-2xl text-[#17131F]">
            Our Mission
          </h2>
          <p className="text-gray-600 text-sm leading-relaxed font-medium">
            To bridge academic curriculum with real-world industry cloud practices by providing every student at AIMT access to hands-on AWS training, practical deployments, certification pathways, and peer-to-peer technical mentorship.
          </p>
        </div>

        {/* Vision */}
        <div className="bg-white border-[3px] border-[#17131F] rounded-2xl p-8 shadow-[6px_6px_0px_0px_#17131F] space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#B7FF26] border-2 border-[#17131F] flex items-center justify-center">
            <Eye className="w-6 h-6 text-[#17131F]" />
          </div>
          <h2 className="font-display font-black text-2xl text-[#17131F]">
            Our Vision
          </h2>
          <p className="text-gray-600 text-sm leading-relaxed font-medium">
            To cultivate a generation of certified cloud architects, software engineers, and AI innovators who can independently design, deploy, and scale fault-tolerant systems in global cloud environments.
          </p>
        </div>

      </div>

      {/* Learning Philosophy & Student Environment */}
      <div className="bg-[#6325E8] text-white border-[3px] border-[#17131F] rounded-3xl p-8 sm:p-12 shadow-[10px_10px_0px_0px_#17131F] space-y-8">
        <div className="max-w-2xl space-y-3">
          <div className="inline-block bg-[#FFD329] text-[#17131F] px-3 py-1 rounded-md text-xs font-black uppercase border border-black">
            Our Learning Philosophy
          </div>
          <h3 className="font-display font-black text-3xl sm:text-4xl">
            "Learn by Building, Scale by Sharing."
          </h3>
          <p className="text-gray-200 text-sm leading-relaxed">
            We believe that technical expertise cannot be gained through slides alone. Our sessions prioritize live terminal demonstrations, architecture whiteboarding, and deploying actual services on AWS.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white/10 p-4 rounded-xl border border-white/20 space-y-2">
            <span className="text-[#B7FF26] font-display font-black text-2xl">01</span>
            <h4 className="font-bold text-sm">Real Deployments</h4>
            <p className="text-xs text-gray-300">Live EC2 web servers, Lambda functions, and S3 static sites.</p>
          </div>
          <div className="bg-white/10 p-4 rounded-xl border border-white/20 space-y-2">
            <span className="text-[#B7FF26] font-display font-black text-2xl">02</span>
            <h4 className="font-bold text-sm">Industry Experts</h4>
            <p className="text-xs text-gray-300">Sessions by AWS Cloud Support Engineers and Solutions Architects.</p>
          </div>
          <div className="bg-white/10 p-4 rounded-xl border border-white/20 space-y-2">
            <span className="text-[#B7FF26] font-display font-black text-2xl">03</span>
            <h4 className="font-bold text-sm">Certified Credentials</h4>
            <p className="text-xs text-gray-300">E-Certificates distributed via our integrated CertifyHub engine.</p>
          </div>
          <div className="bg-white/10 p-4 rounded-xl border border-white/20 space-y-2">
            <span className="text-[#B7FF26] font-display font-black text-2xl">04</span>
            <h4 className="font-bold text-sm">Collaborative Teams</h4>
            <p className="text-xs text-gray-300">Hackathons, architecture sprints, and student project showcases.</p>
          </div>
        </div>
      </div>

      {/* Institutional Association Notice */}
      <div className="bg-white border-[3px] border-[#17131F] rounded-2xl p-6 sm:p-8 shadow-[6px_6px_0px_0px_#17131F] flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#6325E8]" />
            <span className="font-display font-black text-lg text-[#17131F]">
              Ambalika Institute of Management & Technology (AIMT), Lucknow
            </span>
          </div>
          <p className="text-gray-600 text-xs sm:text-sm font-semibold max-w-2xl">
            AWS Student Builder Group operates with the academic mentorship of the CSE Department at AIMT. We adhere to institutional excellence, student empowerment, and ethical technological exploration.
          </p>
        </div>

        <div className="bg-[#B7FF26] text-[#17131F] px-4 py-2 rounded-xl border-2 border-[#17131F] text-xs font-black uppercase shrink-0 shadow-[2px_2px_0px_0px_#17131F]">
          AIMT CSE Approved
        </div>
      </div>

    </div>
  );
};
