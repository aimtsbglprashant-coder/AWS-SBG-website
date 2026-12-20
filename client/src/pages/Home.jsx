import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { HeroSection } from '../components/home/HeroSection';
import { WhatWeDoSection } from '../components/home/WhatWeDoSection';
import { UpcomingEventsSection } from '../components/home/UpcomingEventsSection';
import { StatsSection } from '../components/home/StatsSection';
import { TeamPreviewSection } from '../components/home/TeamPreviewSection';
import { CoreLeadershipSection } from '../components/home/CoreLeadershipSection';
import { CommunitySection } from '../components/home/CommunitySection';

export const Home = () => {
  const [homeLoading, setHomeLoading] = useState(true);
  const [homeData, setHomeData] = useState({
    stats: {
      totalEvents: 0,
      totalRegistrations: 0,
      totalCertificates: 0,
      totalAttendance: 0
    },
    live: [],
    upcoming: [],
    past: [],
    team: [],
    studentLeader: null,
    coreTeams: null,
    studentSummary: null
  });

  useEffect(() => {
    let active = true;
    const loadHomeBootstrap = async () => {
      try {
        const [homeRes, studentRes] = await Promise.allSettled([
          api.get('/api/dashboard/home'),
          api.get('/api/team/student-teams')
        ]);

        if (!active) return;

        const homePayload =
          homeRes.status === 'fulfilled' && homeRes.value?.data?.success
            ? homeRes.value.data
            : {};
        const studentPayload =
          studentRes.status === 'fulfilled' && studentRes.value?.data?.success
            ? studentRes.value.data
            : {};

        setHomeData((prev) => ({
          stats: homePayload.stats || prev.stats,
          live: homePayload.live || [],
          upcoming: homePayload.upcoming || [],
          past: homePayload.past || [],
          team: homePayload.team || [],
          studentLeader: studentPayload.leader || null,
          coreTeams: studentPayload.teams || null,
          studentSummary: studentPayload.summary || null
        }));
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        if (active) setHomeLoading(false);
      }
    };
    loadHomeBootstrap();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <HeroSection />
      <StatsSection initialStats={homeData.stats} />
      <WhatWeDoSection />
      <UpcomingEventsSection
        initialLive={homeData.live}
        initialUpcoming={homeData.upcoming}
        initialPast={homeData.past}
        initialLoading={homeLoading}
      />
      <TeamPreviewSection
        initialTeam={homeData.team}
        initialLoading={homeLoading}
      />
      <CoreLeadershipSection
        initialLeader={homeData.studentLeader}
        initialTeams={homeData.coreTeams}
        initialSummary={homeData.studentSummary}
      />
      <CommunitySection />
    </div>
  );
};
