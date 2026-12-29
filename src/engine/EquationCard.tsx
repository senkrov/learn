import React from 'react';

export interface EquationPart {
  label: string;
  value: string;
  tone?: 'accent' | 'secondary' | 'pass' | 'warn' | 'muted' | 'fg';
  operatorBefore?: string;
  openParen?: boolean;
  closeParen?: boolean;
}

export interface EquationCardProps {
  title?: string;
  parts: EquationPart[];
  caption?: string;
}

function toneColor(tone: EquationPart['tone']): string {
  switch (tone) {
    case 'accent':
      return 'text-[var(--accent-active)]';
    case 'secondary':
      return 'text-[var(--diagram-secondary)]';
    case 'pass':
      return 'text-[var(--status-pass)]';
    case 'warn':
      return 'text-[var(--status-warn)]';
    case 'muted':
      return 'text-[var(--muted)]';
    default:
      return 'text-[var(--fg)]';
  }
}

/**
 * Open, borderless live equation strip: groups each leading operator and
 * structural parenthesis atomically with its term so operators never strand
 * at line-end on narrow viewports.
 */
export const EquationCard: React.FC<EquationCardProps> = ({
  title,
  parts,
  caption,
}) => {
  return (
    <div className="my-6 pl-4 border-l-2 border-[var(--accent-active)]/55">
      {title ? (
        <div className="text-[12px] font-medium text-[var(--muted)] mb-2.5">
          {title}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
        {parts.map((part, idx) => (
          <div key={idx} className="inline-flex items-center gap-2 shrink-0">
            {part.operatorBefore ? (
              <span className="font-mono-tabular text-[14px] font-medium text-[var(--muted)] select-none">
                {part.operatorBefore}
              </span>
            ) : null}
            {part.openParen ? (
              <span className="font-mono-tabular text-[16px] text-[var(--muted)]/80 select-none">
                (
              </span>
            ) : null}
            <div className="inline-flex flex-col">
              <span
                className={`font-mono-tabular text-[15px] font-semibold leading-tight tabular-nums whitespace-nowrap ${toneColor(part.tone)}`}
              >
                {part.value}
              </span>
              <span className="text-[11px] leading-snug text-[var(--muted)] whitespace-nowrap mt-0.5">
                {part.label}
              </span>
            </div>
            {part.closeParen ? (
              <span className="font-mono-tabular text-[16px] text-[var(--muted)]/80 select-none">
                )
              </span>
            ) : null}
          </div>
        ))}
      </div>

      {caption ? (
        <p className="mt-2.5 text-[13px] leading-[1.58] text-[var(--muted)]">
          {caption}
        </p>
      ) : null}
    </div>
  );
};
