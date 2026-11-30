import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Linkedin, ArrowRight } from 'lucide-react';
import api from '../../api/axios';
import { SectionHeading } from '../common/grid/SectionHeading';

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
    <section className="py-20 lg:py-24 bg-[#171C26] border-b border-white/15 bg-grid-pattern">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <SectionHeading
            badge="Institutional Mentorship"
            title="ACADEMIC LEADERSHIP."
            subtitle="Guiding student builders in cloud engineering and AWS technical certifications under the Department of Computer Science & Engineering, AIMT."
            tag="Governing Faculty"
            className="mb-0"
          />

          <Link
            to="/team"
            className="btn-secondary self-start md:self-auto shrink-0"
          >
            <span>Full Leadership Roster</span>
            <ArrowRight className="w-4 h-4 text-[#A855F7]" />
          </Link>
        </div>

        {/* 3 Leadership Profiles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {loading ? (
            [1, 2, 3].map(n => (
              <div key={n} className="h-80 bg-[#1B2230] border border-white/10 animate-pulse" />
            ))
          ) : (
            team.map((member) => (
              <div
                key={member._id}
                className="bg-[#1B2230] border border-white/15 p-6 sm:p-7 flex flex-col justify-between hover:border-white/30 transition-all duration-200 group"
              >
                <div className="space-y-4">
                  {/* Photo frame with sharp border */}
                  <div className="w-24 h-24 bg-[#11151D] border border-white/20 overflow-hidden relative">
                    {member.profileImage ? (
                      <img
                        src={member.profileImage}
                        alt={member.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          e.currentTarget.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div
                      className={`w-full h-full flex items-center justify-center font-mono font-bold text-xl text-white bg-[#A855F7]/20 ${
                        member.profileImage ? 'hidden' : 'flex'
                      }`}
                    >
                      {member.name.charAt(0)}
                    </div>
                  </div>

                  {/* Profile Details */}
                  <div className="space-y-1">
                    <span className="font-mono text-[10px] text-[#A855F7] uppercase tracking-widest font-bold block">
                      {member.designation}
                    </span>
                    <h3 className="font-mono font-bold text-xl text-white uppercase tracking-tight">
                      {member.name}
                    </h3>
                    <p className="text-xs text-text-secondary flex items-center gap-1.5 pt-0.5">
                      <Building2 className="w-3.5 h-3.5 text-white/40 shrink-0" />
                      <span className="truncate">{member.department}</span>
                    </p>
                  </div>

                  <p className="text-xs text-text-muted leading-relaxed line-clamp-3">
                    {member.biography || 'Guiding student builders at AIMT Lucknow in cloud computing and AWS.'}
                  </p>
                </div>

                {member.linkedIn && (
                  <div className="pt-4 mt-6 border-t border-white/10 flex items-center justify-between text-xs font-mono">
                    <a
                      href={member.linkedIn}
                      target="_blank"
                      rel="noreferrer"
                      className="text-text-secondary hover:text-[#A855F7] transition-colors flex items-center gap-1.5"
                    >
                      <Linkedin className="w-3.5 h-3.5" />
                      <span>Academic Profile</span>
                    </a>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

      </div>
    </section>
  );
};

export default TeamPreviewSection;
