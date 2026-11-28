import React, { useState, useEffect } from 'react';
import { Award, Trophy, Filter, Calendar } from 'lucide-react';
import api from '../api/axios';

export const Achievements = () => {
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const categories = [
    'ALL',
    'Community Milestones',
    'Event Achievements',
    'Student Accomplishments',
    'Learning Milestones',
    'Technical Recognitions'
  ];

  useEffect(() => {
    const fetchAchievements = async () => {
      try {
        const res = await api.get('/api/achievements');
        if (res.data?.achievements) {
          setAchievements(res.data.achievements);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAchievements();
  }, []);

  const filtered = selectedCategory === 'ALL'
    ? achievements
    : achievements.filter(a => a.category === selectedCategory);

  return (
    <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      
      <div className="space-y-3">
        <div className="inline-block bg-[#B7FF26] text-[#17131F] border-2 border-[#17131F] px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_#17131F]">
          ★ Proven Milestones
        </div>
        <h1 className="font-display font-black text-4xl sm:text-5xl text-[#17131F]">
          Community Achievements
        </h1>
        <p className="text-gray-600 text-sm font-semibold max-w-2xl">
          Tracking the impact, workshops, and cloud capabilities demonstrated by student builders at AIMT Lucknow.
        </p>
      </div>

      {/* Category filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider border-2 border-[#17131F] transition-all cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#6325E8] text-white shadow-[3px_3px_0px_0px_#17131F]'
                : 'bg-white text-[#17131F] hover:bg-gray-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(n => (
            <div key={n} className="h-64 bg-gray-100 rounded-2xl border-2 border-[#17131F] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center bg-white border-2 border-[#17131F] rounded-2xl">
          <p className="font-bold text-sm text-[#17131F]">No milestones found in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((ach) => (
            <div
              key={ach._id}
              className="bg-white border-[3px] border-[#17131F] rounded-2xl p-6 shadow-[5px_5px_0px_0px_#17131F] flex flex-col justify-between"
            >
              <div className="space-y-3">
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded bg-[#FFD329] text-[#17131F] border border-[#17131F]">
                  {ach.category}
                </span>

                <h3 className="font-display font-black text-xl text-[#17131F]">
                  {ach.title}
                </h3>

                <p className="text-gray-600 text-xs sm:text-sm leading-relaxed font-medium">
                  {ach.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-gray-500">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#6325E8]" />
                  {new Date(ach.date).toLocaleDateString()}
                </span>
                <span className="text-[#2E7D32]">Verified Milestone ✓</span>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};
