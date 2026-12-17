import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Search, MapPin, User, ArrowRight, ExternalLink, Filter } from 'lucide-react';
import api from '../api/axios';
import { SectionHeading } from '../components/common/grid/SectionHeading';
import { optimizeImageUrl } from '../utils/imageOptimize';

export const Events = () => {
  const [upcoming, setUpcoming] = useState([]);
  const [past, setPast] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' or 'past'
  const [search, setSearch] = useState('');
  const [selectedMode, setSelectedMode] = useState('ALL');

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await api.get('/api/events');
        if (res.data?.success) {
          setUpcoming(res.data.upcoming || []);
          setPast(res.data.past || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  const currentList = activeTab === 'upcoming' ? upcoming : past;
  const filtered = currentList.filter((evt) => {
    const matchesSearch = evt.title.toLowerCase().includes(search.toLowerCase()) ||
                          evt.description.toLowerCase().includes(search.toLowerCase()) ||
                          (evt.venue && evt.venue.toLowerCase().includes(search.toLowerCase()));
    const matchesMode = selectedMode === 'ALL' || evt.eventMode === selectedMode;
    return matchesSearch && matchesMode;
  });

  return (
    <div className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 bg-grid-subtle">
      
      {/* Header */}
      <SectionHeading
        badge="Technical Calendar"
        title="Events & sessions directory."
        subtitle="Register for upcoming cloud quests via our official two-step Meetup workflow, or retrieve certificates for completed milestone events."
        tag="Academic Season 2026"
      />

      {/* Tabs & Search Filter Bar */}
      <div className="bg-[#1B2230] border border-white/15 p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        
        {/* Tab Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`font-sans text-xs px-4 py-2 border transition-all cursor-pointer font-medium ${
              activeTab === 'upcoming'
                ? 'bg-[#A855F7] border-[#A855F7] text-white font-semibold'
                : 'bg-[#11151D] border-white/15 text-text-secondary hover:text-white'
            }`}
          >
            Upcoming events ({upcoming.length})
          </button>
          <button
            onClick={() => setActiveTab('past')}
            className={`font-sans text-xs px-4 py-2 border transition-all cursor-pointer font-medium ${
              activeTab === 'past'
                ? 'bg-[#A855F7] border-[#A855F7] text-white font-semibold'
                : 'bg-[#11151D] border-white/15 text-text-secondary hover:text-white'
            }`}
          >
            Completed events ({past.length})
          </button>
        </div>

        {/* Search & Mode Filter */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search sessions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-[#11151D] border border-white/15 text-white text-xs font-sans focus:outline-none focus:border-[#A855F7]"
            />
          </div>

          <select
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 bg-[#11151D] border border-white/15 text-text-secondary text-xs font-sans focus:outline-none focus:border-[#A855F7]"
          >
            <option value="ALL">All formats</option>
            <option value="Online">Online / Cloud lab</option>
            <option value="Offline">Offline / Campus hall</option>
            <option value="Hybrid">Hybrid masterclass</option>
          </select>
        </div>

      </div>

      {/* Events Grid */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-72 bg-[#1B2230] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 bg-[#1B2230] border border-white/15 text-center font-sans space-y-2">
          <p className="text-white text-base font-bold">No sessions match your filter criteria.</p>
          <p className="text-xs text-text-secondary">Try switching between Upcoming and Completed, or clear the search term.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((evt) => {
            const dateStr = evt.eventDate
              ? new Date(evt.eventDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
              : 'Date TBD';

            return (
              <div
                key={evt._id}
                className="bg-[#1B2230] border border-white/15 p-6 sm:p-7 flex flex-col justify-between hover:border-white/30 transition-all duration-200 group relative overflow-hidden"
              >
                {/* Top Outer Poster if coverImage exists (3:1 wide landscape) */}
                {evt.coverImage && (
                  <div className="aspect-[3/1] -mx-6 -mt-6 sm:-mx-7 sm:-mt-7 mb-5 bg-[#11151D] border-b border-white/10 overflow-hidden relative">
                    <img
                      src={optimizeImageUrl(evt.coverImage, { width: 900, height: 300, crop: 'fill' })}
                      alt={evt.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-95"
                    />
                    <span className="absolute top-3 right-3 bg-[#A855F7] text-white font-sans text-xs px-2.5 py-0.5 font-semibold">
                      {evt.eventMode || 'Masterclass'}
                    </span>
                  </div>
                )}

                <div className="space-y-4">
                  {/* Metadata Bar */}
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10 text-xs font-sans text-text-secondary">
                    <div className="flex items-center gap-1.5 text-white shrink-0">
                      <Calendar className="w-3.5 h-3.5 text-[#A855F7] shrink-0" />
                      <span>{dateStr}</span>
                      {evt.startTime && <span>• {evt.startTime}</span>}
                    </div>

                    {evt.venue && (
                      <div className="flex items-center gap-1.5 min-w-0 max-w-[200px]">
                        <MapPin className="w-3.5 h-3.5 text-[#FF9800] shrink-0" />
                        <span className="truncate">{evt.venue}</span>
                      </div>
                    )}
                  </div>

                  {/* Title */}
                  <h3 className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight group-hover:text-[#A855F7] transition-colors">
                    {evt.title}
                  </h3>

                  {/* Description */}
                  <p className="text-text-secondary text-sm leading-relaxed line-clamp-2">
                    {evt.description}
                  </p>

                  {/* Speaker */}
                  {evt.speakerName && (
                    <div className="pt-1 flex items-center gap-2 font-sans text-xs text-text-secondary min-w-0">
                      <User className="w-3.5 h-3.5 text-[#EC45E8] shrink-0" />
                      <span className="text-white font-semibold shrink-0">{evt.speakerName}</span>
                      {evt.speakerDesignation && (
                        <span className="text-text-muted truncate">• {evt.speakerDesignation}</span>
                      )}
                    </div>
                  )}

                  {/* Topics Chips */}
                  {evt.topics && evt.topics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {evt.topics.slice(0, 3).map((t, idx) => {
                        const shortTopic = t.includes(':') ? t.split(':')[0].trim() : t;
                        return (
                          <span
                            key={idx}
                            title={t}
                            className="font-sans text-xs text-text-secondary px-2.5 py-0.5 border border-white/10 bg-white/[0.03] max-w-full truncate"
                          >
                            {shortTopic}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-6 mt-6 border-t border-white/10 flex items-center justify-between">
                  <Link
                    to={`/events/${evt.slug}`}
                    className="font-sans text-xs font-semibold text-white hover:text-[#A855F7] transition-colors flex items-center gap-1.5"
                  >
                    <span>Session overview</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  {activeTab === 'upcoming' ? (
                    <Link
                      to={`/events/${evt.slug}`}
                      className="btn-primary py-2 px-4 text-xs"
                    >
                      <span>Register</span>
                    </Link>
                  ) : (
                    <Link
                      to="/certifications"
                      className="btn-secondary py-2 px-3 text-xs"
                    >
                      <span>Claim certificate</span>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};

export default Events;
