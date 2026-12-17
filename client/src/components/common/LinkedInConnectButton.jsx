import React from 'react';
import { Linkedin, ExternalLink } from 'lucide-react';

const normalizeLinkedInUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

/**
 * Uniform LinkedIn Connect button for leadership, team heads, and associate builders.
 * Renders an active link when a LinkedIn URL is configured, or a muted unavailable state otherwise.
 */
export const LinkedInConnectButton = ({
  url,
  name = '',
  label = 'Connect on LinkedIn',
  compact = false,
  className = ''
}) => {
  const safeUrl = normalizeLinkedInUrl(url);

  if (!safeUrl) {
    return (
      <button
        type="button"
        disabled
        title={`LinkedIn profile for ${name || 'this member'} is not added yet`}
        aria-label={`LinkedIn profile for ${name || 'member'} unavailable`}
        className={`inline-flex items-center justify-center gap-1.5 border border-white/10 bg-[#171C26]/60 text-text-muted opacity-60 cursor-not-allowed font-sans text-xs font-medium ${
          compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
        } ${className}`}
      >
        <Linkedin className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? 'Connect' : label}</span>
      </button>
    );
  }

  return (
    <a
      href={safeUrl}
      target="_blank"
      rel="noreferrer"
      aria-label={`Connect with ${name || 'member'} on LinkedIn`}
      className={`inline-flex items-center justify-center gap-1.5 border border-white/15 bg-[#171C26] text-white hover:border-[#A855F7] hover:text-[#A855F7] transition-colors font-sans text-xs font-semibold ${
        compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
      } ${className}`}
    >
      <Linkedin className="w-3.5 h-3.5 text-[#0A66C2] shrink-0" />
      <span>{compact ? 'Connect' : label}</span>
      <ExternalLink className="w-3 h-3 opacity-70 shrink-0" />
    </a>
  );
};

export default LinkedInConnectButton;
