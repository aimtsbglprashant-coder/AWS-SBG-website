import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api from '../../api/axios';
import { SectionHeading } from '../common/grid/SectionHeading';
import { optimizeImageUrl } from '../../utils/imageOptimize';

const DEFAULT_COVER =
  'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=600&auto=format&fit=crop&q=80';

export const GalleryPreviewSection = ({ initialAlbums, initialLoading }) => {
  const [albums, setAlbums] = useState(initialAlbums ? initialAlbums.slice(0, 3) : []);

  useEffect(() => {
    if (initialAlbums !== undefined) {
      setAlbums(initialAlbums.slice(0, 3));
      return;
    }

    const fetchGallery = async () => {
      try {
        const res = await api.get('/api/gallery?summary=1');
        if (res.data?.albums) {
          setAlbums(res.data.albums.slice(0, 3));
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchGallery();
  }, [initialAlbums, initialLoading]);

  if (albums.length === 0) return null;

  return (
    <section className="py-20 lg:py-24 bg-[#11151D] border-b border-white/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <SectionHeading
            badge="Visual Documentation"
            title="Campus labs & meetups."
            subtitle="Highlights from our hands-on workshops, cloud architectural labs, and student builder sessions at AIMT."
            tag="Photo Archives"
            className="mb-0"
          />

          <Link
            to="/gallery"
            className="btn-secondary self-start md:self-auto shrink-0"
          >
            <span>Complete photo gallery</span>
            <ArrowRight className="w-4 h-4 text-[#A855F7]" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {albums.map((album) => (
            <div
              key={album._id}
              className="bg-[#1B2230] border border-white/15 overflow-hidden flex flex-col justify-between group hover:border-white/30 transition-all duration-200"
            >
              <div className="h-56 w-full bg-[#11151D] border-b border-white/10 overflow-hidden relative">
                <img
                  src={optimizeImageUrl(album.coverImage || DEFAULT_COVER, {
                    width: 600,
                    height: 360,
                    crop: 'fill'
                  })}
                  alt={album.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute top-3 right-3 bg-[#A855F7] text-white font-sans text-xs px-2.5 py-0.5 font-semibold">
                  {album.category || 'Event'}
                </span>
              </div>

              <div className="p-6 space-y-2">
                <h4 className="font-display font-bold text-base text-white tracking-tight group-hover:text-[#A855F7] transition-colors">
                  {album.title}
                </h4>
                <p className="text-xs text-text-secondary line-clamp-2">
                  {album.description}
                </p>
              </div>

              <div className="px-6 pb-6 pt-2 border-t border-white/5 flex items-center justify-between text-xs font-sans text-text-muted">
                <span>AIMT Lucknow</span>
                <span className="text-[#A855F7] font-medium group-hover:translate-x-1 transition-transform">
                  View photos &gt;
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default GalleryPreviewSection;
