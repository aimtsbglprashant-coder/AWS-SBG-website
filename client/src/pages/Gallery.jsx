import React, { useState, useEffect } from 'react';
import { Image as ImageIcon, X, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../api/axios';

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
    <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      
      {/* Header */}
      <div className="space-y-3">
        <div className="inline-block bg-[#FFD329] text-[#17131F] border-2 border-[#17131F] px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_#17131F]">
          ★ Event Visual Archives
        </div>
        <h1 className="font-display font-black text-4xl sm:text-5xl text-[#17131F]">
          Workshop & Meetup Gallery
        </h1>
        <p className="text-gray-600 text-sm font-semibold max-w-2xl">
          Visual documentation of our hands-on workshops, keynote sessions, and campus builder cohorts.
        </p>
      </div>

      {/* Albums Stack */}
      {loading ? (
        <div className="h-64 bg-gray-100 rounded-2xl animate-pulse" />
      ) : albums.length === 0 ? (
        <div className="p-12 text-center bg-white border-2 border-[#17131F] rounded-2xl">
          <p className="font-bold text-sm text-[#17131F]">No gallery albums published yet.</p>
        </div>
      ) : (
        <div className="space-y-12">
          {albums.map((album) => (
            <div
              key={album._id}
              className="bg-white border-[3px] border-[#17131F] rounded-3xl p-6 sm:p-8 shadow-[8px_8px_0px_0px_#17131F] space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-[#17131F] pb-4">
                <div>
                  <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded bg-[#B7FF26] text-[#17131F] border border-[#17131F]">
                    {album.category}
                  </span>
                  <h2 className="font-display font-black text-2xl sm:text-3xl text-[#17131F] mt-1">
                    {album.title}
                  </h2>
                  <p className="text-gray-600 text-xs sm:text-sm font-medium mt-0.5">
                    {album.description}
                  </p>
                </div>
                <span className="text-xs font-black text-gray-500 uppercase self-start sm:self-auto">
                  {album.images?.length || 0} Photos
                </span>
              </div>

              {/* Asymmetric / Masonry Photo Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {album.images?.map((img, idx) => (
                  <div
                    key={img._id}
                    onClick={() => openLightbox(album.images, idx)}
                    className="h-60 rounded-2xl border-2 border-[#17131F] overflow-hidden shadow-[3px_3px_0px_0px_#17131F] cursor-pointer group relative bg-gray-100"
                  >
                    <img
                      src={img.imageUrl}
                      alt={img.title || 'Event Photograph'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-[#17131F]/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4 text-white">
                      <span className="font-bold text-xs">{img.title || 'View Photo'}</span>
                      <span className="text-[10px] text-gray-300 line-clamp-1">{img.caption}</span>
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
        <div className="fixed inset-0 z-50 bg-[#17131F]/90 backdrop-blur-md flex items-center justify-center p-4">
          <button
            onClick={() => setActiveLightbox(null)}
            className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white text-[#17131F] border-2 border-[#17131F] flex items-center justify-center font-bold z-10"
          >
            <X className="w-6 h-6" />
          </button>

          <button
            onClick={prevImage}
            className="absolute left-6 w-12 h-12 rounded-full bg-white text-[#17131F] border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F] flex items-center justify-center font-bold"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <div className="max-w-4xl max-h-[85vh] flex flex-col items-center">
            <img
              src={activeLightbox.images[activeLightbox.index].imageUrl}
              alt="Lightbox"
              className="max-h-[70vh] rounded-2xl border-[3px] border-[#17131F] shadow-[8px_8px_0px_0px_#17131F] object-contain bg-black"
            />
            <div className="mt-4 text-center text-white">
              <h4 className="font-display font-bold text-lg">
                {activeLightbox.images[activeLightbox.index].title}
              </h4>
              <p className="text-xs text-gray-300 mt-1">
                {activeLightbox.images[activeLightbox.index].caption}
              </p>
            </div>
          </div>

          <button
            onClick={nextImage}
            className="absolute right-6 w-12 h-12 rounded-full bg-white text-[#17131F] border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F] flex items-center justify-center font-bold"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      )}

    </div>
  );
};
