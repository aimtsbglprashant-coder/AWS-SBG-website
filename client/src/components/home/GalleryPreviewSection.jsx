import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Image as ImageIcon, ArrowRight } from 'lucide-react';
import api from '../../api/axios';

export const GalleryPreviewSection = () => {
  const [albums, setAlbums] = useState([]);

  useEffect(() => {
    const fetchGallery = async () => {
      try {
        const res = await api.get('/api/gallery');
        if (res.data?.albums) {
          setAlbums(res.data.albums.slice(0, 3));
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchGallery();
  }, []);

  if (albums.length === 0) return null;

  return (
    <section className="py-20 bg-[#FFFEFA] border-b-[3px] border-[#17131F]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-block bg-[#FFD329] text-[#17131F] border-2 border-[#17131F] px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_#17131F] mb-2">
              ★ Event Moments
            </div>
            <h2 className="font-display font-black text-3xl sm:text-4xl text-[#17131F]">
              Workshop & Meetup Gallery
            </h2>
          </div>

          <Link
            to="/gallery"
            className="btn-brutal-white px-4 py-2 rounded-xl text-xs uppercase flex items-center gap-1.5 self-start md:self-auto font-bold"
          >
            Explore Full Gallery →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {albums.map((album) => (
            <div
              key={album._id}
              className="bg-white border-[3px] border-[#17131F] rounded-2xl overflow-hidden shadow-[6px_6px_0px_0px_#17131F] flex flex-col justify-between group"
            >
              <div className="h-52 w-full bg-gray-200 border-b-2 border-[#17131F] overflow-hidden relative">
                <img
                  src={album.coverImage || 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=800&auto=format&fit=crop&q=80'}
                  alt={album.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute top-3 right-3 bg-[#B7FF26] text-[#17131F] font-black text-[10px] px-2.5 py-1 rounded border border-[#17131F] uppercase shadow-[2px_2px_0px_0px_#17131F]">
                  {album.category}
                </span>
              </div>

              <div className="p-5 space-y-2">
                <h3 className="font-display font-black text-xl text-[#17131F]">
                  {album.title}
                </h3>
                <p className="text-gray-600 text-xs line-clamp-2 font-medium">
                  {album.description}
                </p>
                <div className="pt-2 flex justify-between items-center text-xs font-bold text-[#6325E8]">
                  <span>View Album Photos →</span>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
