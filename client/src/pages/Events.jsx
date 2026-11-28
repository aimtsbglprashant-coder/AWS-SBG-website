import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Search, Building2, User, ArrowRight, Award, Filter } from 'lucide-react';
import api from '../api/axios';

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
                          evt.venue.toLowerCase().includes(search.toLowerCase());
    const matchesMode = selectedMode === 'ALL' || evt.eventMode === selectedMode;
    return matchesSearch && matchesMode;
  });

  return (
    <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      
      {/* Header */}
      <div className="space-y-3">
        <div className="inline-block bg-[#FFD329] text-[#17131F] border-2 border-[#17131F] px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_#17131F]">
          ★ Community Gatherings
        </div>
        <h1 className="font-display font-black text-4xl sm:text-5xl text-[#17131F]">
          Events & Workshops Directory
        </h1>
        <p className="text-gray-600 text-sm font-semibold max-w-2xl">
          Register for upcoming sessions via our official Two-Step Meetup workflow, or retrieve certificates for completed milestone events.
        </p>
      </div>

      {/* Tabs & Search Filter Bar */}
      <div className="bg-white border-[3px] border-[#17131F] rounded-2xl p-5 shadow-[5px_5px_0px_0px_#17131F] flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Tab Buttons */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 border-[#17131F] transition-all cursor-pointer ${
              activeTab === 'upcoming'
                ? 'bg-[#B7FF26] text-[#17131F] shadow-[3px_3px_0px_0px_#17131F]'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            Upcoming Events ({upcoming.length})
          </button>
          <button
            onClick={() => setActiveTab('past')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 border-[#17131F] transition-all cursor-pointer ${
              activeTab === 'past'
                ? 'bg-[#6325E8] text-white shadow-[3px_3px_0px_0px_#17131F]'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            Completed Sessions ({past.length})
          </button>
        </div>

        {/* Search & Mode Filter */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-[#FFFEFA] border-2 border-[#17131F] rounded-xl text-xs font-semibold"
            />
          </div>

          <select
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 bg-[#FFFEFA] border-2 border-[#17131F] rounded-xl text-xs font-bold"
          >
            <option value="ALL">All Modes</option>
            <option value="Online">Online</option>
            <option value="Offline">Offline</option>
            <option value="Hybrid">Hybrid</option>
          </select>
        </div>

      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map(n => (
            <div key={n} className="h-72 bg-gray-100 rounded-2xl border-2 border-[#17131F] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center bg-white border-2 border-[#17131F] rounded-2xl shadow-[4px_4px_0px_0px_#17131F]">
          <p className="font-bold text-base text-[#17131F]">No events found in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((evt) => (
            <div
              key={evt._id}
              className="bg-white border-[3px] border-[#17131F] rounded-2xl overflow-hidden shadow-[6px_6px_0px_0px_#17131F] flex flex-col justify-between hover:translate-y-[-4px] transition-all"
            >
              <div>
                <div className="h-44 w-full bg-[#6325E8] border-b-2 border-[#17131F] relative overflow-hidden">
                  {evt.coverImage ? (
                    <img src={evt.coverImage} alt={evt.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Calendar className="w-16 h-16 text-[#B7FF26] opacity-40" />
                    </div>
                  )}
                  <span className="absolute top-3 right-3 bg-[#B7FF26] text-[#17131F] font-black text-[10px] px-2.5 py-1 rounded border border-[#17131F] uppercase shadow-[2px_2px_0px_0px_#17131F]">
                    {evt.eventMode}
                  </span>
                </div>

                <div className="p-6 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-gray-500">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#6325E8]" />
                      {new Date(evt.eventDate).toLocaleDateString()}
                    </span>
                    <span>{evt.startTime}</span>
                  </div>

                  <h3 className="font-display font-black text-xl text-[#17131F] leading-snug line-clamp-2">
                    {evt.title}
                  </h3>

                  <p className="text-gray-600 text-xs leading-relaxed line-clamp-3">
                    {evt.description}
                  </p>

                  {evt.speakerName && (
                    <div className="pt-2 text-xs font-semibold text-gray-700 flex items-center gap-1.5 border-t border-gray-100">
                      <User className="w-3.5 h-3.5 text-[#6325E8]" />
                      <span>Speaker: <strong>{evt.speakerName}</strong></span>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 pt-0 flex items-center justify-between gap-3 mt-4">
                <Link
                  to={`/events/${evt.slug}`}
                  className="flex-1 btn-brutal-purple py-2.5 px-3 rounded-xl text-xs uppercase text-center font-bold flex items-center justify-center gap-1"
                >
                  View Details & Register
                  <ArrowRight className="w-3.5 h-3.5 text-[#B7FF26]" />
                </Link>

                {activeTab === 'past' && (
                  <Link
                    to="/certifications"
                    className="p-2.5 rounded-xl border-2 border-[#17131F] bg-[#B7FF26] text-[#17131F] shadow-[2px_2px_0px_0px_#17131F]"
                    title="Get Certificate"
                  >
                    <Award className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};
