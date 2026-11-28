import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Building2, User, ArrowRight, ExternalLink, Award, Sparkles } from 'lucide-react';
import api from '../../api/axios';

export const UpcomingEventsSection = () => {
  const [upcoming, setUpcoming] = useState([]);
  const [past, setPast] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await api.get('/api/events');
        if (res.data?.success) {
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
  }, []);

  return (
    <section className="py-20 bg-[#FFFEFA] border-b-[3px] border-[#17131F]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-block bg-[#FFD329] text-[#17131F] border-2 border-[#17131F] px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_#17131F] mb-2">
              ★ Active Schedule
            </div>
            <h2 className="font-display font-black text-3xl sm:text-4xl text-[#17131F]">
              Events, Workshops & Cloud Quests
            </h2>
            <p className="text-gray-600 text-xs sm:text-sm font-semibold mt-1">
              Technical meetups featuring industry AWS architects, live code deployments, and verified attendance.
            </p>
          </div>

          <Link
            to="/events"
            className="btn-brutal-white px-4 py-2 rounded-xl text-xs uppercase flex items-center gap-1.5 self-start md:self-auto font-bold"
          >
            Browse All Events →
          </Link>
        </div>

        {/* UPCOMING EVENTS LIST */}
        <div className="space-y-6">
          <h3 className="font-display font-black text-xl text-[#17131F] flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#B7FF26] border border-black animate-pulse" />
            Upcoming Scheduled Events
          </h3>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2].map(n => (
                <div key={n} className="h-64 bg-gray-100 rounded-2xl border-2 border-[#17131F] animate-pulse" />
              ))}
            </div>
          ) : upcoming.length === 0 ? (
            <div className="p-8 bg-white border-2 border-[#17131F] rounded-2xl text-center shadow-[3px_3px_0px_0px_#17131F]">
              <p className="font-bold text-sm text-[#17131F]">No upcoming events scheduled right now. Check back soon!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {upcoming.map((evt) => (
                <div
                  key={evt._id}
                  className="bg-white border-[3px] border-[#17131F] rounded-2xl overflow-hidden shadow-[6px_6px_0px_0px_#17131F] flex flex-col justify-between"
                >
                  <div className="p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase px-2.5 py-1 bg-[#B7FF26] text-[#17131F] rounded-md border border-[#17131F]">
                        {evt.eventMode} • {evt.venue}
                      </span>
                      <span className="text-xs font-bold text-gray-600 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#6325E8]" />
                        {new Date(evt.eventDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>

                    <h4 className="font-display font-black text-2xl text-[#17131F] leading-snug">
                      {evt.title}
                    </h4>

                    <p className="text-gray-600 text-xs leading-relaxed line-clamp-2">
                      {evt.description}
                    </p>

                    {evt.speakerName && (
                      <div className="flex items-center gap-2 pt-2 border-t border-gray-100 text-xs font-semibold text-gray-700">
                        <User className="w-3.5 h-3.5 text-[#6325E8]" />
                        <span>Speaker: <strong>{evt.speakerName}</strong> ({evt.speakerDesignation})</span>
                      </div>
                    )}
                  </div>

                  <div className="p-6 pt-0 flex items-center justify-between gap-3">
                    <Link
                      to={`/events/${evt.slug}`}
                      className="flex-1 btn-brutal-purple py-2.5 px-4 rounded-xl text-xs uppercase text-center flex items-center justify-center gap-1.5"
                    >
                      Register Now (2-Step Meetup)
                      <ArrowRight className="w-3.5 h-3.5 text-[#B7FF26]" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* PAST FEATURED EVENT: Cloud Quest 26 Nov 2026 */}
        {past.length > 0 && (
          <div className="space-y-4 pt-6 border-t-2 border-gray-200">
            <h3 className="font-display font-black text-xl text-[#17131F] flex items-center gap-2">
              <Award className="w-5 h-5 text-[#6325E8]" />
              Completed Milestone Events
            </h3>

            <div className="bg-[#FFFEFA] border-[3px] border-[#17131F] rounded-2xl p-6 sm:p-7 shadow-[6px_6px_0px_0px_#17131F] flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 bg-[#FFD329] text-[#17131F] rounded border border-[#17131F]">
                  Completed on 26 Nov 2026 • 100+ Learners
                </span>
                <h4 className="font-display font-black text-2xl text-[#17131F]">
                  Cloud Quest – The First Step into AWS
                </h4>
                <p className="text-gray-600 text-xs max-w-2xl font-medium">
                  Led by Jaineet Deora, Cloud Support Engineer at AWS. Covered EC2, Lambda, S3, RDS, IAM, and Amazon Bedrock with live web hosting demo.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/events/cloud-quest-the-first-step-into-aws"
                  className="btn-brutal-white px-4 py-2.5 rounded-xl text-xs uppercase font-bold"
                >
                  View Details
                </Link>
                <Link
                  to="/certifications"
                  className="btn-brutal-lime px-4 py-2.5 rounded-xl text-xs uppercase font-black flex items-center gap-1"
                >
                  <Award className="w-3.5 h-3.5 text-[#17131F]" />
                  Download Certificate
                </Link>
              </div>
            </div>
          </div>
        )}

      </div>
    </section>
  );
};
