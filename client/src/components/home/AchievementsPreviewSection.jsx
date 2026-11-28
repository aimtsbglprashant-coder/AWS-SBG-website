import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Award, Trophy, ArrowRight } from 'lucide-react';
import api from '../../api/axios';

export const AchievementsPreviewSection = () => {
  const [achievements, setAchievements] = useState([]);

  useEffect(() => {
    const fetchAchievements = async () => {
      try {
        const res = await api.get('/api/achievements');
        if (res.data?.achievements) {
          setAchievements(res.data.achievements.slice(0, 3));
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchAchievements();
  }, []);

  if (achievements.length === 0) return null;

  return (
    <section className="py-20 bg-[#FFFEFA] border-b-[3px] border-[#17131F]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-block bg-[#B7FF26] text-[#17131F] border-2 border-[#17131F] px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_#17131F] mb-2">
              ★ Verified Milestones
            </div>
            <h2 className="font-display font-black text-3xl sm:text-4xl text-[#17131F]">
              Community Milestones & Achievements
            </h2>
          </div>

          <Link
            to="/achievements"
            className="btn-brutal-white px-4 py-2 rounded-xl text-xs uppercase flex items-center gap-1.5 self-start md:self-auto font-bold"
          >
            View All Achievements →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {achievements.map((ach) => (
            <div
              key={ach._id}
              className="bg-white border-[3px] border-[#17131F] rounded-2xl p-6 shadow-[5px_5px_0px_0px_#17131F] flex flex-col justify-between"
            >
              <div className="space-y-3">
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#FFD329] text-[#17131F] border border-[#17131F]">
                  {ach.category}
                </span>
                <h3 className="font-display font-black text-xl text-[#17131F] leading-snug">
                  {ach.title}
                </h3>
                <p className="text-gray-600 text-xs leading-relaxed font-medium">
                  {ach.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 text-[11px] font-bold text-gray-500">
                {new Date(ach.date).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
