import React from 'react';

/**
 * GridBackground
 * Provides the signature AWS presentation dark geometric grid background.
 */
export const GridBackground = ({ children, className = '', density = 'normal', showTopFade = false }) => {
  const densityClass = density === 'dense' 
    ? 'bg-grid-dense' 
    : density === 'subtle' 
    ? 'bg-grid-subtle' 
    : 'bg-grid-pattern';

  return (
    <div className={`relative bg-[#171C26] text-white ${densityClass} ${className}`}>
      {showTopFade && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#11151D] via-transparent to-transparent pointer-events-none" />
      )}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
};

export default GridBackground;
