import React, { useState, useEffect } from 'react';
import { optimizeImageUrl } from '../../utils/imageOptimize';

/**
 * Shared editorial portrait image frame with clean fallback monogram on missing/broken URLs.
 * Uses object-top framing and responsive Cloudinary/Unsplash WebP optimization.
 */
export const MemberPortrait = ({
  src,
  name = '',
  accent = '#A855F7',
  className = '',
  initialsClassName = 'text-3xl',
  imageWidth = 320,
  imageHeight = 360,
  eager = false
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const optimizedSrc = optimizeImageUrl(src, {
    width: imageWidth,
    height: imageHeight,
    crop: 'fill'
  });

  const showImage = Boolean(optimizedSrc && !hasError);
  const initial = (name || '?').trim().charAt(0).toUpperCase();

  return (
    <div className={`bg-[#11151D] border border-white/15 overflow-hidden relative ${className}`}>
      {showImage ? (
        <img
          src={optimizedSrc}
          alt={name}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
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
