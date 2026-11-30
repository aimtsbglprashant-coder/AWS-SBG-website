import React, { useState, useEffect } from 'react';
import { Building2, Linkedin, ShieldCheck, Sparkles, Crown, ArrowRight, User } from 'lucide-react';
import api from '../api/axios';
import { SectionHeading } from '../components/common/grid/SectionHeading';
import { studentLeader as defaultLeader, coreTeams as defaultCoreTeams } from '../data/teamData';

export const Team = () => {
  const [institutionalTeam, setInstitutionalTeam] = useState([]);
  const [studentLeader, setStudentLeader] = useState(defaultLeader);
  const [coreTeams, setCoreTeams] = useState(defaultCoreTeams);
  const [loading, setLoading] = useState(true);
  const [selectedDepartment, setSelectedDepartment] = useState('all');

  useEffect(() => {
    const fetchTeamData = async () => {
      try {
        setLoading(true);
        // Strictly 3 institutional profiles
        const mentorRes = await api.get('/api/team');
        if (mentorRes.data?.team && mentorRes.data.team.length > 0) {
          setInstitutionalTeam(mentorRes.data.team);
        }

        // Student teams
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

  const filteredTeams = selectedDepartment === 'all'
    ? coreTeams
    : coreTeams.filter(t => t.id === selectedDepartment);

  return (
    <div className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20 bg-grid-subtle">
      
      {/* SECTION 1: Academic Mentorship & Institutional Governance (PRIMARY STRICT FOCUS) */}
      <section className="space-y-10">
        <SectionHeading
          badge="Governing Authority"
          title="INSTITUTIONAL LEADERSHIP."
          subtitle="Department of Computer Science & Engineering, Ambalika Institute of Management & Technology. Providing strategic oversight, academic accreditation, and industry mentorship."
          tag="Faculty Governance"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {loading ? (
            [1, 2, 3].map(n => (
              <div key={n} className="h-96 bg-[#1B2230] border border-white/10 animate-pulse" />
            ))
          ) : (
            institutionalTeam.map((member, idx) => {
              const accent = idx === 0 ? '#A855F7' : idx === 1 ? '#EC45E8' : '#FF9800';

              return (
                <div
                  key={member._id}
                  className="bg-[#1B2230] border border-white/15 p-7 flex flex-col justify-between hover:border-white/30 transition-all duration-200 group relative overflow-hidden"
                >
                  {/* Top Subtle Accent Strip */}
                  <div
                    className="absolute top-0 left-0 right-0 h-[2px]"
                    style={{ backgroundColor: accent }}
                  />

                  <div className="space-y-5">
                    {/* Editorial Photo Frame */}
                    <div className="w-28 h-28 bg-[#11151D] border border-white/20 overflow-hidden relative mx-auto">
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
                        className={`w-full h-full flex items-center justify-center font-mono font-bold text-2xl text-white ${
                          member.profileImage ? 'hidden' : 'flex'
                        }`}
                        style={{ backgroundColor: `${accent}20` }}
                      >
                        {member.name.charAt(0)}
                      </div>
                    </div>

                    {/* Metadata */}
                    <div className="text-center space-y-1.5">
                      <span
                        className="font-mono text-[10px] uppercase tracking-widest font-bold px-2 py-0.5 border inline-block"
                        style={{ color: accent, borderColor: `${accent}40`, backgroundColor: `${accent}10` }}
                      >
                        {member.designation}
                      </span>
                      <h3 className="font-mono font-bold text-xl sm:text-2xl text-white uppercase tracking-tight">
                        {member.name}
                      </h3>
                      <p className="font-mono text-xs text-text-secondary flex items-center justify-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-white/40" />
                        <span>{member.department}</span>
                      </p>
                    </div>

                    <p className="text-xs text-text-muted leading-relaxed font-normal text-center">
                      {member.biography || 'Guiding student builders at AIMT Lucknow in cloud computing and AWS.'}
                    </p>
                  </div>

                  {member.linkedIn && (
                    <div className="pt-4 mt-6 border-t border-white/10 flex justify-center font-mono text-xs">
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
              );
            })
          )}
        </div>
      </section>

      {/* SECTION 2: Student Builder Group Leader */}
      <section className="space-y-6">
        <SectionHeading
          badge="Chapter Leadership"
          title="STUDENT CHAPTER LEAD."
          subtitle="Directing community operations, technical workshops, and cloud initiatives across AIMT campus."
          tag="Community Operations"
        />

        <div className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 flex flex-col md:flex-row items-center gap-8 relative overflow-hidden">
          <div className="w-32 h-32 sm:w-36 sm:h-36 bg-[#11151D] border border-white/20 overflow-hidden shrink-0 relative">
            {studentLeader.profileImage ? (
              <img
                src={studentLeader.profileImage}
                alt={studentLeader.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-mono text-3xl text-[#A855F7] font-bold">
                {studentLeader.name.charAt(0)}
              </div>
            )}
            <div className="absolute bottom-1 right-1 w-3 h-3 bg-[#A855F7]" />
          </div>

          <div className="space-y-2.5 text-center md:text-left flex-1 font-mono">
            <span className="text-[10px] text-[#A855F7] uppercase tracking-widest font-bold px-2 py-0.5 border border-[#A855F7]/30 bg-[#A855F7]/10 inline-block">
              {studentLeader.role || studentLeader.designation}
            </span>
            <h3 className="font-bold text-2xl sm:text-3xl text-white uppercase tracking-tight">
              {studentLeader.name}
            </h3>
            <p className="text-xs text-text-secondary">
              {studentLeader.organization} • {studentLeader.institution || 'AIMT Lucknow'}
              {studentLeader.year && ` • ${studentLeader.year} (${studentLeader.branch})`}
            </p>
            <p className="text-xs text-text-muted max-w-2xl leading-relaxed pt-1">
              {studentLeader.description || 'Responsible for coordinating with faculty advisors, overseeing functional departments, and directing event execution.'}
            </p>

            {studentLeader.linkedIn && (
              <div className="pt-2">
                <a
                  href={studentLeader.linkedIn}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary py-1.5 px-3 text-xs inline-flex items-center gap-1.5"
                >
                  <Linkedin className="w-3.5 h-3.5 text-[#A855F7]" />
                  <span>Connect on LinkedIn</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 3: The 6 Functional Department Teams */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span className="font-mono text-[10px] text-[#A855F7] uppercase tracking-widest font-bold">
              Functional Teams
            </span>
            <h2 className="font-mono font-bold text-2xl sm:text-3xl text-white uppercase tracking-tight mt-1">
              Core Departments
            </h2>
          </div>

          {/* Department Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full text-xs font-mono uppercase">
            <button
              onClick={() => setSelectedDepartment('all')}
              className={`px-3 py-1.5 border transition-all shrink-0 cursor-pointer ${
                selectedDepartment === 'all'
                  ? 'bg-[#A855F7] border-[#A855F7] text-white font-bold'
                  : 'bg-[#1B2230] border-white/15 text-text-secondary hover:text-white'
              }`}
            >
              All ({coreTeams.length})
            </button>
            {coreTeams.map(t => (
              <button
                key={t.id}
                onClick={() => setSelectedDepartment(t.id)}
                className={`px-3 py-1.5 border transition-all shrink-0 cursor-pointer ${
                  selectedDepartment === t.id
                    ? 'bg-[#A855F7] border-[#A855F7] text-white font-bold'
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
          {filteredTeams.map((team) => (
            <div
              key={team.id}
              className="bg-[#1B2230] border border-white/15 p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
                <div>
                  <h3 className="font-mono font-bold text-xl text-white uppercase tracking-tight">
                    {team.name}
                  </h3>
                  <p className="text-xs text-text-secondary font-normal mt-0.5">
                    {team.description}
                  </p>
                </div>
                <span className="font-mono text-[10px] uppercase text-text-muted px-2.5 py-1 border border-white/10 self-start sm:self-auto">
                  {(team.members?.length || 0) + 2} Members
                </span>
              </div>

              {/* Head & Co-Head Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Head */}
                <div className="bg-[#11151D] border border-white/10 p-4 flex items-center gap-4">
                  <div className="w-14 h-14 bg-[#171C26] border border-white/15 overflow-hidden shrink-0">
                    {team.head.profileImage ? (
                      <img src={team.head.profileImage} alt={team.head.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-mono font-bold text-lg text-white">
                        {team.head.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="font-mono text-xs min-w-0 flex-1">
                    <span className="text-[9px] text-[#A855F7] uppercase tracking-wider font-bold">Team Head</span>
                    <h4 className="font-bold text-white uppercase truncate text-sm">{team.head.name}</h4>
                    <p className="text-text-secondary text-[11px]">{team.head.year} • {team.head.branch}</p>
                  </div>
                </div>

                {/* Co-Head */}
                <div className="bg-[#11151D] border border-white/10 p-4 flex items-center gap-4">
                  <div className="w-14 h-14 bg-[#171C26] border border-white/15 overflow-hidden shrink-0">
                    {team.coHead.profileImage ? (
                      <img src={team.coHead.profileImage} alt={team.coHead.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-mono font-bold text-lg text-white">
                        {team.coHead.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="font-mono text-xs min-w-0 flex-1">
                    <span className="text-[9px] text-[#EC45E8] uppercase tracking-wider font-bold">Co-Head</span>
                    <h4 className="font-bold text-white uppercase truncate text-sm">{team.coHead.name}</h4>
                    <p className="text-text-secondary text-[11px]">{team.coHead.year} • {team.coHead.branch}</p>
                  </div>
                </div>
              </div>

              {/* Members */}
              {team.members && team.members.length > 0 && (
                <div className="pt-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-text-muted block mb-3">
                    Associate Builders ({team.members.length})
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {team.members.map((m, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-[#11151D] border border-white/10 flex items-center gap-3 font-mono text-xs"
                      >
                        <div className="w-9 h-9 bg-[#171C26] border border-white/15 overflow-hidden shrink-0">
                          {m.profileImage ? (
                            <img src={m.profileImage} alt={m.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-xs text-white">
                              {m.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h5 className="font-bold text-white uppercase truncate text-[11px]">{m.name}</h5>
                          <p className="text-[9px] text-text-muted truncate">{m.year} • {m.branch}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

    </div>
  );
};

export default Team;
