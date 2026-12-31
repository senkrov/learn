import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ControlSlider } from '../../kit/course';
import { useDerived, useLessonStore, useParam } from '../../kit/store';
import { CRASH_ACTORS, type CrashActorId, type SafetyVerdict } from './momentumMath';
import { ACTOR_LIST, CRASH_PRESETS } from './model';

interface MomentumDerived {
  actorId: CrashActorId;
  spec: (typeof CRASH_ACTORS)[CrashActorId];
  momentum: number;
  force: number;
  gs: number;
  dist: number;
  verdict: SafetyVerdict;
}

export const CrashCushionLab: React.FC = () => {
  const store = useLessonStore();
  const actorIndex = useParam<number>('actorIndex');
  const speed = useParam<number>('speed');
  const stopTime = useParam<number>('stopTime');

  const d = useDerived<MomentumDerived>();
  const actor = d.actorId;

  const [animP, setAnimP] = useState(1);
  const [playing, setPlaying] = useState(false);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      return;
    }
    const start = performance.now();
    const totalMs = 700 + stopTime * 1100;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / totalMs);
      setAnimP(p);
      if (p >= 1) {
        setPlaying(false);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, stopTime]);

  const triggerTest = () => {
    setAnimP(0);
    setPlaying(true);
  };

  const applyPreset = (preset: (typeof CRASH_PRESETS)[number]) => {
    store.setParam('actorIndex', preset.actorIndex);
    store.setParam('speed', preset.speed);
    store.setParam('stopTime', preset.stopTime);
    setAnimP(0);
    setPlaying(true);
  };

  const tierColor =
    d.verdict.tier === 'gentle' || d.verdict.tier === 'firm'
      ? 'var(--accent-active)'
      : 'var(--diagram-secondary)';

  const cushionW = 14 + (stopTime / 0.6) * 56;
  const wallX = 248;
  const hitP = 0.55;
  const approach = Math.min(1, animP / hitP);
  const squish = animP > hitP ? (animP - hitP) / (1 - hitP) : 0;
  const currentCushionW = Math.max(8, cushionW * (1 - squish * 0.55));
  const actorX = 40 + approach * (wallX - cushionW - 58) + squish * (cushionW - currentCushionW);

  const chartBaseY = 144;
  const chartLeft = 36;
  const chartW = 224;
  const pulseW = Math.max(10, (stopTime / 0.6) * (chartW - 24));
  const pulseH = Math.min(112, Math.max(10, (d.gs / 100) * 112));
  const pulsePath = `M${chartLeft + 10} ${chartBaseY} Q${chartLeft + 10 + pulseW / 2} ${chartBaseY - pulseH * 1.8} ${chartLeft + 10 + pulseW} ${chartBaseY} Z`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {CRASH_PRESETS.map((preset) => {
          const active =
            actorIndex === preset.actorIndex &&
            speed === preset.speed &&
            Math.abs(stopTime - preset.stopTime) < 0.005;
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

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Moving object">
        <span className="text-[12px] font-medium text-[var(--muted)] mr-1">Object:</span>
        {ACTOR_LIST.map((id, idx) => (
          <button
            key={id}
            type="button"
            onClick={() => store.setParam('actorIndex', idx)}
            className={`learn-btn-secondary learn-focus text-[12px] py-1 px-2.5 ${
              actorIndex === idx ? 'border-[var(--accent-active)] bg-[var(--accent-active-soft)] text-[var(--fg)]' : ''
            }`}
          >
            {CRASH_ACTORS[id].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
          <div className="mb-1.5 flex items-center justify-between text-[12px] text-[var(--muted)]">
            <span className="font-semibold text-[var(--fg)]">Impact Test Track</span>
            <span>Cushion: {stopTime.toFixed(2)} s</span>
          </div>
          <svg viewBox="0 0 280 166" className="block h-auto w-full select-none" role="img" aria-label="Crash cushion test track">
            <line x1={16} y1={118} x2={264} y2={118} stroke="var(--border-strong)" strokeWidth={2} />
            <rect x={wallX} y={52} width={12} height={66} rx={2} fill="var(--border-strong)" />
            <rect
              x={wallX - currentCushionW}
              y={66}
              width={currentCushionW}
              height={52}
              rx={5}
              fill="var(--accent-active)"
              fillOpacity={0.3}
              stroke="var(--accent-active)"
              strokeWidth={1.8}
            />
            <rect
              x={actorX - 20}
              y={actor === 'truck' ? 68 : actor === 'sedan' ? 82 : 88}
              width={actor === 'truck' ? 42 : actor === 'sedan' ? 36 : 24}
              height={actor === 'truck' ? 48 : actor === 'sedan' ? 34 : 28}
              rx={5}
              fill={tierColor}
            />
            <text x={140} y={146} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={tierColor}>
              {d.verdict.label} ({d.gs.toFixed(1)} Gs)
            </text>
          </svg>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
          <div className="mb-1.5 flex items-center justify-between text-[12px] text-[var(--muted)]">
            <span className="font-semibold text-[var(--fg)]">Impact Force Pulse</span>
            <span>Peak: {Math.round(d.force).toLocaleString()} N</span>
          </div>
          <svg viewBox="0 0 280 166" className="block h-auto w-full select-none" role="img" aria-label="Impact force versus stopping time">
            <line x1={chartLeft} y1={24} x2={chartLeft} y2={chartBaseY} stroke="var(--border-strong)" strokeWidth={1.5} />
            <line x1={chartLeft} y1={chartBaseY} x2={264} y2={chartBaseY} stroke="var(--border-strong)" strokeWidth={1.5} />
            <path d={pulsePath} fill={tierColor} fillOpacity={0.32} stroke={tierColor} strokeWidth={2.4} />
            <text x={chartLeft - 6} y={32} textAnchor="end" fontSize={10} fill="var(--muted)">
              High
            </text>
            <text x={chartLeft - 6} y={chartBaseY} textAnchor="end" fontSize={10} fill="var(--muted)">
              0
            </text>
            <text x={150} y={160} textAnchor="middle" fontSize={10.5} fill="var(--muted)">
              Stopping time ({stopTime.toFixed(2)} s) — taller spike = harder hit
            </text>
          </svg>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={triggerTest} className="learn-btn-primary learn-focus text-[13px]">
          {playing ? <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          {playing ? 'Restart test' : 'Run impact test'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ControlSlider p="speed" label="Impact speed" tone="accent" showReset />
        <ControlSlider p="stopTime" label="Stopping time (cushion)" tone="secondary" showReset />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono-tabular text-[13px]">
        <div className="rounded-lg bg-[var(--surface-subtle)] px-3.5 py-2.5">
          <div className="text-[11px] uppercase tracking-wider text-[var(--muted)]">Momentum (mass × speed)</div>
          <div className="mt-0.5 font-semibold text-[var(--fg)]">{Math.round(d.momentum).toLocaleString()} kg·m/s</div>
        </div>
        <div className="rounded-lg bg-[var(--surface-subtle)] px-3.5 py-2.5">
          <div className="text-[11px] uppercase tracking-wider text-[var(--muted)]">Average stopping force</div>
          <div className="mt-0.5 font-semibold text-[var(--fg)]">{Math.round(d.force).toLocaleString()} N</div>
        </div>
        <div className="rounded-lg bg-[var(--surface-subtle)] px-3.5 py-2.5">
          <div className="text-[11px] uppercase tracking-wider text-[var(--muted)]">Deceleration & distance</div>
          <div className="mt-0.5 font-semibold text-[var(--fg)]">
            {d.gs.toFixed(1)} Gs · {d.dist.toFixed(2)} m
          </div>
        </div>
      </div>
    </div>
  );
};

