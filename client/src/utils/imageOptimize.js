/**
 * Optimizes Cloudinary and Unsplash URLs with responsive width, auto format (WebP/AVIF),
 * and automatic quality without mutating arbitrary external URLs or data URIs.
 */
export const optimizeImageUrl = (
  url,
  { width = 800, height, crop = 'limit', gravity = 'auto' } = {}
) => {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('/')) {
    return trimmed;
  }

  // Cloudinary dynamic image delivery optimization (WebP/AVIF + quality + responsive sizing)
  if (trimmed.includes('res.cloudinary.com/') && trimmed.includes('/image/upload/')) {
    const [prefix, rest] = trimmed.split('/image/upload/');
    if (!rest) return trimmed;
    const firstSegment = rest.split('/')[0] || '';
    if (firstSegment.includes('f_auto') || firstSegment.includes('q_auto')) {
      return trimmed;
    }

    const transforms = ['f_auto', 'q_auto'];
    if (width) transforms.push(`w_${width}`);
    if (height) transforms.push(`h_${height}`);
    if (crop) transforms.push(`c_${crop}`);
    if (crop === 'fill' && gravity) transforms.push(`g_${gravity}`);

    return `${prefix}/image/upload/${transforms.join(',')}/${rest}`;
  }

  // Unsplash sizing optimization
  if (trimmed.includes('images.unsplash.com/')) {
    try {
      const parsed = new URL(trimmed);
      if (width) parsed.searchParams.set('w', String(width));
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'crop');
      if (!parsed.searchParams.has('q')) parsed.searchParams.set('q', '80');
      return parsed.toString();
    } catch {
      return trimmed;
    }
  }

  return trimmed;
};
