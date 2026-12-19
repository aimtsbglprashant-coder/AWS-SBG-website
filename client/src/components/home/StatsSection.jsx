import React, { useState, useEffect, useRef } from 'react';
import api from '../../api/axios';

const COUNT_DURATION_MS = 1200;

const AnimatedCounter = ({ target, active }) => {
  const numericTarget = Math.max(0, Number(target) || 0);
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!active) {
      setDisplayValue(0);
      return;
    }

    if (numericTarget === 0) {
      setDisplayValue(0);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setDisplayValue(numericTarget);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / COUNT_DURATION_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * numericTarget);
      setDisplayValue(current);

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplayValue(numericTarget);
      }
    };

    setDisplayValue(0);
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [numericTarget, active]);

  return <>{displayValue}</>;
};

export const StatsSection = ({ initialStats }) => {
  const sectionRef = useRef(null);
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const [stats, setStats] = useState(
    initialStats || {
      totalEvents: 0,
      totalRegistrations: 0,
      totalCertificates: 0,
      totalAttendance: 0
    }
  );

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === 'undefined') {
      setHasEnteredView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEnteredView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (initialStats !== undefined) {
      setStats(initialStats);
      return;
    }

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
  }, [initialStats]);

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
    <section
      ref={sectionRef}
      className="py-14 sm:py-16 bg-[#F1F5F9] dark:bg-[#11151D] border-b border-slate-200 dark:border-white/15 relative transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Eyebrow */}
        <div className="flex items-center justify-between pb-6 mb-8 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-[#A855F7]" />
            <span className="font-sans text-xs text-slate-900 dark:text-white font-semibold">
              Community metrics
            </span>
          </div>
          <span className="font-sans text-xs text-slate-600 dark:text-text-secondary font-medium">
            Live database telemetry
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
                <span className="font-sans text-xs text-slate-500 dark:text-text-muted font-medium">
                  Metric {item.code}
                </span>
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: item.accent }}
                />
              </div>

              {/* Display Value */}
              <div className="font-display font-bold text-4xl sm:text-5xl text-slate-900 dark:text-white tracking-tight tabular-nums">
                <AnimatedCounter target={item.value} active={hasEnteredView} />
              </div>

              {/* Title & Desc */}
              <div className="mt-3 space-y-1">
                <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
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
