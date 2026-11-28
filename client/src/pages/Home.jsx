import React from 'react';
import { HeroSection } from '../components/home/HeroSection';
import { WhatWeDoSection } from '../components/home/WhatWeDoSection';
import { UpcomingEventsSection } from '../components/home/UpcomingEventsSection';
import { StatsSection } from '../components/home/StatsSection';
import { TeamPreviewSection } from '../components/home/TeamPreviewSection';
import { AchievementsPreviewSection } from '../components/home/AchievementsPreviewSection';
import { GalleryPreviewSection } from '../components/home/GalleryPreviewSection';

export const Home = () => {
  return (
    <div>
      <HeroSection />
      <StatsSection />
      <WhatWeDoSection />
      <UpcomingEventsSection />
      <TeamPreviewSection />
      <AchievementsPreviewSection />
      <GalleryPreviewSection />
    </div>
  );
};
