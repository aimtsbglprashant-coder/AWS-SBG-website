import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Users, Award, ChevronRight } from 'lucide-react';
import api from '../../api/axios';
import { SectionHeading } from '../common/grid/SectionHeading';
import { MemberPortrait } from '../common/MemberPortrait';
import { studentLeader as defaultLeader, coreTeams as defaultCoreTeams } from '../../data/teamData';

const ACCENT_CYCLE = ['#A855F7', '#EC45E8', '#FF9800'];

export const CoreLeadershipSection = ({
  initialLeader,
  initialTeams,
  initialSummary
}) => {
  const navigate = useNavigate();
  const [leader, setLeader] = useState(initialLeader || defaultLeader);
  const [teams, setTeams] = useState(initialTeams || defaultCoreTeams);
  const [summary, setSummary] = useState(
    initialSummary || {
      totalDepartments: defaultCoreTeams.length,
      totalMembers: defaultCoreTeams.reduce((acc, t) => acc + (t.members?.length || 0) + 2, 1)
    }
  );

  useEffect(() => {
    if (initialLeader) setLeader(initialLeader);
    if (initialTeams && initialTeams.length > 0) setTeams(initialTeams);
    if (initialSummary) setSummary(initialSummary);
  }, [initialLeader, initialTeams, initialSummary]);

  useEffect(() => {
    if (initialLeader && initialTeams) return;
    let active = true;
    const fetchStudentLeadership = async () => {
      try {
        const res = await api.get('/api/team/student-teams');
        if (!active || !res.data?.success) return;
        if (res.data.leader) setLeader(res.data.leader);
        if (res.data.teams?.length > 0) setTeams(res.data.teams);
        if (res.data.summary) setSummary(res.data.summary);
      } catch (err) {
        console.warn('Using default student leadership data:', err);
      }
    };
    fetchStudentLeadership();
    return () => {
      active = false;
    };
  }, [initialLeader, initialTeams]);

  const targetRoute = '/team#student-chapter-leads';

  const handleNavigate = () => {
    navigate(targetRoute);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      navigate(targetRoute);
    }
  };

  return (
    <section
      onClick={handleNavigate}
      onKeyDown={handleKeyDown}
      role="link"
      tabIndex={0}
      aria-label="Core Leadership — view Student Chapter Leads and Core Teams"
      className="py-20 lg:py-24 bg-[#11151D] border-b border-white/15 cursor-pointer group/section focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <SectionHeading
            badge="Chapter Operations"
            title="Core leadership."
            subtitle="Led by the AWS SBG Leader and core department heads driving hands-on workshops, engineering labs, design, and community operations at AIMT."
            tag="Student Chapter Leads"
            className="mb-0"
          />

          <Link
            to={targetRoute}
            onClick={(e) => e.stopPropagation()}
            className="btn-secondary self-start md:self-auto shrink-0"
          >
            <span>Explore student chapter leads</span>
            <ArrowRight className="w-4 h-4 text-[#A855F7]" />
          </Link>
        </div>

        {/* SBG Leader Spotlight Card */}
        <div className="bg-[#1B2230] border border-white/15 group-hover/section:border-[#A855F7]/60 hover:border-[#A855F7] transition-all duration-200 p-6 sm:p-7 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#A855F7]" />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 flex-1 min-w-0">
              <div className="relative shrink-0">
                <MemberPortrait
                  src={leader.profileImage}
                  name={leader.name}
                  accent="#A855F7"
                  className="w-24 h-28 sm:w-28 sm:h-32"
                  initialsClassName="text-2xl"
                />
                <div className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 bg-[#A855F7]" />
              </div>

              <div className="space-y-2 text-center sm:text-left min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span className="font-sans text-xs font-semibold px-2.5 py-0.5 border border-[#A855F7]/40 bg-[#A855F7]/10 text-[#A855F7]">
                    {leader.role || leader.designation || 'AWS Student Builder Group Leader'}
                  </span>
                  {leader.year && (
                    <span className="font-sans text-xs text-text-muted">
                      {leader.year}
                      {leader.branch ? ` • ${leader.branch}` : ''}
                    </span>
                  )}
                </div>

                <h3 className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight">
                  {leader.name}
                </h3>

                <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed line-clamp-2">
                  {leader.description ||
                    'Leading student cloud initiatives, technical workshops, and AWS community operations at AIMT Lucknow.'}
                </p>
              </div>
            </div>

            <div className="flex sm:flex-row md:flex-col items-center md:items-end justify-between gap-3 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-white/10 md:pl-6 shrink-0">
              <div className="flex items-center gap-4 text-xs font-sans">
                <div className="text-left md:text-right">
                  <span className="block text-text-muted">Departments</span>
                  <span className="font-display font-bold text-lg text-white">
                    {summary.totalDepartments || teams.length}
                  </span>
                </div>
                <div className="h-8 w-px bg-white/10" />
                <div className="text-left md:text-right">
                  <span className="block text-text-muted">Core builders</span>
                  <span className="font-display font-bold text-lg text-[#FF9800]">
                    {summary.totalMembers || 0}+
                  </span>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A855F7] group-hover/section:translate-x-0.5 transition-transform">
                <span>View chapter leads</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </div>
        </div>

        {/* Core Team Members / Department Leads Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {teams.map((team, idx) => {
            const accent = ACCENT_CYCLE[idx % ACCENT_CYCLE.length];
            const head = team.head || {};
            const coHead = team.coHead || {};
            const totalInTeam = (team.members?.length || 0) + (head.name ? 1 : 0) + (coHead.name ? 1 : 0);

            return (
              <div
                key={team.id || team.name}
                className="bg-[#1B2230] border border-white/15 hover:border-white/35 transition-all duration-200 p-4 flex flex-col justify-between gap-4 relative overflow-hidden"
              >
                <div
                  className="absolute top-0 left-0 right-0 h-[2px]"
                  style={{ backgroundColor: accent }}
                />

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-sans text-xs font-semibold truncate"
                      style={{ color: accent }}
                    >
                      {team.name.replace(' Team', '')}
                    </span>
                    <span className="font-sans text-xs text-text-muted shrink-0">
                      {totalInTeam} members
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <MemberPortrait
                      src={head.profileImage}
                      name={head.name || team.name}
                      accent={accent}
                      className="w-16 h-20 shrink-0"
                      initialsClassName="text-lg"
                    />

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <span className="font-sans text-xs text-text-muted block">Team head</span>
                      <h4 className="font-display font-bold text-sm sm:text-base text-white truncate">
                        {head.name}
                      </h4>
                      <p className="font-sans text-xs text-text-secondary truncate">
                        {head.year}
                        {head.branch ? ` • ${head.branch}` : ''}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs font-sans">
                  <span className="text-text-muted truncate">
                    Co-head:{' '}
                    <span className="text-text-secondary font-medium">
                      {coHead.name || 'Core Team'}
                    </span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#A855F7] shrink-0" />
                </div>
              </div>
            );
          })}

          {/* 8th Summary Card: Direct Call-to-Action to Student Chapter Leads */}
          <div className="bg-[#1B2230] border border-[#A855F7]/40 hover:border-[#A855F7] transition-all duration-200 p-5 flex flex-col justify-between gap-4 relative overflow-hidden">
            <div className="space-y-2.5">
              <div className="w-9 h-9 bg-[#A855F7]/15 border border-[#A855F7]/40 flex items-center justify-center">
                <Users className="w-4 h-4 text-[#A855F7]" />
              </div>
              <h4 className="font-display font-bold text-base text-white leading-snug">
                Full chapter roster &amp; core teams
              </h4>
              <p className="font-sans text-xs text-text-secondary leading-relaxed">
                Explore all {summary.totalDepartments || teams.length} functional departments, team leads, and associate builders.
              </p>
            </div>

            <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-[#A855F7]">
              <span className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" />
                <span>Student chapter leads</span>
              </span>
              <ArrowRight className="w-4 h-4 group-hover/section:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CoreLeadershipSection;
