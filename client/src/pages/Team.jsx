import React, { useState, useEffect } from 'react';
import { Building2, Linkedin, ShieldCheck, Sparkles, Users, Crown, Star, CheckCircle, ChevronRight, Layers } from 'lucide-react';
import api from '../api/axios';
import { studentLeader, coreTeams } from '../data/teamData';

export const Team = () => {
  const [institutionalTeam, setInstitutionalTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDepartment, setSelectedDepartment] = useState('all');

  useEffect(() => {
    const fetchTeam = async () => {
      try {
        const res = await api.get('/api/team');
        if (res.data?.team) {
          setInstitutionalTeam(res.data.team);
        }
      } catch (err) {
        console.error('Failed to load institutional leadership:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTeam();
  }, []);

  const filteredTeams = selectedDepartment === 'all'
    ? coreTeams
    : coreTeams.filter(t => t.id === selectedDepartment);

  const totalMembersCount = coreTeams.reduce((acc, t) => acc + t.members.length + 2, 1);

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
            🚀 8 Functional Teams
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
              <div key={n} className="h-80 bg-gray-100 rounded-2xl border-2 border-[#17131F] animate-pulse" />
            ))
          ) : (
            institutionalTeam.map((member) => (
              <div
                key={member._id}
                className="bg-white border-[3px] border-[#17131F] rounded-3xl p-7 shadow-[6px_6px_0px_0px_#17131F] flex flex-col justify-between hover:translate-y-[-4px] transition-all"
              >
                <div className="space-y-4">
                  <div className="w-28 h-28 rounded-2xl bg-[#FFFEFA] border-[3px] border-[#17131F] shadow-[4px_4px_0px_0px_#17131F] overflow-hidden mx-auto">
                    <img
                      src={member.profileImage || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80'}
                      alt={member.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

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
                    {member.biography}
                  </p>
                </div>

                {member.linkedIn && (
                  <div className="pt-4 mt-6 border-t border-gray-100 flex justify-center">
                    <a
                      href={member.linkedIn}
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
            <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-2xl bg-[#6325E8] border-[3px] border-[#17131F] shadow-[5px_5px_0px_0px_#17131F] flex items-center justify-center shrink-0">
              <Crown className="w-16 h-16 text-[#B7FF26]" />
            </div>

            <div className="space-y-2 text-center md:text-left flex-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#B7FF26] text-[#17131F] border border-[#17131F] text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_#17131F]">
                <Star className="w-3.5 h-3.5 text-[#6325E8]" />
                <span>{studentLeader.role}</span>
              </div>
              <h3 className="font-display font-black text-3xl sm:text-4xl text-[#17131F]">
                {studentLeader.name}
              </h3>
              <p className="text-xs sm:text-sm font-bold text-[#6325E8]">
                {studentLeader.organization} • {studentLeader.institution}, {studentLeader.location}
              </p>
              <p className="text-gray-600 text-xs sm:text-sm leading-relaxed font-medium max-w-2xl pt-1">
                {studentLeader.description} Responsible for coordinating with academic leadership, overseeing all 8 functional departments, and directing event execution and AWS community initiatives across campus.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: The 8 Core Student Teams */}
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
              The selected heads, co-heads, and members driving each division of the student builder group.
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
                    {team.members.length + 2} Total Members
                  </span>
                </div>
              </div>

              {/* Heads Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                
                {/* Head Card */}
                <div className="bg-[#FFFEFA] border-2 border-[#17131F] rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0px_0px_#17131F] flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-[#6325E8] text-white border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F] flex items-center justify-center shrink-0 font-display font-black text-xl">
                    {team.head.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#6325E8] text-white text-[10px] font-black uppercase tracking-wider mb-1">
                      <span>⚡</span>
                      <span>Team Head</span>
                    </div>
                    <h4 className="font-display font-black text-lg text-[#17131F] truncate">
                      {team.head.name}
                    </h4>
                    <p className="text-xs font-bold text-gray-600">
                      {team.head.year} • <span className="text-[#6325E8]">{team.head.branch}</span>
                    </p>
                  </div>
                </div>

                {/* Co-Head Card */}
                <div className="bg-[#FFFEFA] border-2 border-[#17131F] rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0px_0px_#17131F] flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-[#FFD329] text-[#17131F] border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F] flex items-center justify-center shrink-0 font-display font-black text-xl">
                    {team.coHead.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFD329] text-[#17131F] border border-[#17131F] text-[10px] font-black uppercase tracking-wider mb-1">
                      <span>★</span>
                      <span>Co-Head</span>
                    </div>
                    <h4 className="font-display font-black text-lg text-[#17131F] truncate">
                      {team.coHead.name}
                    </h4>
                    <p className="text-xs font-bold text-gray-600">
                      {team.coHead.year} • <span className="text-[#6325E8]">{team.coHead.branch}</span>
                    </p>
                  </div>
                </div>

              </div>

              {/* Members Section */}
              <div>
                <div className="text-[11px] font-black uppercase text-gray-500 tracking-wider mb-3 flex items-center gap-2">
                  <span>Team Members ({team.members.length})</span>
                  <div className="h-px bg-gray-200 flex-1"></div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {team.members.map((member, mIdx) => (
                    <div
                      key={mIdx}
                      className="bg-white border-2 border-[#17131F] rounded-xl p-3 shadow-[2px_2px_0px_0px_#17131F] hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-3"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#B7FF26] text-[#17131F] border border-[#17131F] flex items-center justify-center shrink-0 font-black text-xs">
                        {member.name.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-extrabold text-xs text-[#17131F] truncate">
                          {member.name}
                        </div>
                        <div className="text-[10px] font-bold text-gray-500">
                          {member.year} • <span className="text-[#6325E8]">{member.branch}</span>
                        </div>
                      </div>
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
