import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { ControlSlider } from '../../kit/course';
import { useShownExplainStyle } from '../../kit/explain';
import { useProgress } from '../../lib/progressContext';
import { useElementSize } from '../../kit/figures/Figure';
import { MotionGuide, useMotionGuide } from './motionGuide';
import { useLessonStore, useParam } from '../../kit/store';
import { clamp } from '../../engine/spring';
import { AREA_DEMO, MOTION_PRESETS } from './model';
import {
  T_MAX,
  displacementParts,
  motionState,
  positionAt,
  sampleTrajectory,
  velocityAt,
} from './motionMath';

interface SyncedGraphProps {
  title: string;
  unit: string;
  currentValue: number;
  t: number;
  tMax: number;
  yDomain: [number, number];
  points: Array<{ t: number; y: number }>;
  color: string;
  onScrubTime: (nextT: number) => void;
  tangentSlope?: number;
  shadeAreaToT?: boolean;
}

const SyncedGraph: React.FC<SyncedGraphProps> = ({
  title,
  unit,
  currentValue,
  t,
  tMax,
  yDomain,
  points,
  color,
  onScrubTime,
  tangentSlope,
  shadeAreaToT = false,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const W = 560;
  const H = 120;
  const pad = { top: 14, right: 16, bottom: 22, left: 44 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const sx = (time: number) => pad.left + (clamp(time, 0, tMax) / tMax) * plotW;
  const sy = (val: number) => {
    const [yMin, yMax] = yDomain;
    const span = Math.max(1e-6, yMax - yMin);
    return pad.top + ((yMax - val) / span) * plotH;
  };

  const pathD = useMemo(
    () =>
      points
        .map((pt, i) => `${i === 0 ? 'M' : 'L'}${sx(pt.t).toFixed(1)},${sy(pt.y).toFixed(1)}`)
        .join(' '),
    [points, yDomain]
  );

  const areaD = useMemo(() => {
    if (!shadeAreaToT) return '';
    const sub = points.filter((pt) => pt.t <= t + 1e-6);
    if (sub.length === 0) return '';
    const zeroY = sy(0);
    const segs = sub.map((pt, i) => `${i === 0 ? 'M' : 'L'}${sx(pt.t).toFixed(1)},${sy(pt.y).toFixed(1)}`);
    segs.push(`L${sx(t).toFixed(1)},${sy(currentValue).toFixed(1)}`);
    segs.push(`L${sx(t).toFixed(1)},${zeroY.toFixed(1)}`);
    segs.push(`L${sx(0).toFixed(1)},${zeroY.toFixed(1)} Z`);
    return segs.join(' ');
  }, [shadeAreaToT, points, t, currentValue, yDomain]);

  const scrubFromPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const frac = clamp((relX - pad.left) / plotW, 0, 1);
    const nextT = Math.round(frac * tMax * 10) / 10;
    onScrubTime(nextT);
  };

  const curX = sx(t);
  const curY = sy(clamp(currentValue, yDomain[0], yDomain[1]));
  const zeroY = sy(0);
  const showZero = yDomain[0] < 0 && yDomain[1] > 0;

  let tangentLine: { x1: number; y1: number; x2: number; y2: number } | null = null;
  if (tangentSlope !== undefined) {
    const dt = 0.85;
    const t1 = clamp(t - dt, 0, tMax);
    const t2 = clamp(t + dt, 0, tMax);
    const y1 = currentValue + tangentSlope * (t1 - t);
    const y2 = currentValue + tangentSlope * (t2 - t);
    tangentLine = {
      x1: sx(t1),
      y1: sy(clamp(y1, yDomain[0], yDomain[1])),
      x2: sx(t2),
      y2: sy(clamp(y2, yDomain[0], yDomain[1])),
    };
  }

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)]/60 px-3 pt-2.5 pb-1.5">
      <div className="flex items-baseline justify-between gap-2 mb-1">
        <span className="text-[12.5px] font-medium text-[var(--fg)]/88">{title}</span>
        <span className="font-mono-tabular text-[12.5px] font-semibold tabular-nums shrink-0" style={{ color }}>
          {`${currentValue >= 0 ? '+' : ''}${currentValue.toFixed(1)} ${unit}`}
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-[106px] select-none touch-none"
        style={{ cursor: dragging ? 'grabbing' : 'ew-resize' }}
        role="img"
        aria-label={`${title} graph, currently ${currentValue.toFixed(1)} ${unit} at ${t.toFixed(1)} seconds. Click or drag to scrub time.`}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          scrubFromPointer(e);
        }}
        onPointerMove={(e) => {
          if (dragging) scrubFromPointer(e);
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          setDragging(false);
        }}
        onPointerCancel={() => setDragging(false)}
      >
        <line x1={pad.left} x2={W - pad.right} y1={pad.top} y2={pad.top} stroke="var(--diagram-grid)" strokeWidth={1} />
        <line x1={pad.left} x2={W - pad.right} y1={H - pad.bottom} y2={H - pad.bottom} stroke="var(--diagram-grid)" strokeWidth={1} />
        {showZero ? (
          <line
            x1={pad.left}
            x2={W - pad.right}
            y1={zeroY}
            y2={zeroY}
            stroke="var(--diagram-axis)"
            strokeOpacity={0.45}
            strokeDasharray="3 3"
            strokeWidth={1}
          />
        ) : null}

        <text x={pad.left - 7} y={pad.top + 4} textAnchor="end" fontSize={10.5} fontFamily="var(--font-mono)" fill="var(--muted)">
          {yDomain[1]}
        </text>
        {showZero ? (
          <text x={pad.left - 7} y={zeroY + 3.5} textAnchor="end" fontSize={10.5} fontFamily="var(--font-mono)" fill="var(--muted)">
            0
          </text>
        ) : null}
        <text x={pad.left - 7} y={H - pad.bottom} textAnchor="end" fontSize={10.5} fontFamily="var(--font-mono)" fill="var(--muted)">
          {yDomain[0]}
        </text>

        {[0, 2, 4, 6, 8].map((tick) => (
          <text
            key={tick}
            x={sx(tick)}
            y={H - 5}
            textAnchor="middle"
            fontSize={10}
            fontFamily="var(--font-mono)"
            fill="var(--muted)"
          >
            {tick}s
          </text>
        ))}

        {shadeAreaToT && areaD ? <path d={areaD} fill={color} fillOpacity={0.16} /> : null}
        <path d={pathD} fill="none" stroke={color} strokeWidth={2.3} strokeLinecap="round" />

        {tangentLine ? (
          <line
            x1={tangentLine.x1}
            y1={tangentLine.y1}
            x2={tangentLine.x2}
            y2={tangentLine.y2}
            stroke="var(--diagram-secondary)"
            strokeWidth={2}
            strokeDasharray="4 3"
          />
        ) : null}

        <line x1={curX} x2={curX} y1={pad.top - 4} y2={H - pad.bottom} stroke="var(--fg)" strokeOpacity={0.35} strokeWidth={1.3} />
        <circle cx={curX} cy={curY} r={5.5} fill={color} stroke="var(--surface)" strokeWidth={2} />
      </svg>
    </div>
  );
};

export const MotionWorkbench: React.FC = () => {
  const store = useLessonStore();
  const v0 = useParam<number>('v0');
  const a = useParam<number>('a');
  const t = useParam<number>('t');

  const [playing, setPlaying] = useState(false);
  const shownStyle = useShownExplainStyle();
  const { activeLearner } = useProgress();
  const style = shownStyle ?? activeLearner.explainStyle ?? 'standard';
  const game = style === 'game';
  const guide = useMotionGuide(store, () => setPlaying(false));
  const [trackRef, trackSize] = useElementSize<HTMLDivElement>();

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const cur = store.getParam('t') as number;
      const next = cur + dt;
      if (next >= T_MAX) {
        store.setParam('t', T_MAX);
        setPlaying(false);
        return;
      }
      store.setParam('t', Number(next.toFixed(2)));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, store]);

  const state = useMemo(() => motionState(v0, a, t), [v0, a, t]);
  const trajectory = useMemo(() => sampleTrajectory(v0, a, T_MAX, 80), [v0, a]);

  const xExtent = useMemo(() => {
    let minX = -10;
    let maxX = 35;
    for (const pt of trajectory) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
    }
    const lo = Math.floor(minX / 10) * 10;
    const hi = Math.ceil(maxX / 10) * 10;
    return [lo, Math.max(lo + 20, hi)] as [number, number];
  }, [trajectory]);

  const vExtent = useMemo(() => {
    let minV = -12;
    let maxV = 12;
    for (const pt of trajectory) {
      if (pt.v < minV) minV = pt.v;
      if (pt.v > maxV) maxV = pt.v;
    }
    const bound = Math.ceil(Math.max(Math.abs(minV), Math.abs(maxV)) / 4) * 4;
    return [-bound, bound] as [number, number];
  }, [trajectory]);

  const strobeDots = useMemo(() => {
    const dots: Array<{ sec: number; x: number }> = [];
    for (let s = 0; s <= Math.floor(t + 1e-6); s += 1) {
      dots.push({ sec: s, x: positionAt(0, v0, a, s) });
    }
    return dots;
  }, [v0, a, t]);

  const activePresetId = MOTION_PRESETS.find(
    (p) => Math.abs(p.v0 - v0) < 1e-6 && Math.abs(p.a - a) < 1e-6
  )?.id;

  const applyPreset = (preset: (typeof MOTION_PRESETS)[number]) => {
    guide.stop();
    setPlaying(false);
    store.setParam('v0', preset.v0);
    store.setParam('a', preset.a);
    store.setParam('t', preset.t);
  };

  const handleTogglePlay = () => {
    guide.stop();
    if (!playing && t >= T_MAX - 0.05) {
      store.setParam('t', 0);
    }
    setPlaying((p) => !p);
  };

  const handleReset = () => {
    guide.stop();
    setPlaying(false);
    store.setParam('t', 0);
  };

  const trackW = trackSize.width > 0 ? Math.round(trackSize.width) : 600;
  const narrowTrack = trackW < 480;
  const trackPad = narrowTrack ? 30 : 38;
  const trackFont = narrowTrack ? 12 : 13;
  const tx = (xVal: number) =>
    trackPad + ((clamp(xVal, xExtent[0], xExtent[1]) - xExtent[0]) / (xExtent[1] - xExtent[0])) * (trackW - trackPad * 2);
  const puckX = tx(state.x);
  const originX = tx(0);

  // Lay out labels for the whole run so the track keeps a steady height while playing.
  const labelLayout = useMemo(() => {
    const format = (times: number[]) => {
      const consecutive = times.every((n, i) => i === 0 || n === times[i - 1] + 1);
      return (times.length > 2 && consecutive
        ? times[0] + '–' + times[times.length - 1] + ' s'
        : times.join(', ') + ' s');
    };
    const samples = Array.from({ length: T_MAX + 1 }, (_, sec) => ({
      sec,
      x: trackPad + ((clamp(positionAt(0, v0, a, sec), xExtent[0], xExtent[1]) - xExtent[0]) / (xExtent[1] - xExtent[0])) * (trackW - trackPad * 2),
    }));

    const build = (mergeDistance: number) => {
      const groups: Array<{ x: number; times: number[] }> = [];
      for (const s of samples) {
        const same = groups.find((g) => Math.abs(g.x - s.x) < mergeDistance && g.times.length < 9);
        if (same) same.times.push(s.sec);
        else groups.push({ x: s.x, times: [s.sec] });
      }
      const occupied: Array<Array<[number, number]>> = [];
      const labels = groups.map((g) => {
        const label = format(g.times);
        const w = label.length * trackFont * 0.61 + 4;
        const center = clamp(g.x, Math.min(w / 2 + 2, trackW / 2), Math.max(trackW - w / 2 - 2, trackW / 2));
        const left = center - w / 2;
        const right = center + w / 2;
        let row = 0;
        while (occupied[row]?.some(([l, r]) => left < r + 5 && right > l - 5)) row++;
        if (!occupied[row]) occupied[row] = [];
        occupied[row].push([left, right]);
        return { x: g.x, times: g.times, center, row };
      });
      return { rows: Math.max(1, occupied.length), labels, format };
    };
    // Keep separate locations separate; combine only when no readable rows remain.
    let layout = build(2);
    for (let distance = 12; layout.rows > 4 && distance <= 160; distance += 12) layout = build(distance);
    return layout;
  }, [v0, a, xExtent, trackPad, trackW, trackFont]);

  const trackY = game ? 112 : 84;
  const timeY = trackY + 29;
  const rowHeight = 21;
  const meterY = timeY + (labelLayout.rows - 1) * rowHeight + 35;
  const trackH = meterY + 10;

  const vArrowPx = clamp(puckX + clamp(state.v * 7.5, -90, 90), 8, trackW - 8) - puckX;
  const aArrowPx = clamp(puckX + clamp(state.a * 18, -68, 68), 8, trackW - 8) - puckX;

  const arrowLabelX = (arrow: number, labelWidth: number) => {
    const offset = 12 + labelWidth / 2;
    const opposite = arrow >= 0 ? puckX - offset : puckX + offset;
    if (opposite - labelWidth / 2 >= 2 && opposite + labelWidth / 2 <= trackW - 2) return opposite;
    return clamp(puckX + arrow + (arrow >= 0 ? offset : -offset), labelWidth / 2 + 2, trackW - labelWidth / 2 - 2);
  };

  const leftMeter = String(xExtent[0]).replace('-', '−') + ' m';
  const rightMeter = xExtent[1] + ' m';
  const meterWidth = (label: string) => label.length * trackFont * 0.62 + 2;
  const startHalf = meterWidth('Start (0 m)') / 2;
  const leftMeterEnd = 4 + meterWidth(leftMeter);
  const rightMeterStart = trackW - 4 - meterWidth(rightMeter);
  const meterLabels = (() => {
    let startCenter = clamp(originX, startHalf + 2, trackW - startHalf - 2);
    let showLeft = true;
    let showRight = true;
    // Keep the start label close to the origin; hide an endpoint only if necessary.
    if (startCenter - startHalf < leftMeterEnd + 8) {
      const shifted = leftMeterEnd + 8 + startHalf;
      if (shifted - originX <= 22) startCenter = shifted;
      else showLeft = false;
    }
    if (startCenter + startHalf > rightMeterStart - 8) {
      const shifted = rightMeterStart - 8 - startHalf;
      if (originX - shifted <= 22) startCenter = shifted;
      else showRight = false;
    }
    return { startCenter, showLeft, showRight };
  })();

  const markerSuffix = useId().replace(/:/g, '');
  const vMarker = 'arrow-v-' + markerSuffix;
  const aMarker = 'arrow-a-' + markerSuffix;

  return (
    <div className="space-y-4" data-motion-lab={style}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12px] font-mono-tabular text-[var(--muted)] mr-1">Try a scenario:</span>
        {MOTION_PRESETS.map((preset) => {
          const isActive = preset.id === activePresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              aria-pressed={isActive}
              className={`learn-focus inline-flex items-center min-h-[34px] px-3 rounded-lg border text-[13px] font-medium transition-all cursor-pointer ${
                isActive
                  ? 'border-[var(--accent-active)] bg-[var(--accent-active-soft)] text-[var(--accent-active)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)]/85 hover:border-[var(--accent-active)]/50 hover:bg-[var(--surface-subtle)]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/75 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 text-[12.5px]">
          <span className="text-[var(--muted)]">
            {game ? 'Game level: each dot marks one second' : 'Straight track: each dot marks one second'}
          </span>
          <div className="flex items-center gap-3 text-[12px]">
            <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--accent-active)' }}>
              <span className="w-3 h-[2.5px] rounded-full bg-[var(--accent-active)]" />
              Speed & direction
            </span>
            <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--diagram-secondary)' }}>
              <span className="w-3 h-[2.5px] rounded-full bg-[var(--diagram-secondary)]" />
              Acceleration push
            </span>
          </div>
        </div>

        <div ref={trackRef} className="w-full">
          <svg
            viewBox={'0 0 ' + trackW + ' ' + trackH}
            className="block w-full h-auto select-none"
            role="img"
            aria-label={'Motion track showing object at ' + state.x.toFixed(1) + ' meters, moving at ' + state.v.toFixed(1) + ' meters per second, accelerating by ' + state.a.toFixed(1) + ' meters per second each second.'}
          >
            <defs>
              <marker id={vMarker} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--accent-active)" />
              </marker>
              <marker id={aMarker} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--diagram-secondary)" />
              </marker>
            </defs>

            {game ? <rect x={trackPad} y={trackY} width={trackW - trackPad * 2} height={12} fill="var(--accent-active)" opacity={0.14} /> : null}
            <line x1={trackPad} x2={trackW - trackPad} y1={trackY} y2={trackY} stroke={game ? 'var(--accent-active)' : 'var(--diagram-axis)'} strokeWidth={3} strokeLinecap="round" />
            <line x1={originX} x2={originX} y1={trackY - 12} y2={trackY + 12} stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="3 2" />

            {strobeDots.map((d) => (
              <circle key={d.sec} cx={tx(d.x)} cy={trackY} r={4.5} fill="var(--accent-active)" fillOpacity={0.65} />
            ))}

            {labelLayout.labels.map((label) => {
              const current = label.times.filter((sec) => sec <= Math.floor(t + 1e-6));
              if (current.length === 0) return null;
              const y = timeY + label.row * rowHeight;
              return (
                <g key={label.times[0]} data-time-label>
                  <line x1={label.x} y1={trackY + 5} x2={label.x} y2={trackY + 12}
                    stroke="var(--diagram-axis)" strokeWidth={1} />
                  <text x={label.center} y={y} textAnchor="middle" fontSize={trackFont} fontFamily="var(--font-mono)" fill="var(--fg)">
                    {labelLayout.format(current)}
                  </text>
                </g>
              );
            })}

            <line x1={trackPad} x2={trackW - trackPad} y1={meterY - 20} y2={meterY - 20} stroke="var(--border)" strokeWidth={1} />
            {meterLabels.showLeft ? (
              <text data-meter-label x={4} y={meterY} textAnchor="start" fontSize={trackFont} fontFamily="var(--font-mono)" fill="var(--muted)">
                {String(xExtent[0]).replace('-', '−')} m
              </text>
            ) : null}
            <text data-meter-label x={meterLabels.startCenter} y={meterY} textAnchor="middle" fontSize={trackFont} fontFamily="var(--font-mono)" fill="var(--fg)" fontWeight={600}>
              Start (0 m)
            </text>
            {meterLabels.showRight ? (
              <text data-meter-label x={trackW - 4} y={meterY} textAnchor="end" fontSize={trackFont} fontFamily="var(--font-mono)" fill="var(--muted)">
                {xExtent[1]} m
              </text>
            ) : null}

            {Math.abs(vArrowPx) > 4 ? (
              <g>
                <line x1={puckX} y1={44} x2={puckX + vArrowPx} y2={44} stroke="var(--accent-active)" strokeWidth={2.6} markerEnd={'url(#' + vMarker + ')'} />
                <text x={arrowLabelX(vArrowPx, 44)} y={48} textAnchor="middle" fontSize={12.5} fontWeight={600} fill="var(--accent-active)">
                  speed
                </text>
              </g>
            ) : (
              <text x={clamp(puckX, 38, trackW - 38)} y={48} textAnchor="middle" fontSize={12.5} fontWeight={600} fill="var(--accent-active)">
                speed = 0
              </text>
            )}

            {Math.abs(aArrowPx) > 4 ? (
              <g>
                <line x1={puckX} y1={18} x2={puckX + aArrowPx} y2={18} stroke="var(--diagram-secondary)" strokeWidth={2.4} markerEnd={'url(#' + aMarker + ')'} />
                <text x={arrowLabelX(aArrowPx, 88)} y={22} textAnchor="middle" fontSize={12.5} fontWeight={600} fill="var(--diagram-secondary)">
                  acceleration
                </text>
              </g>
            ) : null}

            {game ? (
              <g transform={'translate(' + puckX + ' ' + (trackY - 3) + ') scale(' + (state.v < 0 ? -0.85 : 0.85) + ' 0.85)'}>
                <g stroke="var(--accent-active)" strokeWidth={4} strokeLinecap="round" fill="none">
                  <circle cx={0} cy={-44} r={7} fill="var(--accent-active)" stroke="none" />
                  <rect x={-6} y={-37} width={12} height={17} rx={4} fill="var(--accent-active)" stroke="none" />
                  <path d="M-11 -25 L0 -33 L11 -25 M-8 0 L0 -20 L8 0" />
                </g>
              </g>
            ) : (
              <g>
                <circle cx={puckX} cy={trackY} r={10} fill="var(--accent-active)" stroke="var(--surface)" strokeWidth={2.5} />
                <circle cx={puckX} cy={trackY} r={3} fill="var(--surface)" />
              </g>
            )}
          </svg>
        </div>
        <MotionGuide guide={guide} style={style} />
      </div>

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/50 p-3">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="learn-focus learn-btn-primary min-h-[38px] px-3.5"
          >
            {playing ? <Pause className="w-4 h-4" strokeWidth={2.2} /> : <Play className="w-4 h-4" strokeWidth={2.2} />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset time to 0 seconds"
            title="Reset to 0 seconds"
            className="learn-focus learn-btn-secondary w-[38px] h-[38px] p-0"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <div className="flex-1 min-w-[180px]">
          <ControlSlider p="t" label="Time elapsed (drag or press Play)" tone="fg" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        <ControlSlider p="v0" label="Starting speed & direction" tone="accent" showReset />
        <ControlSlider p="a" label="Speed change each second (acceleration)" tone="secondary" showReset />
      </div>

      <div
        className="rounded-lg border-l-2 border-[var(--accent-active)] bg-[var(--surface-subtle)]/55 px-4 py-3"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
          <span className="text-[13.5px] font-semibold text-[var(--fg)]">{state.phaseLabel}</span>
          <span className="font-mono-tabular text-[12px] text-[var(--muted)] tabular-nums">
            {`${t.toFixed(1)} s · position ${state.x.toFixed(1)} m · velocity ${state.v.toFixed(1)} m/s`}
          </span>
        </div>
        <p className="text-[13.5px] leading-[1.55] text-[var(--muted)] m-0">{state.phaseDetail}</p>
      </div>

      <div className="space-y-2.5">
        <div className="text-[12px] text-[var(--muted)]">
          Live graphs — click or drag anywhere on a graph to jump to that moment
        </div>

        <SyncedGraph
          title="Position — where the puck is (dashed slope shows current speed)"
          unit="m"
          currentValue={state.x}
          t={t}
          tMax={T_MAX}
          yDomain={xExtent}
          points={trajectory.map((pt) => ({ t: pt.t, y: pt.x }))}
          color="var(--accent-active)"
          tangentSlope={state.v}
          onScrubTime={(nextT) => {
            setPlaying(false);
            store.setParam('t', nextT);
          }}
        />

        <SyncedGraph
          title="Velocity — speed & direction (shaded area equals distance traveled)"
          unit="m/s"
          currentValue={state.v}
          t={t}
          tMax={T_MAX}
          yDomain={vExtent}
          points={trajectory.map((pt) => ({ t: pt.t, y: pt.v }))}
          color="var(--status-pass)"
          shadeAreaToT
          onScrubTime={(nextT) => {
            setPlaying(false);
            store.setParam('t', nextT);
          }}
        />

        <SyncedGraph
          title="Acceleration — how much speed changes every second"
          unit="m/s per s"
          currentValue={state.a}
          t={t}
          tMax={T_MAX}
          yDomain={[-4, 4]}
          points={trajectory.map((pt) => ({ t: pt.t, y: pt.a }))}
          color="var(--diagram-secondary)"
          onScrubTime={(nextT) => {
            setPlaying(false);
            store.setParam('t', nextT);
          }}
        />
      </div>
    </div>
  );
};

export const SlopeAreaExplorer: React.FC = () => {
  const areaT = useParam<number>('areaT');
  const { rectangleArea, triangleArea, totalDisplacement, finalVelocity } = displacementParts(
    AREA_DEMO.v0,
    AREA_DEMO.a,
    areaT
  );

  const W = 540;
  const H = 220;
  const pad = { top: 20, right: 24, bottom: 34, left: 48 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const tMax = 6;
  const vMax = 18;
  const sx = (time: number) => pad.left + (time / tMax) * plotW;
  const sy = (vel: number) => pad.top + ((vMax - vel) / vMax) * plotH;

  const x0 = sx(0);
  const xT = sx(areaT);
  const y0 = sy(0);
  const yV0 = sy(AREA_DEMO.v0);
  const yVf = sy(finalVelocity);

  return (
    <div className="space-y-4">
      <ControlSlider p="areaT" label="Time elapsed (starting at 4 m/s, adding 2 m/s every second)" tone="accent" />

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-[210px] select-none"
        role="img"
        aria-label={`Distance breakdown at ${areaT.toFixed(1)} seconds: steady-speed rectangle ${rectangleArea.toFixed(1)} meters plus speed-up triangle ${triangleArea.toFixed(1)} meters equals ${totalDisplacement.toFixed(1)} meters.`}
      >
        <line x1={pad.left} x2={W - pad.right} y1={y0} y2={y0} stroke="var(--diagram-axis)" strokeWidth={1.3} />
        <line x1={pad.left} x2={pad.left} y1={pad.top} y2={y0} stroke="var(--diagram-axis)" strokeWidth={1.3} />

        <rect
          x={x0}
          y={yV0}
          width={xT - x0}
          height={y0 - yV0}
          fill="var(--accent-active)"
          fillOpacity={0.18}
          stroke="var(--accent-active)"
          strokeOpacity={0.6}
          strokeWidth={1.2}
        />

        <polygon
          points={`${x0},${yV0} ${xT},${yV0} ${xT},${yVf}`}
          fill="var(--diagram-secondary)"
          fillOpacity={0.22}
          stroke="var(--diagram-secondary)"
          strokeOpacity={0.7}
          strokeWidth={1.2}
        />

        <line
          x1={sx(0)}
          y1={sy(AREA_DEMO.v0)}
          x2={sx(tMax)}
          y2={sy(velocityAt(AREA_DEMO.v0, AREA_DEMO.a, tMax))}
          stroke="var(--fg)"
          strokeWidth={2}
          strokeDasharray="4 4"
          strokeOpacity={0.4}
        />
        <line x1={x0} y1={yV0} x2={xT} y2={yVf} stroke="var(--fg)" strokeWidth={2.5} />

        {areaT >= 1.5 ? (
          <>
            <text
              x={(x0 + xT) / 2}
              y={(y0 + yV0) / 2 + 4}
              textAnchor="middle"
              fontSize={12}
              fontFamily="var(--font-mono)"
              fontWeight={600}
              fill="var(--accent-active)"
            >
              {`Cruise = ${rectangleArea.toFixed(1)} m`}
            </text>
            <text
              x={x0 + (xT - x0) * 0.66}
              y={yV0 - (yV0 - yVf) * 0.3}
              textAnchor="middle"
              fontSize={12}
              fontFamily="var(--font-mono)"
              fontWeight={600}
              fill="var(--diagram-secondary)"
            >
              {`Speed-up = ${triangleArea.toFixed(1)} m`}
            </text>
          </>
        ) : null}

        {[0, 4, 8, 12, 16].map((v) => (
          <text key={v} x={pad.left - 8} y={sy(v) + 4} textAnchor="end" fontSize={10.5} fontFamily="var(--font-mono)" fill="var(--muted)">
            {v}
          </text>
        ))}
        <text x={14} y={pad.top + plotH / 2} textAnchor="middle" fontSize={11} fontFamily="var(--font-mono)" fill="var(--muted)" transform={`rotate(-90 14 ${pad.top + plotH / 2})`}>
          speed (m/s)
        </text>

        {[0, 1, 2, 3, 4, 5, 6].map((sec) => (
          <text key={sec} x={sx(sec)} y={H - 10} textAnchor="middle" fontSize={10.5} fontFamily="var(--font-mono)" fill="var(--muted)">
            {sec}s
          </text>
        ))}
      </svg>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-center font-mono-tabular text-[13px]">
        <div className="rounded-lg bg-[var(--accent-active-soft)] px-3 py-2">
          <div className="text-[11px] text-[var(--muted)]">Base cruise (rectangle)</div>
          <div className="font-semibold text-[var(--accent-active)]">{`${rectangleArea.toFixed(1)} m`}</div>
        </div>
        <div className="rounded-lg bg-[var(--diagram-secondary-soft)] px-3 py-2">
          <div className="text-[11px] text-[var(--muted)]">Extra from speeding up (triangle)</div>
          <div className="font-semibold text-[var(--diagram-secondary)]">{`${triangleArea.toFixed(1)} m`}</div>
        </div>
        <div className="rounded-lg bg-[var(--surface-subtle)] px-3 py-2">
          <div className="text-[11px] text-[var(--muted)]">Total distance traveled</div>
          <div className="font-semibold text-[var(--fg)]">{`${totalDisplacement.toFixed(1)} m`}</div>
        </div>
      </div>
    </div>
  );
};
