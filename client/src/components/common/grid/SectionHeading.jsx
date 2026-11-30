import React from 'react';

/**
 * SectionHeading
 * Editorial presentation header with monospace typography, eyebrow badge, and accent line.
 */
export const SectionHeading = ({
  badge,
  title,
  subtitle,
  align = 'left',
  tag,
  className = ''
}) => {
  const alignClass = align === 'center' ? 'text-center items-center' : 'text-left items-start';

  return (
    <div className={`flex flex-col ${alignClass} space-y-3 mb-10 sm:mb-12 ${className}`}>
      
      {/* Top Eyebrow / Badges */}
      <div className="flex flex-wrap items-center gap-2">
        {badge && (
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#A855F7] px-2.5 py-1 bg-[#A855F7]/10 border border-[#A855F7]/30 font-semibold">
            {badge}
          </span>
        )}
        {tag && (
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-700 dark:text-text-secondary px-2 py-0.5 border border-slate-300 dark:border-white/10 bg-white dark:bg-transparent shadow-2xs font-semibold">
            {tag}
          </span>
        )}
      </div>

      {/* Main Editorial Title */}
      <h2 className="font-mono font-bold text-3xl sm:text-4xl lg:text-5xl text-slate-900 dark:text-white tracking-tight leading-tight">
        {title}
      </h2>

      {/* Subtitle / Description */}
      {subtitle && (
        <p className="text-slate-600 dark:text-text-secondary text-sm sm:text-base max-w-2xl font-normal leading-relaxed">
          {subtitle}
        </p>
      )}

      {/* Subtle Divider Line with accent dot */}
      <div className="w-full flex items-center gap-3 pt-2">
        <div className="w-12 h-[2px] bg-[#A855F7]" />
        <div className="w-1.5 h-1.5 bg-[#EC45E8]" />
        <div className="flex-1 h-[1px] bg-slate-200 dark:bg-white/10" />
      </div>

    </div>
  );
};

export default SectionHeading;
