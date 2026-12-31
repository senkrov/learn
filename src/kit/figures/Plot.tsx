import React, { createContext, useContext, useMemo, useRef, useState } from 'react';
import { clamp } from '../../engine/spring';
import { isBoolParam, toneVar, type Tone } from '../model';
import { useLessonStore, useParam } from '../store';
import { useElementSize } from './Figure';

/* ------------------------------------------------------------------------ */
/* Scales + ticks                                                            */
/* ------------------------------------------------------------------------ */

export interface AxisSpec {
  domain: [number, number];
  label?: string;
  ticks?: number[];
  tickCount?: number;
  format?: (v: number) => string;
}

export function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min;
  if (!(span > 0)) return [min];
  const raw = span / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
  const start = Math.ceil(min / step - 1e-9) * step;
  const out: number[] = [];
  for (let v = start; v <= max + step * 1e-6; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

const defaultFormat = (v: number) =>
  Math.abs(v) >= 1000 ? v.toLocaleString('en-US') : String(Number(v.toFixed(2)));

interface PlotScales {
  x: (v: number) => number;
  y: (v: number) => number;
  invX: (px: number) => number;
  invY: (px: number) => number;
  xDomain: [number, number];
  yDomain: [number, number];
  left: number;
  top: number;
  right: number;
  bottom: number;
  compact: boolean;
}

const PlotContext = createContext<PlotScales | null>(null);

function usePlot(): PlotScales {
  const ctx = useContext(PlotContext);
  if (!ctx) throw new Error('Plot marks must render inside <Plot>.');
  return ctx;
}

/* ------------------------------------------------------------------------ */
/* Plot                                                                      */
/* ------------------------------------------------------------------------ */

export interface PlotProps {
  x: AxisSpec;
  y: AxisSpec;
  children: React.ReactNode;
}

/**
 * Pixel-true SVG chart that fills its container. Children are marks (`Curve`,
 * `Area`, `Dot`, `RuleX`, `RuleY`, `Band`, `Handle`, `Ghost`, `Label`) that
 * share the scales through context.
 */
export const Plot: React.FC<PlotProps> = ({ x, y, children }) => {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const compact = size.width < 420;
  const m = { l: compact ? 40 : 52, r: compact ? 10 : 18, t: 10, b: compact ? 34 : 42 };

  const scales = useMemo<PlotScales>(() => {
    const left = m.l;
    const right = Math.max(left + 10, size.width - m.r);
    const top = m.t;
    const bottom = Math.max(top + 10, size.height - m.b);
    const [x0, x1] = x.domain;
    const [y0, y1] = y.domain;
    return {
      x: (v) => left + ((v - x0) / (x1 - x0)) * (right - left),
      y: (v) => bottom - ((v - y0) / (y1 - y0)) * (bottom - top),
      invX: (px) => x0 + ((px - left) / (right - left)) * (x1 - x0),
      invY: (py) => y0 + ((bottom - py) / (bottom - top)) * (y1 - y0),
      xDomain: x.domain,
      yDomain: y.domain,
      left,
      top,
      right,
      bottom,
      compact,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, x.domain[0], x.domain[1], y.domain[0], y.domain[1], compact]);

  const xTicks = x.ticks ?? niceTicks(x.domain[0], x.domain[1], x.tickCount ?? (compact ? 4 : 6));
  const yTicks = y.ticks ?? niceTicks(y.domain[0], y.domain[1], y.tickCount ?? (compact ? 4 : 5));
  const xf = x.format ?? defaultFormat;
  const yf = y.format ?? defaultFormat;
  const fs = compact ? 10 : 11;

  return (
    <div ref={ref} className="absolute inset-0">
      {size.width > 0 ? (
        <svg width={size.width} height={size.height} className="block overflow-visible select-none" style={{ touchAction: 'none' }}>
          <g fontFamily="var(--font-mono)" fontSize={fs} fill="var(--diagram-axis)">
            {yTicks.map((t) => (
              <g key={`y${t}`}>
                <line x1={scales.left} x2={scales.right} y1={scales.y(t)} y2={scales.y(t)} stroke="var(--diagram-grid)" />
                <text x={scales.left - 8} y={scales.y(t)} dy="0.32em" textAnchor="end">
                  {yf(t)}
                </text>
              </g>
            ))}
            {xTicks.map((t) => (
              <text key={`x${t}`} x={scales.x(t)} y={scales.bottom + 16} textAnchor="middle">
                {xf(t)}
              </text>
            ))}
            <line x1={scales.left} x2={scales.right} y1={scales.bottom} y2={scales.bottom} stroke="var(--border-strong)" />
            {x.label ? (
              <text x={scales.right} y={scales.bottom + (compact ? 30 : 36)} textAnchor="end" fill="var(--muted)" fontFamily="var(--font-sans)">
                {x.label}
              </text>
            ) : null}
            {y.label ? (
              <text x={scales.left} y={scales.top - 2} dy="-0.2em" textAnchor="start" fill="var(--muted)" fontFamily="var(--font-sans)">
                {y.label}
              </text>
            ) : null}
          </g>
          <PlotContext.Provider value={scales}>{children}</PlotContext.Provider>
        </svg>
      ) : null}
    </div>
  );
};

/* ------------------------------------------------------------------------ */
/* Marks                                                                     */
/* ------------------------------------------------------------------------ */

export interface CurveProps {
  fn: (x: number) => number;
  tone?: Tone;
  width?: number;
  dashed?: boolean;
  samples?: number;
  from?: number;
  to?: number;
}

/** Sampled function curve, clipped to the y-domain. */
export const Curve: React.FC<CurveProps> = ({ fn, tone = 'accent', width = 2.25, dashed, samples = 220, from, to }) => {
  const s = usePlot();
  const a = from ?? s.xDomain[0];
  const b = to ?? s.xDomain[1];
  const [yLo, yHi] = s.yDomain;
  let d = '';
  let pen = false;
  for (let i = 0; i <= samples; i += 1) {
    const xv = a + ((b - a) * i) / samples;
    const yv = fn(xv);
    if (!Number.isFinite(yv) || yv > yHi * 1.5 || yv < yLo - (yHi - yLo) * 0.5) {
      pen = false;
      continue;
    }
    const py = s.y(clamp(yv, yLo - (yHi - yLo) * 0.02, yHi + (yHi - yLo) * 0.02));
    d += `${pen ? 'L' : 'M'}${s.x(xv).toFixed(1)},${py.toFixed(1)}`;
    pen = true;
  }
  return (
    <path
      d={d}
      fill="none"
      stroke={toneVar(tone)}
      strokeWidth={width}
      strokeDasharray={dashed ? '5 4' : undefined}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
};

/** Filled region between `fn` and `base` (defaults to y = domain min). */
export const Area: React.FC<{ fn: (x: number) => number; base?: (x: number) => number; tone?: Tone; opacity?: number; from?: number; to?: number }> = ({
  fn,
  base,
  tone = 'accent',
  opacity = 0.14,
  from,
  to,
}) => {
  const s = usePlot();
  const a = from ?? s.xDomain[0];
  const b = to ?? s.xDomain[1];
  const n = 160;
  const [yLo, yHi] = s.yDomain;
  const cy = (v: number) => s.y(clamp(v, yLo, yHi));
  let top = '';
  let bot = '';
  for (let i = 0; i <= n; i += 1) {
    const xv = a + ((b - a) * i) / n;
    top += `${i === 0 ? 'M' : 'L'}${s.x(xv).toFixed(1)},${cy(fn(xv)).toFixed(1)}`;
  }
  for (let i = n; i >= 0; i -= 1) {
    const xv = a + ((b - a) * i) / n;
    bot += `L${s.x(xv).toFixed(1)},${cy(base ? base(xv) : yLo).toFixed(1)}`;
  }
  return <path d={`${top}${bot}Z`} fill={toneVar(tone)} fillOpacity={opacity} />;
};

export const Dot: React.FC<{ x: number; y: number; tone?: Tone; r?: number; label?: string; labelSide?: 'left' | 'right' | 'above' | 'below' }> = ({
  x,
  y,
  tone = 'accent',
  r = 5,
  label,
  labelSide = 'right',
}) => {
  const s = usePlot();
  const px = s.x(x);
  const py = s.y(clamp(y, s.yDomain[0], s.yDomain[1]));
  const off = r + 6;
  const lx = labelSide === 'left' ? px - off : labelSide === 'right' ? px + off : px;
  const ly = labelSide === 'above' ? py - off : labelSide === 'below' ? py + off + 6 : py;
  const anchor = labelSide === 'left' ? 'end' : labelSide === 'right' ? 'start' : 'middle';
  return (
    <g>
      <circle cx={px} cy={py} r={r} fill={toneVar(tone)} stroke="var(--bg)" strokeWidth={2} />
      {label ? (
        <text x={lx} y={ly} dy="0.32em" textAnchor={anchor} fontSize={s.compact ? 10.5 : 12} fontFamily="var(--font-mono)" fontWeight={600} fill={toneVar(tone)} paintOrder="stroke" stroke="var(--bg)" strokeWidth={4}>
          {label}
        </text>
      ) : null}
    </g>
  );
};

export const RuleX: React.FC<{ x: number; tone?: Tone; dashed?: boolean; label?: string }> = ({ x, tone = 'muted', dashed = true, label }) => {
  const s = usePlot();
  const px = s.x(x);
  // Flip the label to the left of the line when it would run off the right edge.
  const flip = px > s.right - Math.max(60, (label?.length ?? 0) * 7.2);
  return (
    <g>
      <line x1={px} x2={px} y1={s.top} y2={s.bottom} stroke={toneVar(tone)} strokeWidth={1.25} strokeDasharray={dashed ? '4 4' : undefined} />
      {label ? (
        <text x={flip ? px - 6 : px + 6} y={s.top + 12} textAnchor={flip ? 'end' : 'start'} fontSize={s.compact ? 10 : 11} fontFamily="var(--font-mono)" fill={toneVar(tone)} paintOrder="stroke" stroke="var(--bg)" strokeWidth={4}>
          {label}
        </text>
      ) : null}
    </g>
  );
};

export const RuleY: React.FC<{ y: number; tone?: Tone; dashed?: boolean; label?: string }> = ({ y, tone = 'muted', dashed = true, label }) => {
  const s = usePlot();
  const py = s.y(y);
  return (
    <g>
      <line x1={s.left} x2={s.right} y1={py} y2={py} stroke={toneVar(tone)} strokeWidth={1.25} strokeDasharray={dashed ? '4 4' : undefined} />
      {label ? (
        <text x={s.right} y={py - 6} textAnchor="end" fontSize={s.compact ? 10 : 11} fontFamily="var(--font-mono)" fill={toneVar(tone)} paintOrder="stroke" stroke="var(--bg)" strokeWidth={4}>
          {label}
        </text>
      ) : null}
    </g>
  );
};

/** Shaded zone across part of the plot (e.g. a busy danger zone). */
export const Band: React.FC<{ x0?: number; x1?: number; y0?: number; y1?: number; tone?: Tone; opacity?: number }> = ({ x0, x1, y0, y1, tone = 'pass', opacity = 0.09 }) => {
  const s = usePlot();
  const left = x0 !== undefined ? s.x(x0) : s.left;
  const right = x1 !== undefined ? s.x(x1) : s.right;
  const top = y1 !== undefined ? s.y(y1) : s.top;
  const bottom = y0 !== undefined ? s.y(y0) : s.bottom;
  return <rect x={Math.min(left, right)} y={Math.min(top, bottom)} width={Math.abs(right - left)} height={Math.abs(bottom - top)} fill={toneVar(tone)} fillOpacity={opacity} />;
};

export const Label: React.FC<{ x: number; y: number; text: string; tone?: Tone; anchor?: 'start' | 'middle' | 'end'; dy?: number }> = ({ x, y, text, tone = 'muted', anchor = 'start', dy = 0 }) => {
  const s = usePlot();
  return (
    <text x={s.x(x)} y={s.y(y) + dy} textAnchor={anchor} fontSize={s.compact ? 10.5 : 12} fontFamily="var(--font-sans)" fill={toneVar(tone)} paintOrder="stroke" stroke="var(--bg)" strokeWidth={4}>
      {text}
    </text>
  );
};

/** Dashed hollow marker for a committed blind estimate. */
export const Ghost: React.FC<{ x: number; y: number; label?: string; labelSide?: 'left' | 'right' | 'above' | 'below' }> = ({ x, y, label, labelSide = 'left' }) => {
  const s = usePlot();
  const px = s.x(x);
  const py = s.y(clamp(y, s.yDomain[0], s.yDomain[1]));
  const lx = labelSide === 'left' ? px - 12 : labelSide === 'right' ? px + 12 : px;
  const ly = labelSide === 'above' ? py - 16 : labelSide === 'below' ? py + 18 : py;
  const anchor = labelSide === 'left' ? 'end' : labelSide === 'right' ? 'start' : 'middle';
  return (
    <g>
      <circle cx={px} cy={py} r={7} fill="none" stroke="var(--fg)" strokeOpacity={0.7} strokeWidth={1.5} strokeDasharray="3 2.5" />
      {label ? (
        <text x={lx} y={ly} dy="0.32em" textAnchor={anchor} fontSize={s.compact ? 10.5 : 11.5} fontFamily="var(--font-mono)" fill="var(--muted)" paintOrder="stroke" stroke="var(--bg)" strokeWidth={4}>
          {label}
        </text>
      ) : null}
    </g>
  );
};

/* ------------------------------------------------------------------------ */
/* Direct-manipulation handle                                                */
/* ------------------------------------------------------------------------ */

export interface HandleProps {
  /** Numeric param this handle drives. */
  p: string;
  /** Which axis the param lives on. The handle slides along it. */
  axis: 'x' | 'y';
  /** Position on the other axis (e.g. the curve value at the current x). */
  at: number;
  /** Optional mapping from param value to plot coordinate (defaults to identity). */
  toPlot?: (v: number) => number;
  fromPlot?: (v: number) => number;
  tone?: Tone;
  label?: string;
}

/**
 * Draggable 44px-hit-zone handle bound to a lesson param. Keyboard: arrows step
 * by the param's `step`; Home/End jump to the range ends.
 */
export const Handle: React.FC<HandleProps> = ({ p, axis, at, toPlot = (v) => v, fromPlot = (v) => v, tone = 'accent', label }) => {
  const s = usePlot();
  const store = useLessonStore();
  const def = store.model.params[p];
  const value = useParam<number>(p);
  const [dragging, setDragging] = useState(false);
  const gRef = useRef<SVGGElement | null>(null);
  if (!def || isBoolParam(def)) throw new Error(`<Handle p="${p}"> needs a numeric param.`);

  const quantize = (raw: number) => {
    const stepped = Math.round(raw / def.step) * def.step;
    return Number(clamp(stepped, def.min, def.max).toFixed(6));
  };

  const pv = toPlot(value);
  const px = axis === 'x' ? s.x(pv) : s.x(at);
  const py = axis === 'x' ? s.y(clamp(at, s.yDomain[0], s.yDomain[1])) : s.y(pv);

  const fromPointer = (e: React.PointerEvent) => {
    const svg = gRef.current?.ownerSVGElement;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const plotVal = axis === 'x' ? s.invX(e.clientX - r.left) : s.invY(e.clientY - r.top);
    store.setParam(p, quantize(fromPlot(plotVal)));
  };

  const color = toneVar(tone);
  const text = label ?? `${def.prefix ?? ''}${value.toFixed(def.decimals ?? 0)}${def.suffix ?? ''}`;
  // Keep the value label inside the plot near either edge.
  const halfText = text.length * (s.compact ? 3.5 : 4);
  const labelAnchor = px > s.right - halfText ? 'end' : px < s.left + halfText ? 'start' : 'middle';
  const labelX = labelAnchor === 'end' ? px + 8 : labelAnchor === 'start' ? px - 8 : px;

  return (
    <g
      ref={gRef}
      role="slider"
      tabIndex={0}
      aria-label={def.label}
      aria-valuemin={def.min}
      aria-valuemax={def.max}
      aria-valuenow={value}
      aria-valuetext={text}
      className="learn-focus"
      style={{ cursor: dragging ? 'grabbing' : 'grab', outline: 'none' }}
      onPointerDown={(e) => {
        e.preventDefault();
        (e.currentTarget as Element).setPointerCapture(e.pointerId);
        setDragging(true);
        fromPointer(e);
      }}
      onPointerMove={(e) => dragging && fromPointer(e)}
      onPointerUp={(e) => {
        (e.currentTarget as Element).releasePointerCapture?.(e.pointerId);
        setDragging(false);
      }}
      onPointerCancel={() => setDragging(false)}
      onKeyDown={(e) => {
        const k = e.key;
        let next: number | null = null;
        if (k === 'ArrowRight' || k === 'ArrowUp') next = value + def.step;
        else if (k === 'ArrowLeft' || k === 'ArrowDown') next = value - def.step;
        else if (k === 'Home') next = def.min;
        else if (k === 'End') next = def.max;
        if (next !== null) {
          e.preventDefault();
          store.setParam(p, quantize(next));
        }
      }}
    >
      {axis === 'x' ? (
        <line x1={px} x2={px} y1={py} y2={s.bottom} stroke={color} strokeOpacity={0.45} strokeWidth={1.25} strokeDasharray="3 3" />
      ) : (
        <line x1={s.left} x2={px} y1={py} y2={py} stroke={color} strokeOpacity={0.45} strokeWidth={1.25} strokeDasharray="3 3" />
      )}
      <circle cx={px} cy={py} r={22} fill="transparent" />
      <circle cx={px} cy={py} r={dragging ? 16 : 13} fill={color} fillOpacity={dragging ? 0.24 : 0.16} stroke={color} strokeOpacity={0.45} strokeWidth={1.25} style={{ transition: 'r 120ms' }} />
      <circle cx={px} cy={py} r={7.5} fill={color} stroke="var(--bg)" strokeWidth={2.2} />
      <circle cx={px} cy={py} r={2} fill="var(--bg)" />
      <text
        x={labelX}
        y={py - 18}
        textAnchor={labelAnchor}
        fontSize={s.compact ? 11 : 12.5}
        fontFamily="var(--font-mono)"
        fontWeight={700}
        fill={color}
        paintOrder="stroke"
        stroke="var(--bg)"
        strokeWidth={4}
      >
        {text}
      </text>
    </g>
  );
};
