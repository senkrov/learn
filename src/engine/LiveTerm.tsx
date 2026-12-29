import React from 'react';

export interface LiveTermProps {
  termId: string;
  accent?: 'primary' | 'secondary' | 'pass' | 'fg';
  activeTerm: string | null;
  onHoverTerm: (id: string | null) => void;
  children: React.ReactNode;
}

/**
 * Inline live-coupled prose phrase that illuminates its matching physical vector,
 * shadow, or curve on the 60fps `<canvas>` stage when hovered or tapped.
 */
export const LiveTerm: React.FC<LiveTermProps> = ({
  termId,
  accent = 'primary',
  activeTerm,
  onHoverTerm,
  children,
}) => {
  const isActive = activeTerm === termId;
  const colorVar =
    accent === 'secondary'
      ? 'var(--diagram-secondary)'
      : accent === 'pass'
        ? 'var(--status-pass)'
        : accent === 'fg'
          ? 'var(--fg)'
          : 'var(--accent-active)';

  return (
    <span
      role="presentation"
      tabIndex={0}
      onMouseEnter={() => onHoverTerm(termId)}
      onMouseLeave={() => onHoverTerm(null)}
      onFocus={() => onHoverTerm(termId)}
      onBlur={() => onHoverTerm(null)}
      onClick={() => onHoverTerm(isActive ? null : termId)}
      style={{
        color: colorVar,
        borderBottomColor: colorVar,
        backgroundColor: isActive
          ? `color-mix(in srgb, ${colorVar} 16%, transparent)`
          : 'transparent',
      }}
      className="learn-live-term learn-focus inline px-0.5 border-b border-dashed cursor-pointer transition-colors"
    >
      {children}
    </span>
  );
};
