import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import api from '../api/axios';
import { SectionHeading } from '../components/common/grid/SectionHeading';
import { MemberPortrait } from '../components/common/MemberPortrait';
import { LinkedInConnectButton } from '../components/common/LinkedInConnectButton';
import { studentLeader as defaultLeader, coreTeams as defaultCoreTeams } from '../data/teamData';

export const Team = () => {
  const { hash } = useLocation();
  const [institutionalTeam, setInstitutionalTeam] = useState([]);
  const [studentLeader, setStudentLeader] = useState(defaultLeader);
  const [coreTeams, setCoreTeams] = useState(defaultCoreTeams);
  const [loading, setLoading] = useState(true);
  const [selectedDepartment, setSelectedDepartment] = useState('all');

  useEffect(() => {
    if (!hash) return;
    const targetId = hash.slice(1);
    const frameId = requestAnimationFrame(() => {
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    return () => cancelAnimationFrame(frameId);
  }, [hash, loading]);

  useEffect(() => {
    const fetchTeamData = async () => {
      try {
        setLoading(true);
        const mentorRes = await api.get('/api/team');
        if (mentorRes.data?.team && mentorRes.data.team.length > 0) {
          setInstitutionalTeam(mentorRes.data.team);
        }

        const studentRes = await api.get('/api/team/student-teams');
        if (studentRes.data?.leader) {
          setStudentLeader(studentRes.data.leader);
        }
        if (studentRes.data?.teams && studentRes.data.teams.length > 0) {
          setCoreTeams(studentRes.data.teams);
        }
      } catch (err) {
        console.warn('Using default team data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTeamData();
  }, []);

  const filteredTeams =
    selectedDepartment === 'all'
      ? coreTeams
      : coreTeams.filter((t) => t.id === selectedDepartment);

  return (
    <div className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20 bg-grid-subtle">
      {/* SECTION 1: Academic Mentorship & Institutional Governance */}
      <section className="space-y-10">
        <SectionHeading
          badge="Governing Authority"
          title="Institutional leadership."
          subtitle="Department of Computer Science & Engineering, Ambalika Institute of Management & Technology. Providing strategic oversight, academic accreditation, and industry mentorship."
          tag="Faculty Governance"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {loading ? (
            [1, 2, 3].map((n) => (
              <div key={n} className="h-64 bg-[#1B2230] border border-white/10 animate-pulse" />
            ))
          ) : (
            institutionalTeam.map((member, idx) => {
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
                        eager
                        className="w-24 h-28 sm:w-28 sm:h-32 shrink-0"
                        initialsClassName="text-2xl"
                      />

                      <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
                        <span
                          className="font-sans text-xs font-semibold px-2 py-0.5 border inline-block"
                          style={{
                            color: accent,
                            borderColor: `${accent}40`,
                            backgroundColor: `${accent}10`
                          }}
                        >
                          {member.designation}
                        </span>
                        <h3 className="font-display font-bold text-lg sm:text-xl text-white tracking-tight leading-snug">
                          {member.name}
                        </h3>
                        <p className="font-sans text-xs text-text-secondary flex items-start gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-text-muted shrink-0 mt-0.5" />
                          <span>{member.department}</span>
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-text-muted leading-relaxed font-normal">
                      {member.biography ||
                        'Guiding student builders at AIMT Lucknow in cloud computing and AWS.'}
                    </p>
                  </div>

                  <div className="pt-4 mt-5 border-t border-white/10 flex items-center justify-between font-sans text-xs">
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
      </section>

      {/* SECTION 2: Student Builder Group Leader */}
      <section id="student-chapter-leads" className="space-y-6 scroll-mt-24">
        <SectionHeading
          badge="Chapter Leadership"
          title="Student chapter lead."
          subtitle="Directing community operations, technical workshops, and cloud initiatives across AIMT campus."
          tag="Community Operations"
        />

        <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-7 flex flex-col sm:flex-row items-center sm:items-start gap-6 relative overflow-hidden group">
          <div className="w-36 h-40 sm:w-40 sm:h-44 shrink-0 relative">
            <MemberPortrait
              src={studentLeader.profileImage}
              name={studentLeader.name}
              accent="#A855F7"
              className="w-full h-full"
              initialsClassName="text-3xl"
            />
            <div className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 bg-[#A855F7]" />
          </div>

          <div className="space-y-2.5 text-center sm:text-left flex-1 font-sans">
            <span className="text-xs text-[#A855F7] font-semibold px-2.5 py-0.5 border border-[#A855F7]/30 bg-[#A855F7]/10 inline-block">
              {studentLeader.role || studentLeader.designation}
            </span>
            <h3 className="font-display font-bold text-2xl text-white tracking-tight">
              {studentLeader.name}
            </h3>
            <p className="text-xs text-text-secondary">
              {studentLeader.organization} • {studentLeader.institution || 'AIMT Lucknow'}
              {studentLeader.year && ` • ${studentLeader.year} (${studentLeader.branch})`}
            </p>
            <p className="text-sm text-text-muted max-w-2xl leading-relaxed pt-0.5">
              {studentLeader.description ||
                'Responsible for coordinating with faculty advisors, overseeing functional departments, and directing event execution.'}
            </p>

            <div className="pt-2">
              <LinkedInConnectButton
                url={studentLeader.linkedIn}
                name={studentLeader.name}
                label="Connect on LinkedIn"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: The 6 Functional Department Teams */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span className="font-sans text-xs text-[#A855F7] font-semibold">
              Functional teams
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight mt-1">
              Core departments
            </h2>
          </div>

          {/* Department Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full text-xs font-sans">
            <button
              onClick={() => setSelectedDepartment('all')}
              className={`px-3 py-1.5 border transition-all shrink-0 cursor-pointer font-medium ${
                selectedDepartment === 'all'
                  ? 'bg-[#A855F7] border-[#A855F7] text-white font-semibold'
                  : 'bg-[#1B2230] border-white/15 text-text-secondary hover:text-white'
              }`}
            >
              All ({coreTeams.length})
            </button>
            {coreTeams.map((t) => (
              <button
                key={t.id}
                onClick={() => setSelectedDepartment(t.id)}
                className={`px-3 py-1.5 border transition-all shrink-0 cursor-pointer font-medium ${
                  selectedDepartment === t.id
                    ? 'bg-[#A855F7] border-[#A855F7] text-white font-semibold'
                    : 'bg-[#1B2230] border-white/15 text-text-secondary hover:text-white'
                }`}
              >
                {t.name.replace(' Team', '')}
              </button>
            ))}
          </div>
        </div>

        {/* Departments List */}
        <div className="space-y-8">
          {filteredTeams.map((team) => {
            const leads = [
              { roleLabel: 'Team head', accent: '#A855F7', person: team.head },
              { roleLabel: 'Co-head', accent: '#EC45E8', person: team.coHead }
            ].filter((entry) => Boolean(entry.person));

            return (
              <div
                key={team.id}
                className="bg-[#1B2230] border border-white/15 p-6 sm:p-7 space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
                  <div>
                    <h3 className="font-display font-bold text-xl text-white tracking-tight">
                      {team.name}
                    </h3>
                    <p className="text-sm text-text-secondary font-normal mt-0.5">
                      {team.description}
                    </p>
                  </div>
                  <span className="font-sans text-xs text-text-muted px-2.5 py-1 border border-white/10 self-start sm:self-auto">
                    {(team.members?.length || 0) + leads.length} members
                  </span>
                </div>

                {/* Head & Co-Head Compact Portrait Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {leads.map(({ roleLabel, accent, person }) => (
                    <div
                      key={`${team.id}-${roleLabel}`}
                      className="bg-[#11151D] border border-white/15 p-4 flex items-center gap-4 group relative overflow-hidden"
                    >
                      <div
                        className="absolute top-0 bottom-0 left-0 w-[2px]"
                        style={{ backgroundColor: accent }}
                      />
                      <MemberPortrait
                        src={person.profileImage}
                        name={person.name}
                        accent={accent}
                        className="w-20 h-24 sm:w-24 sm:h-24 shrink-0"
                        initialsClassName="text-xl"
                      />
                      <div className="font-sans text-xs min-w-0 flex-1 space-y-1">
                        <span
                          className="inline-block text-xs font-semibold"
                          style={{ color: accent }}
                        >
                          {roleLabel}
                        </span>
                        <h4 className="font-display font-bold text-white text-base truncate">
                          {person.name}
                        </h4>
                        <p className="text-text-secondary text-xs">
                          {person.year} • {person.branch}
                        </p>
                        <div className="pt-1.5">
                          <LinkedInConnectButton
                            url={person.linkedIn}
                            name={person.name}
                            label="Connect on LinkedIn"
                            compact
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Associate Builders: Crisp 80x80 Horizontal Member Cards */}
                {team.members && team.members.length > 0 && (
                  <div className="pt-1">
                    <span className="font-sans text-xs text-text-muted block mb-3 font-medium">
                      Associate builders ({team.members.length})
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {team.members.map((m, idx) => (
                        <div
                          key={m._id || idx}
                          className="p-3 bg-[#11151D] border border-white/15 hover:border-white/30 transition-colors flex items-center gap-3.5 group font-sans text-xs"
                        >
                          <MemberPortrait
                            src={m.profileImage}
                            name={m.name}
                            accent="#A855F7"
                            className="w-20 h-20 shrink-0"
                            initialsClassName="text-lg"
                          />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div>
                              <h5 className="font-display font-semibold text-white text-sm truncate">
                                {m.name}
                              </h5>
                              <p className="text-xs text-text-secondary truncate">
                                {m.year} • {m.branch}
                              </p>
                            </div>
                            <LinkedInConnectButton
                              url={m.linkedIn}
                              name={m.name}
                              compact
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default Team;
