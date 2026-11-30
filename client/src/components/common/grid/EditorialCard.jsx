import React from 'react';

/**
 * EditorialCard
 * Minimalist dark navy presentation card with thin borders and hover glow.
 */
export const EditorialCard = ({
  children,
  className = '',
  accent = 'none', // 'purple' | 'magenta' | 'orange' | 'none'
  hoverEffect = true,
  onClick
}) => {
  const accentTopBorders = {
    none: '',
    purple: 'border-t-2 border-t-[#A855F7]',
    magenta: 'border-t-2 border-t-[#EC45E8]',
    orange: 'border-t-2 border-t-[#FF9800]',
  };

  const hoverClass = hoverEffect 
    ? 'hover:border-white/30 hover:bg-[#1E2638] hover:translate-y-[-2px] transition-all duration-200' 
    : '';

  return (
    <div
      onClick={onClick}
      className={`bg-[#1B2230] border border-white/15 p-6 sm:p-7 relative overflow-hidden ${accentTopBorders[accent] || ''} ${hoverClass} ${className}`}
    >
      {children}
    </div>
  );
};

export default EditorialCard;
