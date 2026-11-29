import React, { useState, useEffect } from 'react';
import { Calendar, Users, Award, CheckCircle2, TrendingUp } from 'lucide-react';
import api from '../../api/axios';

export const StatsSection = () => {
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalRegistrations: 0,
    totalCertificates: 0,
    totalAttendance: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/api/dashboard/public-stats');
        if (res.data?.stats) {
          setStats(res.data.stats);
        }
      } catch (err) {
        console.error('Failed to load public stats:', err);
      }
    };
    fetchStats();
  }, []);

  return (
    <section className="py-14 sm:py-16 bg-[#F8F6F0] border-b-[3px] border-[#17131F] relative overflow-hidden">
      
      {/* Decorative background grid subtle accents */}
      <div className="absolute inset-0 bg-dots opacity-40 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header Tag */}
        <div className="flex items-center justify-between mb-8 pb-3 border-b-2 border-[#17131F]/20">
          <div className="inline-flex items-center gap-2 bg-[#B7FF26] text-[#17131F] border-2 border-[#17131F] px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_#17131F]">
            <TrendingUp className="w-3.5 h-3.5 text-[#6325E8]" />
            <span>Community Metrics & Live Numbers</span>
          </div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500 hidden sm:inline">
            Real-Time AWS SBG Database
          </span>
        </div>

        {/* 4 Clean Neo-Brutalist Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* 1. Hosted Events */}
          <div className="bg-white border-[3px] border-[#17131F] rounded-2xl p-6 text-center shadow-[5px_5px_0px_0px_#17131F] hover:-translate-y-1 hover:shadow-[7px_7px_0px_0px_#17131F] transition-all flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-[#6325E8] border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F] flex items-center justify-center mb-3">
              <Calendar className="w-6 h-6 text-[#B7FF26]" />
            </div>
            <div className="font-display font-black text-4xl sm:text-5xl text-[#17131F] tracking-tight">
              {stats.totalEvents}
            </div>
            <div className="mt-2.5 inline-block px-3 py-0.5 rounded-full bg-[#6325E8]/10 text-[#6325E8] border border-[#6325E8]/30 text-xs font-black uppercase tracking-wider">
              Hosted Events
            </div>
            <p className="text-xs font-semibold text-gray-500 mt-1">
              Hands-on Cloud Quests
            </p>
          </div>

          {/* 2. Event Registrations */}
          <div className="bg-white border-[3px] border-[#17131F] rounded-2xl p-6 text-center shadow-[5px_5px_0px_0px_#17131F] hover:-translate-y-1 hover:shadow-[7px_7px_0px_0px_#17131F] transition-all flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FFD329] border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F] flex items-center justify-center mb-3">
              <Users className="w-6 h-6 text-[#17131F]" />
            </div>
            <div className="font-display font-black text-4xl sm:text-5xl text-[#17131F] tracking-tight">
              {stats.totalRegistrations}
            </div>
            <div className="mt-2.5 inline-block px-3 py-0.5 rounded-full bg-[#FFD329]/20 text-[#17131F] border border-[#FFD329] text-xs font-black uppercase tracking-wider">
              Event Registrations
            </div>
            <p className="text-xs font-semibold text-gray-500 mt-1">
              Meetup-Confirmed Builders
            </p>
          </div>

          {/* 3. Certificates Issued */}
          <div className="bg-white border-[3px] border-[#17131F] rounded-2xl p-6 text-center shadow-[5px_5px_0px_0px_#17131F] hover:-translate-y-1 hover:shadow-[7px_7px_0px_0px_#17131F] transition-all flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-[#B7FF26] border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F] flex items-center justify-center mb-3">
              <Award className="w-6 h-6 text-[#17131F]" />
            </div>
            <div className="font-display font-black text-4xl sm:text-5xl text-[#17131F] tracking-tight">
              {stats.totalCertificates}
            </div>
            <div className="mt-2.5 inline-block px-3 py-0.5 rounded-full bg-[#B7FF26]/30 text-[#17131F] border border-[#17131F] text-xs font-black uppercase tracking-wider">
              Certificates Issued
            </div>
            <p className="text-xs font-semibold text-gray-500 mt-1">
              Stored on MongoDB GridFS
            </p>
          </div>

          {/* 4. Verified Attendance */}
          <div className="bg-white border-[3px] border-[#17131F] rounded-2xl p-6 text-center shadow-[5px_5px_0px_0px_#17131F] hover:-translate-y-1 hover:shadow-[7px_7px_0px_0px_#17131F] transition-all flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-[#6325E8] border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F] flex items-center justify-center mb-3">
              <CheckCircle2 className="w-6 h-6 text-[#B7FF26]" />
            </div>
            <div className="font-display font-black text-4xl sm:text-5xl text-[#17131F] tracking-tight">
              {stats.totalAttendance}
            </div>
            <div className="mt-2.5 inline-block px-3 py-0.5 rounded-full bg-[#6325E8]/10 text-[#6325E8] border border-[#6325E8]/30 text-xs font-black uppercase tracking-wider">
              Verified Attendance
            </div>
            <p className="text-xs font-semibold text-gray-500 mt-1">
              Scanned via Event QR
            </p>
          </div>

        </div>

      </div>
    </section>
  );
};

export default StatsSection;
