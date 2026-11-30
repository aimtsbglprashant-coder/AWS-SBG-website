import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export const ThemeToggle = ({ className = '', showLabel = false }) => {
  const { theme, isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`relative inline-flex items-center justify-center gap-2 px-2.5 py-1.5 font-mono text-xs uppercase tracking-wider transition-all select-none focus:outline-none border ${
        isDark
          ? 'bg-[#1B2230] hover:bg-[#242D40] text-text-secondary hover:text-white border-white/15 hover:border-[#FF9900]/50'
          : 'bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border-slate-300 hover:border-[#A855F7]/50 shadow-sm'
      } ${className}`}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      {/* Icon with smooth rotate transition */}
      <span className="relative flex items-center justify-center shrink-0">
        {isDark ? (
          <Sun className="w-3.5 h-3.5 text-[#FF9900] transition-transform duration-200 group-hover:rotate-45" />
        ) : (
          <Moon className="w-3.5 h-3.5 text-[#A855F7] transition-transform duration-200" />
        )}
      </span>

      {showLabel && (
        <span className="font-semibold text-[11px]">
          {isDark ? 'LIGHT' : 'DARK'}
        </span>
      )}

      {/* Subtle indicator dot */}
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          isDark ? 'bg-[#FF9900]' : 'bg-[#A855F7]'
        }`}
      />
    </button>
  );
};

export default ThemeToggle;
