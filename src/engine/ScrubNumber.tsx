import React, { useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { clamp } from './spring';

interface ScrubNumberProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  label: string;
  accent?: 'primary' | 'secondary' | 'pass';
  onChange: (next: number) => void;
}

/**
 * Tactile inline scrubbable number (Bret Victor / Explorable Explanations style).
 * Visually distinct from static readouts with a bordered pill surface and horizontal-drag glyph.
 * Pointer drag horizontally or use Arrow/Home/End keys to adjust live values.
 */
export const ScrubNumber: React.FC<ScrubNumberProps> = ({
  value,
  min,
  max,
  step = 1,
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

  const range = Math.max(1e-6, max - min);
  const pxRate = range / 200;

  const colorVar =
    accent === 'secondary'
      ? 'var(--diagram-secondary)'
      : accent === 'pass'
        ? 'var(--status-pass)'
        : 'var(--accent-active)';

  const quantize = (raw: number) => {
    const stepped = Math.round(raw / step) * step;
    return Number(clamp(stepped, min, max).toFixed(Math.max(decimals + 2, 4)));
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
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(quantize(min));
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(quantize(max));
    }
  };

  const formatted = `${prefix}${value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;

  return (
    <span
      role="spinbutton"
      tabIndex={0}
      title={`${label} — drag left/right or use arrow keys`}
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
        borderColor: dragging
          ? colorVar
          : `color-mix(in srgb, ${colorVar} 45%, var(--border-strong))`,
        backgroundColor: dragging
          ? `color-mix(in srgb, ${colorVar} 20%, transparent)`
          : `color-mix(in srgb, ${colorVar} 10%, var(--surface))`,
      }}
      className="learn-scrub-number learn-focus inline-flex items-center gap-1 px-2 py-[1px] mx-[2px] rounded-md border font-mono-tabular text-[0.9em] font-semibold cursor-ew-resize select-none touch-none align-baseline shadow-[0_1px_0_rgba(0,0,0,0.04)]"
    >
      <MoveHorizontal className="w-3 h-3 opacity-70 shrink-0" strokeWidth={2.2} aria-hidden="true" />
      <span>{formatted}</span>
    </span>
  );
};
