import React from 'react';
import { GridBlock } from './GridBlock';

/**
 * GeometricDecoration
 * Recreates the signature AWS presentation geometric art composition
 * with thin grid cells, oversized purple square, magenta accent, and negative space.
 */
export const GeometricDecoration = ({ className = '', variant = 'hero' }) => {
  if (variant === 'compact') {
    return (
      <div className={`relative flex items-center gap-2 ${className}`}>
        <GridBlock color="purple" size="sm" />
        <GridBlock color="magenta" size="xs" />
        <GridBlock color="wireframe" size="sm" />
      </div>
    );
  }

  if (variant === 'split') {
    return (
      <div className={`grid grid-cols-3 gap-3 max-w-[280px] ${className}`}>
        <div className="col-span-2 row-span-2 aspect-square bg-[#A855F7] border border-white/20 p-4 flex flex-col justify-between">
          <span className="font-mono text-[10px] tracking-widest text-white/80 uppercase">AWS SBG</span>
          <span className="font-mono text-2xl font-bold text-white tracking-tight">AIMT</span>
        </div>
        <div className="aspect-square bg-[#1B2230] border border-white/15" />
        <div className="aspect-square bg-[#EC45E8]" />
        <div className="aspect-square bg-[#11151D] border border-white/10" />
        <div className="aspect-square bg-[#FF9800]" />
        <div className="aspect-square border border-white/20 bg-white/[0.02]" />
      </div>
    );
  }

  // Hero default composition
  return (
    <div className={`relative select-none ${className}`}>
      {/* 4x4 Geometric Matrix */}
      <div className="grid grid-cols-4 gap-3 sm:gap-4 max-w-[420px] sm:max-w-[480px] mx-auto">
        
        {/* Large Purple Block (2x2) */}
        <div className="col-span-2 row-span-2 aspect-square bg-[#A855F7] p-5 sm:p-6 flex flex-col justify-between relative group overflow-hidden border border-white/20 shadow-glow-purple">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-widest text-white/80 font-bold">
              BUILDER GROUP
            </span>
            <div className="w-2.5 h-2.5 bg-white rounded-full animate-ping" />
          </div>
          <div>
            <div className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-white uppercase">
              AWS.AIMT
            </div>
            <p className="text-[10px] sm:text-xs text-white/80 font-mono tracking-wider mt-1 uppercase">
              Cloud Chapter • Lucknow
            </p>
          </div>
        </div>

        {/* Top Right Cell 1: Magenta Accent */}
        <div className="aspect-square bg-[#EC45E8] flex items-center justify-center border border-white/10 shadow-glow-magenta/30">
          <span className="font-mono text-xs font-bold text-white tracking-widest">01</span>
        </div>

        {/* Top Right Cell 2: Wireframe Grid */}
        <div className="aspect-square border border-white/20 bg-white/[0.02] flex items-center justify-center">
          <div className="w-3 h-3 border-r border-b border-white/40" />
        </div>

        {/* Row 2 Cell 1: Dark Navy Accent */}
        <div className="aspect-square bg-[#1B2230] border border-white/15 flex items-center justify-center">
          <span className="font-mono text-[10px] text-text-secondary uppercase tracking-widest">AIMT</span>
        </div>

        {/* Row 2 Cell 2: Orange Block */}
        <div className="aspect-square bg-[#FF9800] flex items-center justify-center border border-white/10 shadow-glow-orange/30">
          <span className="font-mono text-xs font-bold text-black tracking-widest">★</span>
        </div>

        {/* Bottom Row - Wide Wireframe & Solid block */}
        <div className="col-span-2 aspect-[2/1] bg-[#11151D] border border-white/15 p-4 flex items-center justify-between">
          <div className="space-y-0.5">
            <div className="font-mono text-[10px] text-text-secondary uppercase tracking-wider">Department</div>
            <div className="font-mono text-xs text-white font-bold uppercase">Computer Science</div>
          </div>
          <div className="w-6 h-6 rounded bg-[#A855F7]/20 border border-[#A855F7]/40 flex items-center justify-center">
            <div className="w-2 h-2 bg-[#A855F7]" />
          </div>
        </div>

        <div className="aspect-square bg-[#A855F7]/20 border border-[#A855F7]/50 flex items-center justify-center">
          <div className="w-4 h-4 bg-[#A855F7]" />
        </div>

        <div className="aspect-square border border-white/15 bg-white/[0.03] flex items-center justify-center">
          <span className="font-mono text-[10px] text-white/50">+</span>
        </div>

      </div>
    </div>
  );
};

export default GeometricDecoration;
