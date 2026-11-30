import React from 'react';

/**
 * GridBlock
 * Geometric square/rectangle block reflecting AWS presentation slides.
 */
export const GridBlock = ({
  color = 'purple',
  size = 'md',
  className = '',
  children
}) => {
  const colorStyles = {
    purple: 'bg-[#A855F7] text-white shadow-glow-purple/40',
    magenta: 'bg-[#EC45E8] text-white shadow-glow-magenta/40',
    orange: 'bg-[#FF9800] text-black shadow-glow-orange/40',
    dark: 'bg-[#1B2230] text-white border border-white/15',
    wireframe: 'border border-white/20 bg-white/[0.02]',
    wireframePurple: 'border border-[#A855F7]/40 bg-[#A855F7]/[0.05]',
  };

  const sizeStyles = {
    xs: 'w-4 h-4',
    sm: 'w-8 h-8',
    md: 'w-14 h-14 sm:w-16 sm:h-16',
    lg: 'w-24 h-24 sm:w-28 sm:h-28',
    xl: 'w-36 h-36 sm:w-44 sm:h-44',
    full: 'w-full h-full',
  };

  return (
    <div
      className={`shrink-0 flex items-center justify-center select-none transition-all duration-300 ${colorStyles[color] || colorStyles.purple} ${sizeStyles[size] || sizeStyles.md} ${className}`}
    >
      {children}
    </div>
  );
};

export default GridBlock;
