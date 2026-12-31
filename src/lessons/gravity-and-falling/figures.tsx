import React, { useEffect, useRef, useState } from 'react';
import { CircleOff, Pause, Play, RotateCcw, Wind } from 'lucide-react';
import { ControlSlider } from '../../kit/course';
import { useDerived, useLessonStore, useParam } from '../../kit/store';
import {
  DROP_OBJECTS,
  G,
  fallStateAt,
  mpsToMph,
  type DropObjectId,
  type FallState,
} from './gravityMath';
import { COMPARE_LIST, DROP_PRESETS } from './model';

interface GravityDerived {
  compareId: DropObjectId;
  steel: FallState;
  compare: FallState;
  compareSpec: (typeof DROP_OBJECTS)[DropObjectId];
  steelImpactT: number;
  compareImpactT: number;
  steelImpactSpeed: number;
  compareImpactSpeed: number;
  maxTime: number;
}

export const DropTowerLab: React.FC = () => {
  const store = useLessonStore();
  const height = useParam<number>('height');
  const time = useParam<number>('time');
  const airOn = useParam<boolean>('airOn');
  const compareIndex = useParam<number>('compareIndex');

  const d = useDerived<GravityDerived>();
  const compare = d.compareId;

  const [playing, setPlaying] = useState(false);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number | null>(null);
  const timeRef = useRef(time);
  timeRef.current = time;

  const playCap = Math.min(8, Math.max(d.steelImpactT + 0.3, Math.min(d.compareImpactT, 8)));

  useEffect(() => {
    if (!playing) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastRef.current = null;
      return;
    }
    const tick = (now: number) => {
      if (lastRef.current === null) lastRef.current = now;
      const dt = Math.min(0.05, (now - lastRef.current) / 1000);
      lastRef.current = now;
      const next = timeRef.current + dt;
      if (next >= playCap) {
        store.setParam('time', Number(playCap.toFixed(2)));
        setPlaying(false);
        return;
      }
      store.setParam('time', Number(next.toFixed(2)));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, playCap, store]);

  const applyPreset = (preset: (typeof DROP_PRESETS)[number]) => {
    setPlaying(false);
    store.setParam('height', preset.height);
    store.setParam('compareIndex', preset.compareIndex);
    store.setParam('airOn', preset.airOn);
    store.setParam('time', 0);
    setTimeout(() => setPlaying(true), 20);
  };

  const togglePlay = () => {
    if (!playing && time >= playCap - 0.05) {
      store.setParam('time', 0);
    }
    setPlaying((p) => !p);
  };

  const replay = () => {
    setPlaying(false);
    store.setParam('time', 0);
    setTimeout(() => setPlaying(true), 20);
  };

  const chartTMax = Math.max(3, Math.ceil(playCap));
  const chartVMax = Math.max(30, Math.ceil(Math.max(d.steelImpactSpeed, d.compareImpactSpeed, 25) / 10) * 10);
  const steps = 40;
  const steelPts: string[] = [];
  const comparePts: string[] = [];
  const plotX = (t: number) => 42 + (t / chartTMax) * 238;
  const plotY = (v: number) => 176 - (v / chartVMax) * 144;

  for (let i = 0; i <= steps; i++) {
    const ti = (i / steps) * chartTMax;
    const st = fallStateAt(height, ti, airOn, DROP_OBJECTS.steel.terminalSpeed, G);
    const cp = fallStateAt(height, ti, airOn, d.compareSpec.terminalSpeed, G);
    steelPts.push(`${plotX(ti).toFixed(1)},${plotY(st.speed).toFixed(1)}`);
    comparePts.push(`${plotX(ti).toFixed(1)},${plotY(cp.speed).toFixed(1)}`);
  }

  const topY = 28;
  const groundY = 188;
  const yOfDist = (dist: number) => topY + (Math.min(height, dist) / Math.max(1, height)) * (groundY - topY);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {DROP_PRESETS.map((preset) => {
          const active =
            height === preset.height && compareIndex === preset.compareIndex && airOn === preset.airOn;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`learn-btn-secondary learn-focus text-[12.5px] ${
                active ? 'border-[var(--accent-active)] bg-[var(--accent-active-soft)] text-[var(--fg)]' : ''
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div
          className="inline-flex rounded-lg border border-[var(--border-strong)] p-0.5 bg-[var(--surface-subtle)]"
          role="group"
          aria-label="Air resistance"
        >
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              store.setParam('airOn', true);
            }}
            className={`learn-focus inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
              airOn ? 'bg-[var(--accent-active)] text-[var(--bg)]' : 'text-[var(--muted)] hover:text-[var(--fg)]'
            }`}
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            Air ON
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              store.setParam('airOn', false);
            }}
            className={`learn-focus inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
              !airOn ? 'bg-[var(--accent-active)] text-[var(--bg)]' : 'text-[var(--muted)] hover:text-[var(--fg)]'
            }`}
          >
            <CircleOff className="h-3.5 w-3.5" aria-hidden="true" />
            Vacuum (No Air)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Compare object">
          <span className="text-[12px] font-medium text-[var(--muted)] mr-1">Compare steel ball with:</span>
          {COMPARE_LIST.map((id, idx) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setPlaying(false);
                store.setParam('compareIndex', idx);
              }}
              className={`learn-btn-secondary learn-focus text-[12px] py-1 px-2.5 ${
                compareIndex === idx ? 'border-[var(--accent-active)] bg-[var(--accent-active-soft)] text-[var(--fg)]' : ''
              }`}
            >
              {DROP_OBJECTS[id].label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
          <div className="mb-1.5 flex items-center justify-between text-[12px] text-[var(--muted)]">
            <span className="font-semibold text-[var(--fg)]">Drop Tower ({height} m)</span>
            <span>{airOn ? 'Normal air' : 'Vacuum chamber'}</span>
          </div>
          <svg viewBox="0 0 280 214" className="block h-auto w-full select-none" role="img" aria-label="Side by side drop tower">
            <line x1={38} y1={topY} x2={38} y2={groundY} stroke="var(--border-strong)" strokeWidth={1.6} />
            {[0, 0.5, 1].map((frac) => {
              const y = topY + frac * (groundY - topY);
              const labelH = Math.round(height * (1 - frac));
              return (
                <g key={frac}>
                  <line x1={32} y1={y} x2={42} y2={y} stroke="var(--border-strong)" strokeWidth={1.5} />
                  <text x={28} y={y + 4} textAnchor="end" fontSize={10.5} fill="var(--muted)">
                    {labelH}m
                  </text>
                </g>
              );
            })}

            <line x1={46} y1={groundY + 10} x2={266} y2={groundY + 10} stroke="var(--border-strong)" strokeWidth={2.5} />

            <circle
              cx={108}
              cy={yOfDist(d.steel.distanceFallen)}
              r={10}
              fill="var(--diagram-secondary)"
              stroke="var(--fg)"
              strokeWidth={1.4}
            />
            <text x={108} y={groundY + 24} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--fg)">
              Steel ball
            </text>
            {d.steel.landed && (
              <text x={108} y={groundY - 8} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="var(--diagram-secondary)">
                {d.steelImpactT.toFixed(1)}s
              </text>
            )}

            <g transform={`translate(202 ${yOfDist(d.compare.distanceFallen)})`}>
              {compare === 'parachute' && airOn ? (
                <path d="M-22 -12 Q0 -30 22 -12 Z" fill="var(--accent-active)" fillOpacity={0.35} stroke="var(--accent-active)" strokeWidth={1.8} />
              ) : null}
              {compare === 'feather' ? (
                <path d="M-13 2 Q0 -7 13 -2 Q0 7 -13 2 Z" fill="var(--accent-active)" fillOpacity={0.35} stroke="var(--accent-active)" strokeWidth={1.8} />
              ) : compare === 'phone' ? (
                <rect x={-7} y={-11} width={14} height={22} rx={2.5} fill="var(--fg)" stroke="var(--accent-active)" strokeWidth={1.8} />
              ) : (
                <circle cx={0} cy={0} r={10} fill="var(--accent-active)" stroke="var(--fg)" strokeWidth={1.4} />
              )}
              {airOn && d.compare.dragRatio > 0.05 && !d.compare.landed && (
                <line
                  x1={18}
                  y1={0}
                  x2={18}
                  y2={-Math.max(8, d.compare.dragRatio * 30)}
                  stroke="var(--accent-active)"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
              )}
            </g>
            <text x={202} y={groundY + 24} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--fg)">
              {d.compareSpec.label}
            </text>
            {d.compare.landed && (
              <text x={202} y={groundY - 8} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="var(--accent-active)">
                {d.compareImpactT.toFixed(1)}s
              </text>
            )}
          </svg>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
          <div className="mb-1.5 flex items-center justify-between text-[12px] text-[var(--muted)]">
            <span className="font-semibold text-[var(--fg)]">Speed over time (m/s)</span>
            <span>Time: {time.toFixed(2)} s</span>
          </div>
          <svg viewBox="0 0 296 214" className="block h-auto w-full select-none" role="img" aria-label="Speed versus time graph">
            <line x1={42} y1={28} x2={42} y2={176} stroke="var(--border-strong)" strokeWidth={1.5} />
            <line x1={42} y1={176} x2={280} y2={176} stroke="var(--border-strong)" strokeWidth={1.5} />

            {[0, 0.5, 1].map((frac) => {
              const v = Math.round(chartVMax * frac);
              const y = plotY(v);
              return (
                <g key={frac}>
                  <line x1={38} y1={y} x2={280} y2={y} stroke="var(--border)" strokeWidth={1} strokeDasharray="3 3" />
                  <text x={34} y={y + 4} textAnchor="end" fontSize={10.5} fill="var(--muted)">
                    {v}
                  </text>
                </g>
              );
            })}

            {[0, 0.5, 1].map((frac) => {
              const tVal = chartTMax * frac;
              const x = plotX(tVal);
              return (
                <text key={frac} x={x} y={193} textAnchor="middle" fontSize={10.5} fill="var(--muted)">
                  {tVal.toFixed(1)}s
                </text>
              );
            })}

            <polyline fill="none" stroke="var(--diagram-secondary)" strokeWidth={2.4} points={steelPts.join(' ')} />
            <polyline fill="none" stroke="var(--accent-active)" strokeWidth={2.6} points={comparePts.join(' ')} />

            <line
              x1={plotX(Math.min(time, chartTMax))}
              y1={28}
              x2={plotX(Math.min(time, chartTMax))}
              y2={176}
              stroke="var(--fg)"
              strokeWidth={1.2}
              strokeDasharray="3 3"
              opacity={0.55}
            />
            <circle cx={plotX(Math.min(d.steel.t, chartTMax))} cy={plotY(d.steel.speed)} r={4.5} fill="var(--diagram-secondary)" />
            <circle cx={plotX(Math.min(d.compare.t, chartTMax))} cy={plotY(d.compare.speed)} r={4.5} fill="var(--accent-active)" />

            <text x={50} y={20} fontSize={10.5} fontWeight={600} fill="var(--diagram-secondary)">
              ● Steel ball
            </text>
            <text x={136} y={20} fontSize={10.5} fontWeight={600} fill="var(--accent-active)">
              ● {d.compareSpec.label}
            </text>
          </svg>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={togglePlay} className="learn-btn-primary learn-focus text-[13px]">
          {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          {playing ? 'Pause drop' : 'Drop both'}
        </button>
        <button type="button" onClick={replay} className="learn-btn-secondary learn-focus text-[13px]">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Replay
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ControlSlider p="height" label="Drop height" tone="accent" showReset />
        <ControlSlider p="time" label="Scrub time" tone="muted" />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 font-mono-tabular text-[13px]">
        <div className="rounded-lg bg-[var(--surface-subtle)] px-3.5 py-2.5">
          <div className="text-[11px] uppercase tracking-wider text-[var(--muted)]">Steel ball at impact</div>
          <div className="mt-0.5 text-[var(--fg)]">
            <strong>{d.steelImpactSpeed.toFixed(1)} m/s</strong> ({Math.round(mpsToMph(d.steelImpactSpeed))} mph) in{' '}
            <strong>{d.steelImpactT.toFixed(2)} s</strong>
          </div>
        </div>
        <div className="rounded-lg bg-[var(--surface-subtle)] px-3.5 py-2.5">
          <div className="text-[11px] uppercase tracking-wider text-[var(--muted)]">{d.compareSpec.label} at impact</div>
          <div className="mt-0.5 text-[var(--fg)]">
            <strong>{d.compareImpactSpeed.toFixed(1)} m/s</strong> ({Math.round(mpsToMph(d.compareImpactSpeed))} mph) in{' '}
            <strong>{d.compareImpactT.toFixed(2)} s</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

