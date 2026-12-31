import React, { useLayoutEffect, useRef, useState } from 'react';
import { toneVar, type Tone } from '../model';

export function useElementSize<T extends HTMLElement>(): [
  React.RefObject<T | null>,
  { width: number; height: number },
] {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      setSize((prev) =>
        Math.abs(prev.width - r.width) < 0.5 && Math.abs(prev.height - r.height) < 0.5
          ? prev
          : { width: r.width, height: r.height }
      );
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

export interface ReadoutItem {
  label: string;
  value: string;
  tone?: Tone;
}

export interface FigureProps {
  title?: string;
  readout?: ReadoutItem[];
  /** Accessible summary of what the figure currently shows. */
  label: string;
  children: React.ReactNode;
}

/**
 * Open, borderless figure frame: quiet title + live readout above a body that
 * fills the remaining stage height. No cards, no boxes — just the shared plane.
 */
export const Figure: React.FC<FigureProps> = ({ title, readout, label, children }) => (
  <figure role="group" aria-label={label} className="h-full w-full flex flex-col m-0">
    {title || readout ? (
      <figcaption className="shrink-0 mb-3 lg:mb-5 flex flex-col gap-2">
        {title ? (
          <div className="font-serif-editorial text-[15px] lg:text-[17px] font-medium text-[var(--fg)] leading-tight">
            {title}
          </div>
        ) : null}
        {readout ? (
          <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono-tabular text-[11.5px] lg:text-[12.5px]" aria-live="polite">
            {readout.map((r) => (
              <span key={r.label} className="whitespace-nowrap text-[var(--muted)]">
                {r.label}{' '}
                <span className="font-semibold tabular-nums" style={{ color: toneVar(r.tone ?? 'fg') }}>
                  {r.value}
                </span>
              </span>
            ))}
          </div>
        ) : null}
      </figcaption>
    ) : null}
    <div className="relative flex-1 min-h-0">{children}</div>
  </figure>
);
