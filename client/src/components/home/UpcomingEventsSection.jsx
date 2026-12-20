import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, User, ArrowRight, ExternalLink, MapPin } from 'lucide-react';
import api from '../../api/axios';
import { SectionHeading } from '../common/grid/SectionHeading';
import { classifyEventLifecycle, formatEventCalendarDate } from '../../utils/eventLifecycle';

export const UpcomingEventsSection = ({ initialLive, initialUpcoming, initialPast, initialLoading }) => {
  const [live, setLive] = useState(initialLive || []);
  const [upcoming, setUpcoming] = useState(initialUpcoming || []);
  const [past, setPast] = useState(initialPast || []);
  const [loading, setLoading] = useState(initialLoading !== undefined ? initialLoading : true);

  useEffect(() => {
    if (initialLive !== undefined || initialUpcoming !== undefined || initialPast !== undefined) {
      setLive(initialLive || []);
      setUpcoming(initialUpcoming || []);
      setPast(initialPast || []);
      setLoading(Boolean(initialLoading));
      return;
    }

    const fetchEvents = async () => {
      try {
        const res = await api.get('/api/events');
        if (res.data?.success) {
          setLive(res.data.live || []);
          setUpcoming(res.data.upcoming || []);
          setPast(res.data.past || []);
        }
      } catch (err) {
        console.error('Failed to load events:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, [initialLive, initialUpcoming, initialPast, initialLoading]);

  const featuredSessions = [
    ...live.map((evt) => ({ ...evt, _phase: classifyEventLifecycle(evt.eventDate) })),
    ...upcoming.map((evt) => ({ ...evt, _phase: classifyEventLifecycle(evt.eventDate) }))
  ].filter((evt) => evt._phase !== 'past');

  return (
    <section className="py-20 lg:py-24 bg-[#F1F5F9] dark:bg-[#11151D] border-b border-slate-200 dark:border-white/15 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <SectionHeading
            badge="Technical Calendar"
            title="Upcoming & past sessions."
            subtitle="Hands-on cloud workshops, architectural demonstrations, and community meetups at AIMT Lucknow."
            tag="2026 Season"
            className="mb-0"
          />

          <Link
            to="/events"
            className="btn-secondary self-start md:self-auto shrink-0"
          >
            <span>All events roster</span>
            <ArrowRight className="w-4 h-4 text-[#A855F7]" />
          </Link>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <div key={i} className="h-64 bg-slate-200 dark:bg-[#1B2230] border border-slate-300 dark:border-white/10 animate-pulse" />
            ))}
          </div>
        ) : featuredSessions.length === 0 ? (
          <div className="p-8 bg-white dark:bg-[#1B2230] border border-slate-200 dark:border-white/15 text-center space-y-2 shadow-xs">
            <p className="font-display text-base text-slate-900 dark:text-white font-bold">New masterclasses are currently being scheduled.</p>
            <p className="text-sm text-slate-600 dark:text-text-secondary">Check back soon or explore past event recordings.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {featuredSessions.map((event) => {
              const eventDateStr = formatEventCalendarDate(event.eventDate);
              const isLiveNow = event._phase === 'live';

              return (
                <div
                  key={event._id}
                  className="bg-white dark:bg-[#1B2230] border border-slate-200 dark:border-white/15 p-6 sm:p-8 flex flex-col justify-between hover:border-[#A855F7]/50 dark:hover:border-white/30 shadow-xs hover:shadow-md transition-all duration-200 group"
                >
                  <div className="space-y-4">
                    {/* Top Status & Date */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full animate-ping ${isLiveNow ? 'bg-emerald-500' : 'bg-[#A855F7]'}`} />
                        <span className={`font-sans text-xs font-semibold ${isLiveNow ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#A855F7]'}`}>
                          {isLiveNow ? `Live today • ${event.eventMode || 'Hybrid lab'}` : (event.eventMode || 'Hybrid lab')}
                        </span>
                      </div>
                      <div className="font-sans text-xs text-slate-600 dark:text-text-secondary flex items-center gap-1.5 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-slate-500 dark:text-text-muted" />
                        <span>{eventDateStr} • {event.startTime || 'TBD'}</span>
                      </div>
                    </div>

                    {/* Title */}
                    <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white tracking-tight group-hover:text-[#A855F7] transition-colors">
                      {event.title}
                    </h3>

                    {/* Description */}
                    <p className="text-slate-600 dark:text-text-secondary text-sm line-clamp-2 leading-relaxed">
                      {event.description}
                    </p>

                    {/* Metadata: Speaker & Topics */}
                    <div className="pt-2 flex flex-wrap items-center gap-3 text-xs font-sans text-slate-600 dark:text-text-secondary font-medium">
                      {event.speakerName && (
                        <div className="flex items-center gap-1.5 text-slate-900 dark:text-white">
                          <User className="w-3.5 h-3.5 text-[#EC45E8]" />
                          <span>{event.speakerName}</span>
                        </div>
                      )}
                      {event.venue && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#FF9800]" />
                          <span className="truncate max-w-[180px]">{event.venue}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-6 mt-6 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
                    <Link
                      to={`/events/${event.slug}`}
                      className="font-sans text-xs font-semibold text-slate-900 dark:text-white hover:text-[#A855F7] transition-colors flex items-center gap-1.5"
                    >
                      <span>Session brief</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    {event.meetupRegistrationUrl ? (
                      <a
                        href={event.meetupRegistrationUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-primary py-2 px-3.5 text-xs"
                      >
                        <span>Meetup register</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <Link
                        to={`/events/${event.slug}`}
                        className="btn-primary py-2 px-3.5 text-xs"
                      >
                        <span>Register now</span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
};

export default UpcomingEventsSection;
