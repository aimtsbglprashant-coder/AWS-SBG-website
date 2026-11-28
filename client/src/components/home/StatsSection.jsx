import React, { useState, useEffect } from 'react';
import { Calendar, Users, Award, CheckCircle2 } from 'lucide-react';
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
    <section className="py-16 bg-[#17131F] text-white border-b-[3px] border-[#17131F] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
          
          <div className="bg-[#241E30] border-2 border-white/20 rounded-2xl p-6 shadow-[4px_4px_0px_0px_#B7FF26]">
            <div className="w-10 h-10 rounded-xl bg-[#6325E8] border border-white mx-auto flex items-center justify-center mb-3">
              <Calendar className="w-5 h-5 text-[#B7FF26]" />
            </div>
            <div className="font-display font-black text-3xl sm:text-5xl text-[#B7FF26]">
              {stats.totalEvents}
            </div>
            <div className="text-[11px] font-black tracking-wider uppercase text-gray-300 mt-2">
              Hosted Events
            </div>
            <p className="text-[10px] text-gray-400 mt-0.5">Hands-on Cloud Quests</p>
          </div>

          <div className="bg-[#241E30] border-2 border-white/20 rounded-2xl p-6 shadow-[4px_4px_0px_0px_#FFD329]">
            <div className="w-10 h-10 rounded-xl bg-[#FFD329] border border-white mx-auto flex items-center justify-center mb-3">
              <Users className="w-5 h-5 text-[#17131F]" />
            </div>
            <div className="font-display font-black text-3xl sm:text-5xl text-[#FFD329]">
              {stats.totalRegistrations}
            </div>
            <div className="text-[11px] font-black tracking-wider uppercase text-gray-300 mt-2">
              Event Registrations
            </div>
            <p className="text-[10px] text-gray-400 mt-0.5">Meetup-Confirmed Builders</p>
          </div>

          <div className="bg-[#241E30] border-2 border-white/20 rounded-2xl p-6 shadow-[4px_4px_0px_0px_#6325E8]">
            <div className="w-10 h-10 rounded-xl bg-[#6325E8] border border-white mx-auto flex items-center justify-center mb-3">
              <Award className="w-5 h-5 text-white" />
            </div>
            <div className="font-display font-black text-3xl sm:text-5xl text-white">
              {stats.totalCertificates}
            </div>
            <div className="text-[11px] font-black tracking-wider uppercase text-gray-300 mt-2">
              Certificates Issued
            </div>
            <p className="text-[10px] text-gray-400 mt-0.5">Stored on MongoDB GridFS</p>
          </div>

          <div className="bg-[#241E30] border-2 border-white/20 rounded-2xl p-6 shadow-[4px_4px_0px_0px_#B7FF26]">
            <div className="w-10 h-10 rounded-xl bg-[#B7FF26] border border-white mx-auto flex items-center justify-center mb-3">
              <CheckCircle2 className="w-5 h-5 text-[#17131F]" />
            </div>
            <div className="font-display font-black text-3xl sm:text-5xl text-[#B7FF26]">
              {stats.totalAttendance}
            </div>
            <div className="text-[11px] font-black tracking-wider uppercase text-gray-300 mt-2">
              Verified Attendance
            </div>
            <p className="text-[10px] text-gray-400 mt-0.5">Scanned via Event QR</p>
          </div>

        </div>
      </div>
    </section>
  );
};
