import React, { useState, useEffect } from 'react';
import { Image as ImageIcon, X, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import api from '../api/axios';
import { SectionHeading } from '../components/common/grid/SectionHeading';
import { optimizeImageUrl } from '../utils/imageOptimize';

export const Gallery = () => {
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeLightbox, setActiveLightbox] = useState(null); // { images, index }

  useEffect(() => {
    const fetchGallery = async () => {
      try {
        const res = await api.get('/api/gallery');
        if (res.data?.albums) {
          setAlbums(res.data.albums);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchGallery();
  }, []);

  const openLightbox = (images, index) => {
    setActiveLightbox({ images, index });
  };

  const nextImage = () => {
    if (!activeLightbox) return;
    setActiveLightbox(prev => ({
      ...prev,
      index: (prev.index + 1) % prev.images.length
    }));
  };

  const prevImage = () => {
    if (!activeLightbox) return;
    setActiveLightbox(prev => ({
      ...prev,
      index: (prev.index - 1 + prev.images.length) % prev.images.length
    }));
  };

  return (
    <div className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 bg-grid-subtle">
      
      {/* Header */}
      <SectionHeading
        badge="Visual Archive"
        title="Workshop & meetup gallery."
        subtitle="Visual documentation of live cloud deployments, student architect presentations, and hands-on campus cohorts."
        tag="AIMT Campus Sessions"
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-80 bg-[#1B2230] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : albums.length === 0 ? (
        <div className="p-12 bg-[#1B2230] border border-white/15 text-center font-sans space-y-2">
          <ImageIcon className="w-10 h-10 text-[#A855F7] mx-auto opacity-70" />
          <h3 className="font-display text-white text-base font-bold">No photo albums published</h3>
          <p className="text-xs text-text-secondary">Photographs from upcoming cloud masterclasses will be curated here.</p>
        </div>
      ) : (
        <div className="space-y-16">
          {albums.map((album) => (
            <div key={album._id} className="space-y-6">
              
              {/* Album Title Strip */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-white/10 gap-2">
                <div>
                  <span className="font-sans text-xs text-[#A855F7] font-semibold">
                    {album.category || 'Session archive'}
                  </span>
                  <h3 className="font-display font-bold text-2xl text-white tracking-tight">
                    {album.title}
                  </h3>
                  {album.description && (
                    <p className="text-sm text-text-secondary mt-0.5">{album.description}</p>
                  )}
                </div>

                <span className="font-sans text-xs text-text-muted">
                  {album.images?.length || 0} photographs
                </span>
              </div>

              {/* Asymmetric Photographic Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(album.images || []).map((img, idx) => (
                  <div
                    key={img._id || idx}
                    onClick={() => openLightbox(album.images, idx)}
                    className="group bg-[#11151D] border border-white/15 overflow-hidden cursor-pointer relative aspect-video"
                  >
                    <img
                      src={optimizeImageUrl(img.imageUrl, { width: 640, height: 360, crop: 'fill' })}
                      alt={img.caption || album.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90 group-hover:opacity-100"
                    />

                    {/* Overlay Caption on Hover */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                      <span className="font-sans text-xs text-white truncate">
                        {img.caption || album.title}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      {activeLightbox && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <button
            onClick={() => setActiveLightbox(null)}
            className="absolute top-6 right-6 font-sans text-xs text-white/80 hover:text-white p-2 border border-white/20"
          >
            <X className="w-6 h-6" />
          </button>

          <button
            onClick={prevImage}
            className="absolute left-6 font-sans text-white/80 hover:text-white p-3 border border-white/20 bg-black/40"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <div className="max-w-4xl max-h-[85vh] flex flex-col items-center space-y-4">
            <img
              src={optimizeImageUrl(activeLightbox.images[activeLightbox.index]?.imageUrl, {
                width: 1400,
                crop: 'limit'
              })}
              alt="Expanded Preview"
              decoding="async"
              className="max-h-[75vh] max-w-full object-contain border border-white/20"
            />
            {activeLightbox.images[activeLightbox.index]?.caption && (
              <p className="font-sans text-xs text-white/90 text-center">
                {activeLightbox.images[activeLightbox.index].caption}
              </p>
            )}
          </div>

          <button
            onClick={nextImage}
            className="absolute right-6 font-sans text-white/80 hover:text-white p-3 border border-white/20 bg-black/40"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      )}

    </div>
  );
};

export default Gallery;
