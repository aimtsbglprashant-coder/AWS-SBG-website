import React, { useState, useEffect } from 'react';

/**
 * Shared editorial portrait image frame with clean fallback monogram on missing/broken URLs.
 * Uses object-top framing so human headshots are never cropped at the top.
 */
export const MemberPortrait = ({
  src,
  name = '',
  accent = '#A855F7',
  className = '',
  initialsClassName = 'text-3xl'
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const showImage = Boolean(src && src.trim() && !hasError);
  const initial = (name || '?').trim().charAt(0).toUpperCase();

  return (
    <div className={`bg-[#11151D] border border-white/15 overflow-hidden relative ${className}`}>
      {showImage ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          onError={() => setHasError(true)}
          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div
          className={`w-full h-full flex items-center justify-center font-display font-bold text-white ${initialsClassName}`}
          style={{ backgroundColor: `${accent}20` }}
        >
          {initial}
        </div>
      )}
    </div>
  );
};

export default MemberPortrait;
