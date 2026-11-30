import React from 'react';
import { HeroSection } from '../components/home/HeroSection';
import { WhatWeDoSection } from '../components/home/WhatWeDoSection';
import { UpcomingEventsSection } from '../components/home/UpcomingEventsSection';
import { StatsSection } from '../components/home/StatsSection';
import { TeamPreviewSection } from '../components/home/TeamPreviewSection';
import { GalleryPreviewSection } from '../components/home/GalleryPreviewSection';
import { CommunitySection } from '../components/home/CommunitySection';

export const Home = () => {
  return (
    <div>
      <HeroSection />
      <StatsSection />
      <WhatWeDoSection />
      <UpcomingEventsSection />
      <TeamPreviewSection />
      <GalleryPreviewSection />
      <CommunitySection />
    </div>
  );
};
