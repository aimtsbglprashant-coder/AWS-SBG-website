import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Image as ImageIcon, ArrowRight, Calendar, Images } from 'lucide-react';
import api from '../api/axios';
import { SectionHeading } from '../components/common/grid/SectionHeading';
import { optimizeImageUrl } from '../utils/imageOptimize';

const DEFAULT_COVER =
  'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=800&auto=format&fit=crop&q=80';

export const Gallery = () => {
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const fetchGallery = async () => {
      try {
        setError('');
        const res = await api.get('/api/gallery');
        if (active && res.data?.albums) {
          setAlbums(res.data.albums);
        }
      } catch (err) {
        console.error(err);
        if (active) {
          setError('Unable to load event photo galleries right now.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchGallery();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 bg-grid-subtle">
      {/* Header */}
      <SectionHeading
        badge="Visual Archive"
        title="Workshop & meetup gallery."
        subtitle="Browse event-wise visual archives from live cloud sessions, hands-on workshops, and student builder cohorts at AIMT."
        tag="AIMT Campus Sessions"
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 bg-[#1B2230] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="p-10 bg-[#1B2230] border border-red-500/30 text-center font-sans space-y-2">
          <h3 className="font-display text-white text-base font-bold">{error}</h3>
          <p className="text-xs text-text-secondary">Please refresh the page to try again.</p>
        </div>
      ) : albums.length === 0 ? (
        <div className="p-12 bg-[#1B2230] border border-white/15 text-center font-sans space-y-2">
          <ImageIcon className="w-10 h-10 text-[#A855F7] mx-auto opacity-70" />
          <h3 className="font-display text-white text-base font-bold">No photo albums published</h3>
          <p className="text-xs text-text-secondary">
            Photographs from upcoming cloud masterclasses will be curated here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {albums.map((album, idx) => {
            const accent = idx % 3 === 0 ? '#A855F7' : idx % 3 === 1 ? '#EC45E8' : '#FF9800';
            const photos = album.images || [];
            const photoCount = Math.max(photos.length, album.imageCount || 0);
            const previewSrc = album.coverImage || photos[0]?.imageUrl || DEFAULT_COVER;
            const dateSource = album.eventId?.eventDate || album.createdAt;
            const dateLabel = dateSource
              ? new Date(dateSource).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })
              : null;

            return (
              <Link
                key={album._id}
                to={`/gallery/${album._id}`}
                className="group bg-[#1B2230] border border-white/15 hover:border-[#A855F7] transition-all duration-200 flex flex-col justify-between overflow-hidden relative"
              >
                {/* Top Accent Strip */}
                <div
                  className="absolute top-0 left-0 right-0 h-[2px] z-10"
                  style={{ backgroundColor: accent }}
                />

                <div>
                  {/* Cover Image */}
                  <div className="aspect-video w-full bg-[#11151D] border-b border-white/10 overflow-hidden relative">
                    <img
                      src={optimizeImageUrl(previewSrc, { width: 800, height: 450, crop: 'fill' })}
                      alt={album.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-95 group-hover:opacity-100"
                    />

                    {/* Category Badge */}
                    <span
                      data-theme-keep="dark"
                      className="absolute top-3 left-3 bg-[#11151D]/90 border border-white/20 text-white font-sans text-xs px-2.5 py-1 font-medium"
                    >
                      {album.category || 'Session'}
                    </span>

                    {/* Photo Count Badge */}
                    <span
                      data-theme-keep="dark"
                      className="absolute bottom-3 right-3 bg-[#11151D]/90 border border-[#A855F7]/50 text-white font-sans text-xs px-2.5 py-1 font-semibold flex items-center gap-1.5"
                    >
                      <Images className="w-3.5 h-3.5 text-[#A855F7]" />
                      <span>
                        {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
                      </span>
                    </span>
                  </div>

                  {/* Card Details */}
                  <div className="p-6 space-y-2.5">
                    {dateLabel && (
                      <div className="flex items-center gap-1.5 text-xs font-sans text-text-muted">
                        <Calendar className="w-3.5 h-3.5 text-[#A855F7]" />
                        <span>{dateLabel}</span>
                      </div>
                    )}

                    <h2 className="font-display font-bold text-xl text-white tracking-tight group-hover:text-[#A855F7] transition-colors leading-snug">
                      {album.title}
                    </h2>

                    {album.description && (
                      <p className="text-sm text-text-secondary line-clamp-2 leading-relaxed">
                        {album.description}
                      </p>
                    )}

                    {/* Mini Preview Strip (when multiple photos exist) */}
                    {photos.length > 1 && (
                      <div className="pt-2 flex items-center gap-2">
                        {photos.slice(0, 4).map((thumb, tIdx) => (
                          <div
                            key={thumb._id || tIdx}
                            className="w-12 h-9 bg-[#11151D] border border-white/15 overflow-hidden shrink-0"
                          >
                            <img
                              src={optimizeImageUrl(thumb.imageUrl, {
                                width: 160,
                                height: 120,
                                crop: 'fill'
                              })}
                              alt={thumb.caption || `${album.title} preview ${tIdx + 1}`}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                        {photos.length > 4 && (
                          <span className="text-xs font-sans font-semibold text-text-muted pl-1">
                            +{photos.length - 4} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Action */}
                <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between text-xs font-sans">
                  <span className="text-text-muted">AIMT Event Gallery</span>
                  <span className="text-[#A855F7] font-semibold inline-flex items-center gap-1.5 group-hover:translate-x-1 transition-transform">
                    <span>Open gallery</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Gallery;
