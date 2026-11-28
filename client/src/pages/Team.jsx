import React, { useState, useEffect } from 'react';
import { Building2, Linkedin, ShieldCheck } from 'lucide-react';
import api from '../api/axios';

export const Team = () => {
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
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTeam();
  }, []);

  return (
    <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-block bg-[#6325E8] text-white border-2 border-[#17131F] px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-[3px_3px_0px_0px_#17131F]">
          ★ Academic Governance
        </div>
        <h1 className="font-display font-black text-4xl sm:text-5xl text-[#17131F]">
          Institutional Leadership
        </h1>
        <p className="text-gray-700 text-sm sm:text-base font-semibold leading-relaxed">
          The AWS Student Builder Group at AIMT Lucknow is mentored and governed by the faculty leadership of the Department of Computer Science & Engineering.
        </p>
      </div>

      {/* Grid of ONLY 3 Positions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {loading ? (
          [1, 2, 3].map(n => (
            <div key={n} className="h-80 bg-gray-100 rounded-2xl border-2 border-[#17131F] animate-pulse" />
          ))
        ) : (
          team.map((member) => (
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
                  <span className="text-[11px] font-black uppercase px-3 py-0.5 rounded-full bg-[#FFD329] text-[#17131F] border border-[#17131F] inline-block mb-1">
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

    </div>
  );
};
