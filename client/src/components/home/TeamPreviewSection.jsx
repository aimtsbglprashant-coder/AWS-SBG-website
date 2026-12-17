import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Building2, ArrowRight } from 'lucide-react';
import api from '../../api/axios';
import { SectionHeading } from '../common/grid/SectionHeading';
import { MemberPortrait } from '../common/MemberPortrait';
import { LinkedInConnectButton } from '../common/LinkedInConnectButton';

export const TeamPreviewSection = ({ initialTeam, initialLoading }) => {
  const [team, setTeam] = useState(initialTeam || []);
  const [loading, setLoading] = useState(initialLoading !== undefined ? initialLoading : true);

  useEffect(() => {
    if (initialTeam !== undefined) {
      setTeam(initialTeam);
      setLoading(Boolean(initialLoading));
      return;
    }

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
  }, [initialTeam, initialLoading]);

  return (
    <section className="py-20 lg:py-24 bg-[#171C26] border-b border-white/15 bg-grid-pattern">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <SectionHeading
            badge="Institutional Mentorship"
            title="Academic leadership."
            subtitle="Guiding student builders in cloud engineering and AWS technical certifications under the Department of Computer Science & Engineering, AIMT."
            tag="Governing Faculty"
            className="mb-0"
          />

          <Link
            to="/team"
            className="btn-secondary self-start md:self-auto shrink-0"
          >
            <span>Full leadership roster</span>
            <ArrowRight className="w-4 h-4 text-[#A855F7]" />
          </Link>
        </div>

        {/* 3 Leadership Profiles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {loading ? (
            [1, 2, 3].map((n) => (
              <div key={n} className="h-64 bg-[#1B2230] border border-white/10 animate-pulse" />
            ))
          ) : (
            team.map((member, idx) => {
              const accent = idx === 0 ? '#A855F7' : idx === 1 ? '#EC45E8' : '#FF9800';
              return (
                <div
                  key={member._id}
                  className="bg-[#1B2230] border border-white/15 p-6 flex flex-col justify-between hover:border-white/30 transition-all duration-200 group relative overflow-hidden"
                >
                  <div
                    className="absolute top-0 left-0 right-0 h-[2px]"
                    style={{ backgroundColor: accent }}
                  />

                  <div className="space-y-4">
                    {/* Executive Profile Header: Medium Portrait + Identity */}
                    <div className="flex items-start gap-4">
                      <MemberPortrait
                        src={member.profileImage}
                        name={member.name}
                        accent={accent}
                        className="w-24 h-28 shrink-0"
                        initialsClassName="text-2xl"
                      />

                      <div className="min-w-0 flex-1 space-y-1 pt-0.5">
                        <span
                          className="font-sans text-xs font-semibold block"
                          style={{ color: accent }}
                        >
                          {member.designation}
                        </span>
                        <h3 className="font-display font-bold text-lg sm:text-xl text-white tracking-tight leading-snug">
                          {member.name}
                        </h3>
                        <p className="text-xs text-text-secondary flex items-start gap-1.5 pt-0.5">
                          <Building2 className="w-3.5 h-3.5 text-text-muted shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{member.department}</span>
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-text-muted leading-relaxed line-clamp-3">
                      {member.biography ||
                        'Guiding student builders at AIMT Lucknow in cloud computing and AWS.'}
                    </p>
                  </div>

                  <div className="pt-4 mt-5 border-t border-white/10 flex items-center justify-between text-xs font-sans">
                    <LinkedInConnectButton
                      url={member.linkedIn}
                      name={member.name}
                      label="Connect on LinkedIn"
                      className="w-full"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
};

export default TeamPreviewSection;
