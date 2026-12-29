import React from 'react';
import type { LessonGlyphId } from '../../types/curriculum';

interface LessonGlyphProps {
  glyphId: LessonGlyphId;
  className?: string;
}

export const LessonGlyph: React.FC<LessonGlyphProps> = ({ glyphId, className = '' }) => {
  const baseCls = `w-10 h-10 flex items-center justify-center shrink-0 opacity-85 group-hover:opacity-100 transition-opacity ${className}`;

  if (glyphId === 'false-positive-grid') {
    return (
      <div className={baseCls} aria-hidden="true">
        <svg viewBox="0 0 36 36" className="w-8 h-8" fill="none">
          <circle cx="9" cy="10" r="2.3" fill="var(--status-pass)" />
          <circle cx="18" cy="10" r="2.1" fill="var(--diagram-secondary)" opacity="0.9" />
          <circle cx="27" cy="10" r="2.1" fill="var(--diagram-secondary)" opacity="0.9" />
          <circle cx="9" cy="18" r="2.1" fill="var(--diagram-secondary)" opacity="0.9" />
          <circle cx="18" cy="18" r="2" fill="currentColor" opacity="0.22" />
          <circle cx="27" cy="18" r="2" fill="currentColor" opacity="0.22" />
          <circle cx="9" cy="26" r="2" fill="currentColor" opacity="0.22" />
          <circle cx="18" cy="26" r="2" fill="currentColor" opacity="0.22" />
          <circle cx="27" cy="26" r="2" fill="currentColor" opacity="0.22" />
          <circle
            cx="9"
            cy="10"
            r="4.8"
            stroke="var(--status-pass)"
            strokeWidth="1.2"
          />
        </svg>
      </div>
    );
  }

  if (glyphId === 'queue-hockey-stick') {
    return (
      <div className={baseCls} aria-hidden="true">
        <svg viewBox="0 0 36 36" className="w-8 h-8" fill="none">
          <line x1="6" y1="29" x2="30" y2="29" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
          <line x1="26" y1="7" x2="26" y2="29" stroke="var(--diagram-secondary)" strokeDasharray="2 2" strokeWidth="1.1" />
          <path
            d="M6 27.5 C 14 27, 20 25, 23 19 C 24.4 15.5, 25.3 11, 25.8 7"
            stroke="var(--accent-systems)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="23.5" cy="17.5" r="2.4" fill="var(--accent-systems)" />
        </svg>
      </div>
    );
  }

  if (glyphId === 'compounding-wedge') {
    return (
      <div className={baseCls} aria-hidden="true">
        <svg viewBox="0 0 36 36" className="w-8 h-8" fill="none">
          <path
            d="M6 28 C 15 27, 23 21, 30 7 L 30 17 C 23 24, 15 27.5, 6 28 Z"
            fill="var(--diagram-secondary)"
            fillOpacity="0.22"
          />
          <path
            d="M6 28 C 15 27, 23 21, 30 7"
            stroke="var(--accent-money)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M6 28 C 15 27.5, 23 24, 30 17"
            stroke="var(--diagram-secondary)"
            strokeWidth="1.6"
            strokeDasharray="2.5 2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className={baseCls} aria-hidden="true">
      <svg viewBox="0 0 36 36" className="w-8 h-8" fill="none">
        <path
          d="M7 11 C 14 11, 15 9, 21 9"
          stroke="var(--accent-ai)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M7 19 C 14 19, 15 9, 21 9"
          stroke="var(--accent-ai)"
          strokeOpacity="0.55"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M7 26 C 14 26, 15 17, 21 17"
          stroke="currentColor"
          strokeOpacity="0.3"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <rect x="22" y="7" width="9" height="4" rx="1.5" fill="var(--accent-ai)" />
        <rect x="22" y="15" width="4.5" height="4" rx="1.5" fill="currentColor" fillOpacity="0.35" />
        <rect x="22" y="23" width="2.5" height="4" rx="1.2" fill="currentColor" fillOpacity="0.22" />
      </svg>
    </div>
  );
};
