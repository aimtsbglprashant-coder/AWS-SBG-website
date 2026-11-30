import React from 'react';
import { ExternalLink, MessageCircle, Linkedin, Instagram, Calendar, ArrowUpRight, Sparkles } from 'lucide-react';
import { SectionHeading } from '../common/grid/SectionHeading';

// Meetup Custom Icon SVG
const MeetupIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <path d="M19.435 6.666c-.287-.584-.716-1.077-1.246-1.432-.53-.356-1.144-.555-1.78-.58-.636-.024-1.268.125-1.83.433-.563.308-1.03.771-1.353 1.341l-.226.4-.226-.4c-.324-.57-.79-1.033-1.353-1.341-.563-.308-1.194-.457-1.83-.433-.636.025-1.25.224-1.78.58-.53.355-.959.848-1.246 1.432-.288.585-.429 1.238-.41 1.892.02.655.2 1.291.522 1.845.322.555.777 1.018 1.32 1.344.543.327 1.164.5 1.8.502.636.003 1.262-.164 1.815-.483.553-.32 1.008-.781 1.32-1.336l.068-.12.068.12c.312.555.767 1.016 1.32 1.336.553.319 1.179.486 1.815.483.636-.002 1.257-.175 1.8-.502.543-.326.998-.789 1.32-1.344.322-.554.502-1.19.522-1.845.02-.654-.122-1.307-.41-1.892zm-7.435 5.334c-.828 0-1.5-.672-1.5-1.5s.672-1.5 1.5-1.5 1.5.672 1.5 1.5-.672 1.5-1.5 1.5z" />
  </svg>
);

export const COMMUNITY_CHANNELS = [
  {
    name: 'Meetup Chapter',
    tag: 'Official Events & RSVPs',
    url: 'https://www.meetup.com/aws-sbg-at-ambalika-institute-of-management-and-technology/',
    description: 'RSVP for upcoming hands-on masterclasses, cloud architectural bootcamps, and official AWS meetup sessions.',
    action: 'View Meetup Events',
    icon: Calendar,
    accentColor: '#FF9800',
    glowClass: 'hover:border-[#FF9800]/50 hover:shadow-glow-orange/20',
    badgeClass: 'text-[#FF9800] bg-[#FF9800]/10 border-[#FF9800]/30',
  },
  {
    name: 'WhatsApp Community',
    tag: 'Direct Builder Chat',
    url: 'https://chat.whatsapp.com/L1Cp713PfCd6lZZAiRO58x',
    description: 'Join real-time builder discussions, instant study group collaborations, project sharing, and community alerts.',
    action: 'Join WhatsApp Group',
    icon: MessageCircle,
    accentColor: '#A855F7',
    glowClass: 'hover:border-[#A855F7]/50 hover:shadow-glow-purple/20',
    badgeClass: 'text-[#C084FC] bg-[#A855F7]/10 border-[#A855F7]/30',
  },
  {
    name: 'LinkedIn Network',
    tag: 'Professional Community',
    url: 'https://www.linkedin.com/company/aws-student-builder-group-at-ambalika-institute-of-management-and-technology/',
    description: 'Connect with fellow student builders, track career milestones, industry speakers, and professional achievements.',
    action: 'Connect on LinkedIn',
    icon: Linkedin,
    accentColor: '#EC45E8',
    glowClass: 'hover:border-[#EC45E8]/50 hover:shadow-glow-magenta/20',
    badgeClass: 'text-[#F472B6] bg-[#EC45E8]/10 border-[#EC45E8]/30',
  },
  {
    name: 'Instagram Stories',
    tag: 'Campus Culture & Moments',
    url: 'https://www.instagram.com/sbg_at_aimt',
    description: 'Follow our workshop highlights, behind-the-scenes event reels, hackathon memories, and team spotlights.',
    action: 'Follow @sbg_at_aimt',
    icon: Instagram,
    accentColor: '#A855F7',
    glowClass: 'hover:border-[#A855F7]/50 hover:shadow-glow-purple/20',
    badgeClass: 'text-[#C084FC] bg-[#A855F7]/10 border-[#A855F7]/30',
  },
];

export const CommunitySection = () => {
  return (
    <section className="py-16 sm:py-20 border-b border-white/15 bg-[#11151D] relative overflow-hidden">
      
      {/* Background Grid Lines */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-12">
        
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 border-b border-white/15 pb-8">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/[0.04] border border-white/20">
              <span className="w-2 h-2 bg-[#A855F7]" />
              <span className="font-mono text-xs uppercase tracking-widest text-[#B8C0CC]">
                COMMUNITY CHANNELS
              </span>
            </div>
            <h2 className="font-mono font-bold text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight uppercase">
              CONNECT & GROW.
            </h2>
            <p className="font-mono text-xs sm:text-sm text-text-secondary leading-relaxed">
              Stay connected with our AWS SBG community. Get updates about upcoming events, workshops, hands-on sessions, projects, and learning opportunities.
            </p>
          </div>

          {/* Tagline Pill */}
          <div className="flex items-center gap-2 p-3 bg-[#1B2230] border border-white/15 font-mono text-xs text-white">
            <Sparkles className="w-4 h-4 text-[#A855F7] shrink-0" />
            <span className="tracking-wider uppercase font-semibold text-text-primary">
              Learn • Build • Connect • Grow
            </span>
          </div>
        </div>

        {/* 4 Community Channel Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {COMMUNITY_CHANNELS.map((channel) => {
            const Icon = channel.icon;
            return (
              <a
                key={channel.name}
                href={channel.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`group bg-[#1B2230] border border-white/15 p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 ${channel.glowClass}`}
              >
                <div className="space-y-4">
                  
                  {/* Top Row: Icon & Tag */}
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 bg-[#171C26] border border-white/15 flex items-center justify-center text-white group-hover:text-white transition-colors">
                      <Icon className="w-5 h-5 text-[#A855F7] group-hover:scale-110 transition-transform" />
                    </div>
                    <span className={`font-mono text-[9px] uppercase tracking-wider px-2 py-0.5 border ${channel.badgeClass}`}>
                      {channel.tag}
                    </span>
                  </div>

                  {/* Channel Title & Description */}
                  <div className="space-y-2">
                    <h3 className="font-mono font-bold text-lg text-white uppercase tracking-tight group-hover:text-[#A855F7] transition-colors flex items-center gap-1.5">
                      <span>{channel.name}</span>
                    </h3>
                    <p className="text-xs text-text-secondary leading-relaxed font-normal">
                      {channel.description}
                    </p>
                  </div>

                </div>

                {/* Bottom Action Link */}
                <div className="pt-6 mt-4 border-t border-white/10 flex items-center justify-between font-mono text-xs text-[#A855F7] group-hover:text-white transition-colors">
                  <span className="font-semibold uppercase tracking-wider">{channel.action}</span>
                  <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>

              </a>
            );
          })}
        </div>

        {/* Bottom Banner Note */}
        <div className="p-4 sm:p-5 bg-[#171C26] border border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-text-secondary">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 bg-[#A855F7]" />
            <span className="text-white font-bold uppercase tracking-wider">
              AWS Student Builder Group at AIMT
            </span>
            <span className="text-white/20 hidden sm:inline">•</span>
            <span className="text-text-muted hidden sm:inline">
              Open to all passionate student builders, developers, and cloud architects
            </span>
          </div>

          <a
            href="https://chat.whatsapp.com/L1Cp713PfCd6lZZAiRO58x"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary py-2 px-4 text-xs shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Join WhatsApp Community</span>
          </a>
        </div>

      </div>

    </section>
  );
};

export default CommunitySection;
