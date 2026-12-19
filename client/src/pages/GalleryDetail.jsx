import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Images,
  X,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Maximize2
} from 'lucide-react';
import api from '../api/axios';
import { optimizeImageUrl } from '../utils/imageOptimize';

export const GalleryDetail = () => {
  const { albumId } = useParams();
  const [album, setAlbum] = useState(null);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchAlbumDetails = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await api.get(`/api/gallery/${albumId}/images`);
        if (!active) return;
        if (res.data?.success && res.data.album) {
          setAlbum(res.data.album);
          setImages(res.data.images || []);
        } else {
          setError('Event gallery album not found.');
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load this event gallery.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchAlbumDetails();
    return () => {
      active = false;
    };
  }, [albumId]);

  useEffect(() => {
    if (activeIndex === null || images.length === 0) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveIndex(null);
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? 0 : (prev + 1) % images.length));
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev === null ? 0 : (prev - 1 + images.length) % images.length));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, images.length]);

  const dateSource = album?.eventId?.eventDate || album?.createdAt;
  const dateLabel = dateSource
    ? new Date(dateSource).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      })
    : null;

  return (
    <div className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 bg-grid-subtle">
      {/* Breadcrumb Back Navigation */}
      <div>
        <Link
          to="/gallery"
          className="inline-flex items-center gap-2 font-sans text-xs font-semibold text-text-secondary hover:text-white transition-colors px-3 py-2 bg-[#1B2230] border border-white/15 hover:border-[#A855F7]"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#A855F7]" />
          <span>Back to all event galleries</span>
        </Link>
      </div>

      {loading ? (
        <div className="space-y-8">
          <div className="h-36 bg-[#1B2230] border border-white/10 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="aspect-video bg-[#1B2230] border border-white/10 animate-pulse" />
            ))}
          </div>
        </div>
      ) : error || !album ? (
        <div className="p-12 bg-[#1B2230] border border-white/15 text-center space-y-4">
          <ImageIcon className="w-10 h-10 text-[#A855F7] mx-auto opacity-70" />
          <h2 className="font-display font-bold text-xl text-white">
            {error || 'Album not found'}
          </h2>
          <p className="text-sm text-text-secondary">
            This event gallery may have been removed or is unavailable.
          </p>
          <Link to="/gallery" className="btn-primary inline-flex py-2 px-5 text-xs">
            Return to Gallery
          </Link>
        </div>
      ) : (
        <>
          {/* Dedicated Event Gallery Header */}
          <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 relative overflow-hidden space-y-4">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#A855F7]" />

            <div className="flex flex-wrap items-center gap-3 text-xs font-sans">
              <span className="px-2.5 py-0.5 bg-[#A855F7]/15 border border-[#A855F7]/40 text-[#A855F7] font-semibold">
                {album.category || 'Session Archive'}
              </span>
              {dateLabel && (
                <span className="inline-flex items-center gap-1.5 text-text-muted">
                  <Calendar className="w-3.5 h-3.5 text-[#A855F7]" />
                  <span>{dateLabel}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 text-text-secondary font-medium">
                <Images className="w-3.5 h-3.5 text-[#EC45E8]" />
                <span>
                  {images.length} {images.length === 1 ? 'photograph' : 'photographs'}
                </span>
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="font-display font-bold text-2xl sm:text-4xl text-white tracking-tight">
                {album.title}
              </h1>
              {album.description && (
                <p className="text-sm sm:text-base text-text-secondary max-w-3xl leading-relaxed">
                  {album.description}
                </p>
              )}
            </div>
          </div>

          {/* All Session Photographs */}
          {images.length === 0 ? (
            <div className="p-12 bg-[#1B2230] border border-white/15 text-center space-y-2">
              <ImageIcon className="w-10 h-10 text-[#A855F7] mx-auto opacity-70" />
              <h3 className="font-display font-bold text-base text-white">No photographs uploaded yet</h3>
              <p className="text-xs text-text-secondary">
                Photos added from this event session will appear here shortly.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {images.map((img, idx) => (
                <button
                  key={img._id || idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className="group bg-[#11151D] border border-white/15 hover:border-[#A855F7] transition-all overflow-hidden relative aspect-video text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
                >
                  <img
                    src={optimizeImageUrl(img.imageUrl, { width: 800, height: 450, crop: 'fill' })}
                    alt={img.caption || `${album.title} photograph ${idx + 1}`}
                    loading={idx < 3 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />

                  <div
                    data-theme-keep="dark"
                    className="absolute top-3 right-3 p-1.5 bg-[#11151D]/80 border border-white/20 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </div>

                  <div
                    data-theme-keep="dark"
                    className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 py-3 flex items-center justify-between gap-2"
                  >
                    <span className="font-sans text-xs text-white truncate">
                      {img.caption || `${album.title} — Photo ${idx + 1}`}
                    </span>
                    <span className="font-sans text-xs text-white/70 shrink-0">
                      {idx + 1}/{images.length}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Fullscreen Lightbox Modal */}
      {activeIndex !== null && images[activeIndex] && (
        <div
          data-theme-keep="dark"
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setActiveIndex(null)}
        >
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            aria-label="Close preview"
            className="absolute top-5 right-5 font-sans text-xs text-white/80 hover:text-white p-2 border border-white/20 bg-black/50"
          >
            <X className="w-5 h-5" />
          </button>

          {images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
              }}
              aria-label="Previous photo"
              className="absolute left-4 sm:left-6 text-white/80 hover:text-white p-3 border border-white/20 bg-black/50"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          <div
            className="max-w-5xl max-h-[85vh] flex flex-col items-center space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={optimizeImageUrl(images[activeIndex].imageUrl, {
                width: 1600,
                crop: 'limit'
              })}
              alt={images[activeIndex].caption || `${album?.title} photo ${activeIndex + 1}`}
              decoding="async"
              className="max-h-[75vh] max-w-full object-contain border border-white/20"
            />
            <div className="flex items-center gap-3 text-xs font-sans text-white/90">
              <span className="text-[#A855F7] font-semibold">
                {activeIndex + 1} / {images.length}
              </span>
              {images[activeIndex].caption && <span>{images[activeIndex].caption}</span>}
            </div>
          </div>

          {images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((prev) => (prev + 1) % images.length);
              }}
              aria-label="Next photo"
              className="absolute right-4 sm:right-6 text-white/80 hover:text-white p-3 border border-white/20 bg-black/50"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default GalleryDetail;
