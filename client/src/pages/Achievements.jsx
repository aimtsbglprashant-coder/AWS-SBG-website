import React, { useState, useEffect } from 'react';
import { Award, Calendar, ExternalLink, Sparkles } from 'lucide-react';
import api from '../api/axios';
import { SectionHeading } from '../components/common/grid/SectionHeading';
import { optimizeImageUrl } from '../utils/imageOptimize';

export const Achievements = () => {
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const fetchAchievements = async () => {
      try {
        const res = await api.get('/api/achievements');
        if (res.data?.achievements) {
          setAchievements(res.data.achievements);
        }
      } catch (err) {
        console.error('Failed to load achievements:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAchievements();
  }, []);

  const categories = [
    'all',
    'Community Milestones',
    'Event Achievements',
    'Student Accomplishments',
    'Technical Recognitions'
  ];

  const filteredAchievements = filter === 'all'
    ? achievements
    : achievements.filter(a => a.category === filter);

  return (
    <div className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 bg-grid-subtle">
      
      {/* Header */}
      <SectionHeading
        badge="Hall of Honors"
        title="Community achievements."
        subtitle="Key milestones, student certifications, and technical recognitions earned by the AWS Student Builder Group at AIMT Lucknow."
        tag="Record of Excellence"
      />

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 text-xs font-sans">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 border transition-all cursor-pointer shrink-0 font-medium ${
              filter === cat
                ? 'bg-[#A855F7] border-[#A855F7] text-white font-semibold'
                : 'bg-[#1B2230] border-white/15 text-text-secondary hover:text-white hover:border-white/30'
            }`}
          >
            {cat === 'all' ? 'All milestones' : cat}
          </button>
        ))}
      </div>

      {/* Achievements Rows / Grid */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-40 bg-[#1B2230] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : filteredAchievements.length === 0 ? (
        <div className="p-12 bg-[#1B2230] border border-white/15 text-center space-y-3">
          <Award className="w-10 h-10 text-[#A855F7] mx-auto opacity-70" />
          <h3 className="font-display font-bold text-xl text-white">Milestones in progress</h3>
          <p className="text-sm text-text-secondary max-w-md mx-auto">
            Our builders are currently participating in upcoming AWS hackathons and certification sprints. Verified honors will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAchievements.map((item, idx) => {
            const dateStr = item.date
              ? new Date(item.date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
              : '2026';

            const accentColors = ['#A855F7', '#EC45E8', '#FF9800'];
            const accent = accentColors[idx % accentColors.length];

            return (
              <div
                key={item._id}
                className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 flex flex-col md:flex-row items-start gap-6 hover:border-white/30 transition-all duration-200 group relative overflow-hidden"
              >
                {/* Left Accent Strip */}
                <div
                  className="absolute top-0 bottom-0 left-0 w-1"
                  style={{ backgroundColor: accent }}
                />

                {/* Optional Image thumbnail */}
                {item.image && (
                  <div className="w-full md:w-48 h-36 bg-[#11151D] border border-white/15 overflow-hidden shrink-0">
                    <img
                      src={optimizeImageUrl(item.image, { width: 480, height: 360, crop: 'fill' })}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                )}

                {/* Main Content */}
                <div className="flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="font-sans text-xs font-semibold px-2.5 py-0.5 border"
                      style={{ color: accent, borderColor: `${accent}40`, backgroundColor: `${accent}10` }}
                    >
                      {item.category}
                    </span>
                    <span className="font-sans text-xs text-text-muted flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{dateStr}</span>
                    </span>
                  </div>

                  <h3 className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight group-hover:text-[#A855F7] transition-colors">
                    {item.title}
                  </h3>

                  <p className="text-text-secondary text-sm leading-relaxed font-normal">
                    {item.description}
                  </p>
                </div>

                {/* Right Index Tag */}
                <div className="hidden md:flex font-sans text-xs text-text-muted shrink-0 self-center font-medium">
                  0{idx + 1}
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};

export default Achievements;
