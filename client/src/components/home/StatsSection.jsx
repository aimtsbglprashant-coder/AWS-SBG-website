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

  const statItems = [
    {
      label: 'Hosted Events',
      value: stats.totalEvents,
      desc: 'Hands-on Cloud Quests',
      accent: '#A855F7',
      code: '01'
    },
    {
      label: 'Event Registrations',
      value: stats.totalRegistrations,
      desc: 'Meetup-Confirmed Builders',
      accent: '#EC45E8',
      code: '02'
    },
    {
      label: 'Certificates Issued',
      value: stats.totalCertificates,
      desc: 'Verified via MongoDB GridFS',
      accent: '#FF9800',
      code: '03'
    },
    {
      label: 'Verified Attendance',
      value: stats.totalAttendance,
      desc: 'Scanned via Event QR',
      accent: '#A855F7',
      code: '04'
    }
  ];

  return (
    <section className="py-14 sm:py-16 bg-[#F1F5F9] dark:bg-[#11151D] border-b border-slate-200 dark:border-white/15 relative transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Eyebrow */}
        <div className="flex items-center justify-between pb-6 mb-8 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-[#A855F7]" />
            <span className="font-mono text-xs uppercase tracking-widest text-slate-900 dark:text-white font-bold">
              Community Metrics
            </span>
          </div>
          <span className="font-mono text-[11px] text-slate-500 dark:text-text-secondary uppercase font-medium">
            Live Database Telemetry
          </span>
        </div>

        {/* 4 Geometric Metric Cells */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statItems.map((item) => (
            <div
              key={item.label}
              className="bg-white dark:bg-[#1B2230] border border-slate-200 dark:border-white/15 p-6 relative overflow-hidden group hover:border-[#A855F7]/50 dark:hover:border-white/30 shadow-xs hover:shadow-md transition-all"
            >
              {/* Top Accent Bar */}
              <div
                className="absolute top-0 left-0 right-0 h-[2px]"
                style={{ backgroundColor: item.accent }}
              />

              <div className="flex items-start justify-between mb-4">
                <span className="font-mono text-[10px] text-slate-500 dark:text-text-secondary tracking-widest uppercase font-semibold">
                  METRIC {item.code}
                </span>
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: item.accent }}
                />
              </div>

              {/* Monospace Value */}
              <div className="font-mono font-bold text-4xl sm:text-5xl text-slate-900 dark:text-white tracking-tight">
                {item.value}
              </div>

              {/* Title & Desc */}
              <div className="mt-3 space-y-1">
                <h4 className="font-mono text-xs uppercase font-bold text-slate-900 dark:text-white tracking-wider">
                  {item.label}
                </h4>
                <p className="text-xs text-slate-600 dark:text-text-secondary font-normal">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};

export default StatsSection;
