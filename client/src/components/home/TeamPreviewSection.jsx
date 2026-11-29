import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Linkedin, ArrowRight, Crown, Users } from 'lucide-react';
import api from '../../api/axios';

export const TeamPreviewSection = () => {
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTeam = async () => {
      try {
        const res = await api.get('/api/team');
        if (res.data?.team) {
          setTeam(res.data.team);
        }
      } catch (err) {
        console.error('Failed to load team:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTeam();
  }, []);

  return (
    <section className="py-20 bg-[#FFFEFA] border-b-[3px] border-[#17131F]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-block bg-[#6325E8] text-white border-2 border-[#17131F] px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_#17131F] mb-2">
              ★ Institutional Mentorship & Governance
            </div>
            <h2 className="font-display font-black text-3xl sm:text-4xl text-[#17131F]">
              Institutional Leadership
            </h2>
            <p className="text-gray-600 text-xs sm:text-sm font-semibold mt-1">
              Guiding the AWS Student Builder Group under the Department of Computer Science & Engineering, AIMT.
            </p>
          </div>

          <Link
            to="/team"
            className="btn-brutal-white px-4 py-2 rounded-xl text-xs uppercase flex items-center gap-1.5 self-start md:self-auto font-bold"
          >
            Meet Full Leadership & Teams →
          </Link>
        </div>

        {/* 3 Leadership Profiles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {loading ? (
            [1, 2, 3].map(n => (
              <div key={n} className="h-72 bg-gray-100 rounded-2xl border-2 border-[#17131F] animate-pulse" />
            ))
          ) : (
            team.map((member) => (
              <div
                key={member._id}
                className="bg-white border-[3px] border-[#17131F] rounded-2xl p-6 shadow-[6px_6px_0px_0px_#17131F] flex flex-col justify-between hover:translate-y-[-4px] transition-all"
              >
                <div className="space-y-4">
                  <div className="w-20 h-20 rounded-2xl bg-[#FFFEFA] border-2 border-[#17131F] shadow-[3px_3px_0px_0px_#17131F] overflow-hidden">
                    <img
                      src={member.profileImage || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80'}
                      alt={member.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div>
                    <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded bg-[#FFD329] text-[#17131F] border border-[#17131F] inline-block mb-1.5">
                      {member.designation}
                    </span>
                    <h3 className="font-display font-black text-xl text-[#17131F]">
                      {member.name}
                    </h3>
                    <p className="text-[11px] font-bold text-gray-500 mt-0.5 flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-[#6325E8]" />
                      <span>{member.department}</span>
                    </p>
                  </div>

                  <p className="text-gray-600 text-xs leading-relaxed font-medium line-clamp-3">
                    {member.biography}
                  </p>
                </div>

                {member.linkedIn && (
                  <div className="pt-4 mt-4 border-t border-gray-100 flex justify-end">
                    <a
                      href={member.linkedIn}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#6325E8] hover:underline"
                    >
                      <Linkedin className="w-3.5 h-3.5" />
                      <span>Connect on LinkedIn</span>
                    </a>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Core Student Builder Teams Showcase Banner */}
        <div className="bg-[#FFFEFA] border-[3px] border-[#17131F] rounded-2xl p-6 sm:p-7 shadow-[6px_6px_0px_0px_#17131F] flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#6325E8] border-2 border-[#17131F] shadow-[3px_3px_0px_0px_#17131F] flex items-center justify-center shrink-0">
              <Crown className="w-7 h-7 text-[#B7FF26]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#B7FF26] text-[#17131F] border border-[#17131F]">
                  Student Builder Group Leader
                </span>
                <span className="text-xs font-bold text-gray-500">8 Functional Departments</span>
              </div>
              <h3 className="font-display font-black text-xl text-[#17131F] mt-1">
                Prashant Singh & 8 Core Builder Teams
              </h3>
              <p className="text-xs text-gray-600 font-semibold mt-0.5">
                50+ Dedicated Student Builders across Technical, Events, Design, Outreach, Media, Logistics & Discipline.
              </p>
            </div>
          </div>

          <Link
            to="/team"
            className="btn-brutal-purple px-5 py-3 rounded-xl text-xs uppercase flex items-center gap-2 shrink-0"
          >
            <span>View All Teams & Members</span>
            <ArrowRight className="w-4 h-4 text-[#B7FF26]" />
          </Link>
        </div>

      </div>
    </section>
  );
};

export default TeamPreviewSection;
