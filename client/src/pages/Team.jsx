import React, { useState, useEffect } from 'react';
import {
  Building2,
  Linkedin,
  ShieldCheck,
  Sparkles,
  Users,
  Crown,
  Star,
  ExternalLink,
  Layers,
  GraduationCap
} from 'lucide-react';
import api from '../api/axios';
import { studentLeader as defaultLeader, coreTeams as defaultCoreTeams } from '../data/teamData';

// Safe image component with graceful fallback
const MemberAvatar = ({ src, name, size = 'md', className = '', accentColor = '#6325E8' }) => {
  const [hasError, setHasError] = useState(false);

  const sizeClasses = {
    sm: 'w-10 h-10 text-xs',
    md: 'w-14 h-14 text-lg',
    lg: 'w-18 h-18 sm:w-20 sm:h-20 text-xl',
    xl: 'w-28 h-28 sm:w-32 sm:h-32 text-3xl'
  };

  const initial = name ? name.trim().charAt(0).toUpperCase() : '?';

  return (
    <div
      className={`${sizeClasses[size] || sizeClasses.md} rounded-2xl bg-[#FFFEFA] border-2 border-[#17131F] shadow-[3px_3px_0px_0px_#17131F] overflow-hidden shrink-0 flex items-center justify-center relative ${className}`}
    >
      {src && !hasError ? (
        <img
          src={src}
          alt={name}
          onError={() => setHasError(true)}
          className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
          loading="lazy"
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center font-display font-black text-white"
          style={{ backgroundColor: accentColor }}
        >
          {initial}
        </div>
      )}
    </div>
  );
};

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
        // 1. Fetch institutional leadership (strictly 3 positions)
        const mentorRes = await api.get('/api/team');
        if (mentorRes.data?.team && mentorRes.data.team.length > 0) {
          setInstitutionalTeam(mentorRes.data.team);
        }

        // 2. Fetch student builder teams (Leader + 6 Functional Teams)
        const studentRes = await api.get('/api/team/student-teams');
        if (studentRes.data?.leader) {
          setStudentLeader(studentRes.data.leader);
        }
        if (studentRes.data?.teams && studentRes.data.teams.length > 0) {
          setCoreTeams(studentRes.data.teams);
        }
      } catch (err) {
        console.warn('Using default team data due to API error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchTeamData();
  }, []);

  const filteredTeams = selectedDepartment === 'all'
    ? coreTeams
    : coreTeams.filter(t => t.id === selectedDepartment);

  const totalMembersCount = coreTeams.reduce((acc, t) => acc + (t.members?.length || 0) + 2, 1);

  return (
    <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
      
      {/* Page Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 bg-[#6325E8] text-white border-2 border-[#17131F] px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_0px_#17131F]">
          <Sparkles className="w-3.5 h-3.5 text-[#B7FF26]" />
          <span>AWS Builder Group • AIMT Lucknow Chapter</span>
        </div>
        <h1 className="font-display font-black text-4xl sm:text-5xl lg:text-6xl text-[#17131F] tracking-tight">
          Leadership & Core Team
        </h1>
        <p className="text-gray-700 text-sm sm:text-base font-semibold leading-relaxed max-w-2xl mx-auto">
          The student-led technical community driving cloud innovation, hands-on workshops, and AWS certifications at Ambalika Institute of Management & Technology.
        </p>

        {/* Community Stats Strip */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <span className="px-3 py-1 bg-white border-2 border-[#17131F] rounded-full text-xs font-black shadow-[2px_2px_0px_0px_#17131F]">
            🏛️ 3 Institutional Mentors
          </span>
          <span className="px-3 py-1 bg-[#FFD329] border-2 border-[#17131F] rounded-full text-xs font-black shadow-[2px_2px_0px_0px_#17131F]">
            ⚡ 1 Student Leader
          </span>
          <span className="px-3 py-1 bg-[#B7FF26] text-[#17131F] border-2 border-[#17131F] rounded-full text-xs font-black shadow-[2px_2px_0px_0px_#17131F]">
            🚀 {coreTeams.length} Functional Teams
          </span>
          <span className="px-3 py-1 bg-white border-2 border-[#17131F] rounded-full text-xs font-black shadow-[2px_2px_0px_0px_#17131F]">
            👥 {totalMembersCount} Dedicated Builders
          </span>
        </div>
      </div>

      {/* SECTION 1: Academic Mentorship & Institutional Leadership */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b-2 border-[#17131F] pb-3">
          <div>
            <div className="inline-block bg-[#FFD329] text-[#17131F] border border-[#17131F] px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider mb-1">
              Department of Computer Science & Engineering
            </div>
            <h2 className="font-display font-black text-2xl sm:text-3xl text-[#17131F]">
              Institutional Mentorship & Governance
            </h2>
          </div>
          <span className="text-xs font-black uppercase text-gray-500 hidden sm:inline">
            Academic Advisors
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {loading ? (
            [1, 2, 3].map(n => (
              <div key={n} className="h-80 bg-gray-100 rounded-3xl border-2 border-[#17131F] animate-pulse" />
            ))
          ) : (
            institutionalTeam.map((member) => (
              <div
                key={member._id}
                className="bg-white border-[3px] border-[#17131F] rounded-3xl p-7 shadow-[6px_6px_0px_0px_#17131F] flex flex-col justify-between hover:translate-y-[-4px] transition-all"
              >
                <div className="space-y-4">
                  <MemberAvatar
                    src={member.profileImage}
                    name={member.name}
                    size="xl"
                    className="mx-auto"
                    accentColor="#6325E8"
                  />

                  <div className="text-center space-y-1">
                    <span className="text-[11px] font-black uppercase px-3 py-0.5 rounded-full bg-[#FFD329] text-[#17131F] border border-[#17131F] inline-block mb-1 shadow-[1px_1px_0px_0px_#17131F]">
                      {member.designation}
                    </span>
                    <h3 className="font-display font-black text-2xl text-[#17131F]">
                      {member.name}
                    </h3>
                    <p className="text-xs font-bold text-gray-500 flex items-center justify-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-[#6325E8]" />
                      <span>{member.department}</span>
                    </p>
                  </div>

                  <p className="text-gray-600 text-xs sm:text-sm leading-relaxed font-medium text-center">
                    {member.biography || member.bio}
                  </p>
                </div>

                {(member.linkedIn || member.linkedinUrl) && (
                  <div className="pt-4 mt-6 border-t border-gray-100 flex justify-center">
                    <a
                      href={member.linkedIn || member.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-brutal-white px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
                    >
                      <Linkedin className="w-4 h-4 text-[#6325E8]" />
                      <span>LinkedIn Profile</span>
                    </a>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* SECTION 2: Student Builder Group Leader */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b-2 border-[#17131F] pb-3">
          <div>
            <div className="inline-block bg-[#B7FF26] text-[#17131F] border border-[#17131F] px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider mb-1">
              Community Leadership
            </div>
            <h2 className="font-display font-black text-2xl sm:text-3xl text-[#17131F]">
              Student Builder Group Leader
            </h2>
          </div>
          <span className="text-xs font-black uppercase text-gray-500 hidden sm:inline">
            Chapter Head
          </span>
        </div>

        <div className="bg-white border-[3px] border-[#17131F] rounded-3xl p-6 sm:p-8 shadow-[8px_8px_0px_0px_#17131F] relative overflow-hidden">
          <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-8">
            
            {/* Leader Image Avatar */}
            <div className="relative group shrink-0">
              <MemberAvatar
                src={studentLeader.profileImage}
                name={studentLeader.name}
                size="xl"
                className="w-32 h-32 sm:w-40 sm:h-40 rounded-3xl border-[3px] shadow-[6px_6px_0px_0px_#17131F]"
                accentColor="#6325E8"
              />
              <div className="absolute -bottom-2 -right-2 bg-[#FFD329] text-[#17131F] p-2 rounded-xl border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F]">
                <Crown className="w-5 h-5 text-[#17131F]" />
              </div>
            </div>

            <div className="space-y-2 text-center md:text-left flex-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#B7FF26] text-[#17131F] border border-[#17131F] text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_#17131F]">
                <Star className="w-3.5 h-3.5 text-[#6325E8]" />
                <span>{studentLeader.role || studentLeader.designation}</span>
              </div>
              <h3 className="font-display font-black text-3xl sm:text-4xl text-[#17131F]">
                {studentLeader.name}
              </h3>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-xs font-bold text-gray-700">
                <span className="text-[#6325E8]">{studentLeader.organization}</span>
                <span>•</span>
                <span>{studentLeader.institution || 'AIMT Lucknow'}</span>
                {studentLeader.year && (
                  <>
                    <span>•</span>
                    <span className="px-2 py-0.5 rounded bg-gray-100 border border-[#17131F] text-[11px] font-black">
                      {studentLeader.year} ({studentLeader.branch})
                    </span>
                  </>
                )}
              </div>
              <p className="text-gray-600 text-xs sm:text-sm leading-relaxed font-medium max-w-2xl pt-1">
                {studentLeader.description || studentLeader.biography} Responsible for coordinating with academic leadership, overseeing all 6 functional departments, and directing event execution and AWS community initiatives across campus.
              </p>

              {studentLeader.linkedIn && (
                <div className="pt-2">
                  <a
                    href={studentLeader.linkedIn}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 bg-[#FFFEFA] hover:bg-gray-100 text-[#17131F] text-xs font-black uppercase px-3.5 py-1.5 rounded-xl border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F]"
                  >
                    <Linkedin className="w-3.5 h-3.5 text-[#6325E8]" />
                    <span>Connect on LinkedIn</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: The 6 Core Student Functional Teams */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[#17131F] pb-4">
          <div>
            <div className="inline-block bg-[#6325E8] text-white border border-[#17131F] px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider mb-1">
              Core Team Structure
            </div>
            <h2 className="font-display font-black text-2xl sm:text-3xl text-[#17131F]">
              Functional Department Teams
            </h2>
            <p className="text-gray-600 text-xs sm:text-sm font-semibold mt-1">
              The selected heads, co-heads, and builder members driving each division of the student community.
            </p>
          </div>

          {/* Quick Department Filter */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
            <button
              onClick={() => setSelectedDepartment('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider border-2 border-[#17131F] transition-all cursor-pointer shrink-0 ${
                selectedDepartment === 'all'
                  ? 'bg-[#17131F] text-white shadow-[2px_2px_0px_0px_#B7FF26]'
                  : 'bg-white text-[#17131F] hover:bg-gray-100 shadow-[2px_2px_0px_0px_#17131F]'
              }`}
            >
              All Teams ({coreTeams.length})
            </button>
            {coreTeams.map(team => (
              <button
                key={team.id}
                onClick={() => setSelectedDepartment(team.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider border-2 border-[#17131F] transition-all cursor-pointer shrink-0 ${
                  selectedDepartment === team.id
                    ? 'bg-[#6325E8] text-white shadow-[2px_2px_0px_0px_#17131F]'
                    : 'bg-white text-[#17131F] hover:bg-gray-100 shadow-[2px_2px_0px_0px_#17131F]'
                }`}
              >
                {team.name.replace(' Team', '')}
              </button>
            ))}
          </div>
        </div>

        {/* Teams Display Grid */}
        <div className="space-y-10">
          {filteredTeams.map((team, idx) => (
            <div
              key={team.id}
              className="bg-white border-[3px] border-[#17131F] rounded-3xl p-6 sm:p-8 shadow-[6px_6px_0px_0px_#17131F] relative overflow-hidden"
            >
              {/* Department Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-6 border-b-2 border-[#17131F]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#17131F] text-white font-black text-sm flex items-center justify-center border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#B7FF26]">
                    0{coreTeams.findIndex(t => t.id === team.id) + 1}
                  </div>
                  <div>
                    <h3 className="font-display font-black text-2xl text-[#17131F]">
                      {team.name}
                    </h3>
                    <p className="text-xs text-gray-500 font-semibold">
                      {team.description}
                    </p>
                  </div>
                </div>

                <div className="self-start sm:self-auto">
                  <span className="px-3 py-1 rounded-full bg-gray-100 border border-[#17131F] text-[11px] font-black uppercase tracking-wider text-[#17131F]">
                    {(team.members?.length || 0) + 2} Total Members
                  </span>
                </div>
              </div>

              {/* Heads Row - Prominent Photo Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
                
                {/* Head Card with Photo */}
                <div className="bg-[#FFFEFA] border-2 border-[#17131F] rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0px_0px_#17131F] flex items-center gap-4 hover:translate-x-0.5 hover:translate-y-0.5 transition-all">
                  <MemberAvatar
                    src={team.head.profileImage}
                    name={team.head.name}
                    size="lg"
                    accentColor="#6325E8"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#6325E8] text-white text-[10px] font-black uppercase tracking-wider mb-1 shadow-[1px_1px_0px_0px_#17131F]">
                      <span>⚡</span>
                      <span>Team Head</span>
                    </div>
                    <h4 className="font-display font-black text-lg sm:text-xl text-[#17131F] truncate">
                      {team.head.name}
                    </h4>
                    <p className="text-xs font-bold text-gray-600">
                      {team.head.year} • <span className="text-[#6325E8] font-black">{team.head.branch}</span>
                    </p>
                    {team.head.designation && (
                      <p className="text-[11px] text-gray-500 font-semibold truncate mt-0.5">
                        {team.head.designation}
                      </p>
                    )}
                  </div>
                  {team.head.linkedIn && (
                    <a
                      href={team.head.linkedIn}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-xl border border-[#17131F] bg-white hover:bg-gray-100 text-[#6325E8] shadow-[2px_2px_0px_0px_#17131F] self-center"
                      title="LinkedIn"
                    >
                      <Linkedin className="w-4 h-4" />
                    </a>
                  )}
                </div>

                {/* Co-Head Card with Photo */}
                <div className="bg-[#FFFEFA] border-2 border-[#17131F] rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0px_0px_#17131F] flex items-center gap-4 hover:translate-x-0.5 hover:translate-y-0.5 transition-all">
                  <MemberAvatar
                    src={team.coHead.profileImage}
                    name={team.coHead.name}
                    size="lg"
                    accentColor="#FFD329"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFD329] text-[#17131F] border border-[#17131F] text-[10px] font-black uppercase tracking-wider mb-1 shadow-[1px_1px_0px_0px_#17131F]">
                      <span>★</span>
                      <span>Co-Head</span>
                    </div>
                    <h4 className="font-display font-black text-lg sm:text-xl text-[#17131F] truncate">
                      {team.coHead.name}
                    </h4>
                    <p className="text-xs font-bold text-gray-600">
                      {team.coHead.year} • <span className="text-[#6325E8] font-black">{team.coHead.branch}</span>
                    </p>
                    {team.coHead.designation && (
                      <p className="text-[11px] text-gray-500 font-semibold truncate mt-0.5">
                        {team.coHead.designation}
                      </p>
                    )}
                  </div>
                  {team.coHead.linkedIn && (
                    <a
                      href={team.coHead.linkedIn}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-xl border border-[#17131F] bg-white hover:bg-gray-100 text-[#6325E8] shadow-[2px_2px_0px_0px_#17131F] self-center"
                      title="LinkedIn"
                    >
                      <Linkedin className="w-4 h-4" />
                    </a>
                  )}
                </div>

              </div>

              {/* Members Section with Rich Photo Cards */}
              <div>
                <div className="text-[11px] font-black uppercase text-gray-500 tracking-wider mb-4 flex items-center gap-2">
                  <span className="text-dark font-black">Team Members ({team.members?.length || 0})</span>
                  <div className="h-px bg-gray-200 flex-1"></div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
                  {(team.members || []).map((member, mIdx) => (
                    <div
                      key={member._id || mIdx}
                      className="bg-[#FFFEFA] border-2 border-[#17131F] rounded-2xl p-3 shadow-[3px_3px_0px_0px_#17131F] hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-3 group"
                    >
                      {/* Member Photo Avatar */}
                      <MemberAvatar
                        src={member.profileImage}
                        name={member.name}
                        size="sm"
                        accentColor="#B7FF26"
                        className="group-hover:border-[#6325E8] transition-colors"
                      />
                      
                      <div className="min-w-0 flex-1">
                        <div className="font-extrabold text-xs text-[#17131F] truncate group-hover:text-[#6325E8] transition-colors">
                          {member.name}
                        </div>
                        <div className="text-[10px] font-bold text-gray-500 truncate">
                          {member.designation || 'Core Builder'}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-gray-100 border border-gray-300 text-gray-700">
                            {member.year}
                          </span>
                          <span className="text-[9px] font-black text-[#6325E8]">
                            {member.branch}
                          </span>
                        </div>
                      </div>

                      {member.linkedIn && (
                        <a
                          href={member.linkedIn}
                          target="_blank"
                          rel="noreferrer"
                          className="text-gray-400 hover:text-[#6325E8] p-1"
                        >
                          <Linkedin className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>

            </div>
          ))}
        </div>
      </section>

    </div>
  );
};

export default Team;
