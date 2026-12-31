import React from 'react';
import { toneVar, type Tone } from '../model';

export interface BarItem {
  id: string;
  label: string;
  value: number;
  /** Text shown at the bar end; defaults to the value. */
  display?: string;
  tone?: Tone;
}

export interface BarsProps {
  items: BarItem[];
  max?: number;
}

/** Horizontal bar race with animated widths: the default for distributions. */
export const Bars: React.FC<BarsProps> = ({ items, max }) => {
  const top = max ?? Math.max(1e-9, ...items.map((i) => i.value));
  return (
    <div className="absolute inset-0 flex flex-col justify-center" role="list">
      {items.map((it) => {
        const color = toneVar(it.tone ?? 'accent');
        const pct = Math.max(0, Math.min(1, it.value / top)) * 100;
        return (
          <div
            key={it.id}
            role="listitem"
            className="grid items-center gap-3 min-h-0"
            style={{ flex: '1 1 0', maxHeight: 52, gridTemplateColumns: 'minmax(4.5rem, 7.5rem) 1fr 4.2rem' }}
          >
            <span className="font-mono-tabular text-[12.5px] lg:text-[14px] text-[var(--fg)] truncate text-right">{it.label}</span>
            <span className="relative h-[42%] min-h-[6px] max-h-[22px]">
              <span className="absolute inset-y-0 left-0 right-0 rounded-[3px] bg-[var(--diagram-grid)]" />
              <span
                className="absolute inset-y-0 left-0 rounded-[3px]"
                style={{
                  width: `${pct}%`,
                  backgroundColor: color,
                  opacity: 0.86,
                  transition: 'width 320ms cubic-bezier(.2,.8,.2,1), background-color 200ms',
                }}
              />
            </span>
            <span className="font-mono-tabular text-[12.5px] lg:text-[13.5px] font-semibold tabular-nums" style={{ color }}>
              {it.display ?? it.value.toFixed(2)}
            </span>
          </div>
        );
      })}
    </div>
  );
};
