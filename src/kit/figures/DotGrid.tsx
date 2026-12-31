import React from 'react';
import { toneVar, type Tone } from '../model';
import { useElementSize } from './Figure';

export interface DotGroup {
  n: number;
  tone: Tone;
  /** Rendered as an outline-only ring (e.g. cleared / unaffected people). */
  faint?: boolean;
}

export interface DotGridProps {
  groups: DotGroup[];
  /** Total dots; any remainder after the groups renders faint. */
  total?: number;
}

/**
 * Icon array: one dot per individual, filled in reading order by group. Counting
 * whole people (instead of percentages) makes rare probabilities intuitive.
 */
export const DotGrid: React.FC<DotGridProps> = ({ groups, total }) => {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const sum = groups.reduce((a, g) => a + Math.max(0, Math.round(g.n)), 0);
  const count = Math.max(total ?? sum, sum);

  const w = Math.max(1, size.width);
  const h = Math.max(1, size.height);
  let cols = Math.max(1, Math.round(Math.sqrt((count * w) / h)));
  let rows = Math.ceil(count / cols);
  while (rows * (w / (cols + 1)) >= h && cols < count) {
    cols += 1;
    rows = Math.ceil(count / cols);
  }
  const cell = Math.min(w / cols, h / rows);
  const r = Math.max(1.2, cell * 0.36);
  const offX = (w - cols * cell) / 2;

  const dots: React.ReactNode[] = [];
  let i = 0;
  const push = (g: DotGroup | null, key: string) => {
    const cx = offX + (i % cols) * cell + cell / 2;
    const cy = Math.floor(i / cols) * cell + cell / 2;
    const color = g ? toneVar(g.tone) : 'var(--muted)';
    const faint = !g || g.faint;
    dots.push(
      <circle
        key={key}
        cx={cx}
        cy={cy}
        r={r}
        fill={faint ? 'none' : color}
        stroke={faint ? color : 'none'}
        strokeOpacity={faint ? 0.38 : undefined}
        strokeWidth={faint ? Math.max(0.8, r * 0.28) : undefined}
        style={{ transition: 'fill 260ms, stroke 260ms' }}
      />
    );
    i += 1;
  };
  groups.forEach((g, gi) => {
    for (let k = 0; k < Math.round(g.n); k += 1) push(g, `${gi}-${k}`);
  });
  while (i < count) push(null, `rest-${i}`);

  return (
    <div ref={ref} className="absolute inset-0">
      {size.width > 0 ? (
        <svg width={size.width} height={size.height} className="block" aria-hidden="true">
          {dots}
        </svg>
      ) : null}
    </div>
  );
};
