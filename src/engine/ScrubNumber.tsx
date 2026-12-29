import React, { useRef, useState } from 'react';
import { clamp } from './spring';

export interface ScrubNumberProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Value change per horizontal CSS pixel dragged (defaults to proportional span). */
  sensitivity?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  label: string;
  accent?: 'primary' | 'secondary' | 'pass';
  onChange: (nextValue: number) => void;
}

/**
 * Inline Bret-Victor-style scrubbable numeric token embedded directly inside prose.
 * Drag horizontally with mouse/touch or press ArrowLeft/ArrowRight to steer the 60fps canvas live.
 */
export const ScrubNumber: React.FC<ScrubNumberProps> = ({
  value,
  min,
  max,
  step = 1,
  sensitivity,
  decimals = 0,
  prefix = '',
  suffix = '',
  label,
  accent = 'primary',
  onChange,
}) => {
  const [dragging, setDragging] = useState(false);
  const startXRef = useRef(0);
  const startValRef = useRef(value);

  const pxRate = sensitivity ?? (max - min) / 180;
  const colorVar =
    accent === 'secondary'
      ? 'var(--diagram-secondary)'
      : accent === 'pass'
        ? 'var(--status-pass)'
        : 'var(--accent-active)';

  const quantize = (raw: number) => {
    const stepped = Math.round(raw / step) * step;
    return Number(clamp(stepped, min, max).toFixed(Math.max(decimals, 3)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLSpanElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    startXRef.current = e.clientX;
    startValRef.current = value;
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (!dragging) return;
    const dx = e.clientX - startXRef.current;
    const next = quantize(startValRef.current + dx * pxRate);
    if (next !== value) {
      onChange(next);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLSpanElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(quantize(value + step));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(quantize(value - step));
    }
  };

  const formatted = `${prefix}${value.toFixed(decimals)}${suffix}`;

  return (
    <span
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={formatted}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      style={{
        color: colorVar,
        borderBottomColor: colorVar,
        backgroundColor: dragging
          ? `color-mix(in srgb, ${colorVar} 18%, transparent)`
          : `color-mix(in srgb, ${colorVar} 8%, transparent)`,
      }}
      className="learn-scrub-number learn-focus inline-flex items-center px-1.5 py-[1px] mx-[1px] rounded-[4px] border-b-[1.5px] font-mono-tabular text-[0.94em] font-semibold cursor-ew-resize select-none touch-none align-baseline"
    >
      {formatted}
    </span>
  );
};
