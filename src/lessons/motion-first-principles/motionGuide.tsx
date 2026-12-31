
import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { locateBeat, totalDurationMs } from '../../kit/animatedTimeline';
import type { LessonStore } from '../../kit/store';
import type { ExplainStyle } from '../../types/curriculum';
import { MOTION_PRESETS } from './model';

const GUIDE = [
  { id: 'cruise', durationMs: 5000, until: 4 },
  { id: 'accelerate', durationMs: 5000, until: 4 },
  { id: 'toss-reverse', durationMs: 4500, until: 3 },
];
const TOTAL = totalDurationMs(GUIDE);

const CAPTIONS: Record<'standard' | 'simpler' | 'game', string[]> = {
  standard: [
    'Steady cruise: the dots are evenly spaced and the position graph is a straight line.',
    'Speed up from rest: the dots stretch farther apart and the position graph curves upward.',
    'Toss & turn around at 3.0 seconds: stopped for an instant, with acceleration still pulling backward.',
  ],
  simpler: [
    'Steady cruise: the puck keeps the same speed, so the gaps between dots stay the same.',
    'Speed up from rest: the puck gets faster, so the gaps between dots grow.',
    'Toss & turn around at 3.0 seconds: the puck stops for a tiny moment, but the orange arrow is still there.',
  ],
  game: [
    'Steady cruise: the character walks at one steady speed, and the dots are evenly spaced.',
    'Speed up from rest: the character gets faster, and the dots spread farther apart.',
    'Top of a jump at 3.0 seconds: not moving for an instant, yet the orange arrow still pulls back down.',
  ],
};

export function useMotionGuide(store: LessonStore, stopLab: () => void) {
  const [active, setActive] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const elapsedRef = useRef(0);
  const activeRef = useRef(false);
  const writingRef = useRef(false);

  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const [isReduced, setIsReduced] = useState(reduced);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => {
      setIsReduced(mq.matches);
      if (mq.matches) setPlaying(false);
    };
    mq.addEventListener('change', change);
    return () => mq.removeEventListener('change', change);
  }, []);

  const apply = (time: number, fixedBeat: number | null = null) => {
    const pos = locateBeat(GUIDE, time);
    const index = fixedBeat ?? pos.index;
    const progress = fixedBeat !== null ? 1 : pos.progress;
    const beat = GUIDE[index];
    const preset = MOTION_PRESETS.find((p) => p.id === beat.id)!;
    // Move through most of the beat, then hold the result briefly.
    const t = Number((beat.until * Math.min(1, progress / 0.85)).toFixed(2));
    writingRef.current = true;
    store.setParam('v0', preset.v0);
    store.setParam('a', preset.a);
    store.setParam('t', t);
    writingRef.current = false;
    elapsedRef.current = time;
    setElapsed(time);
  };

  const stop = () => {
    activeRef.current = false;
    setActive(false);
    setPlaying(false);
    setSelected(null);
  };

  useEffect(() => {
    return store.subscribe(() => {
      if (activeRef.current && !writingRef.current) {
        activeRef.current = false;
        setActive(false);
        setPlaying(false);
        setSelected(null);
      }
    });
  }, [store]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const next = Math.min(TOTAL, elapsedRef.current + Math.min(100, Math.max(0, now - last)));
      last = now;
      apply(next);
      if (next >= TOTAL) {
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, store]);

  const jump = (index: number) => {
    stopLab();
    activeRef.current = true;
    setActive(true);
    setPlaying(false);
    let end = 0;
    for (let i = 0; i <= index; i++) end += GUIDE[i].durationMs;
    setSelected(index);
    apply(end, index);
  };

  const start = () => {
    stopLab();
    activeRef.current = true;
    setActive(true);
    if (reduced()) {
      jump(0);
      return;
    }
    setSelected(null);
    apply(0);
    setPlaying(true);
  };

  const toggle = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (elapsedRef.current >= TOTAL) {
      start();
      return;
    }
    stopLab();
    setSelected(null);
    setPlaying(true);
  };

  const index = selected ?? locateBeat(GUIDE, elapsed).index;
  return { active, playing, index, isReduced, start, toggle, jump, stop };
}

type Guide = ReturnType<typeof useMotionGuide>;

export const MotionGuide: React.FC<{ guide: Guide; style: ExplainStyle }> = ({ guide, style }) => {
  const variant = style === 'simpler' || style === 'game' ? style : 'standard';
  const button = 'learn-focus inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--accent-active)] cursor-pointer';

  if (!guide.active) {
    return (
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="button" onClick={guide.start} className="learn-focus learn-btn-secondary inline-flex items-center gap-2 min-h-[36px] px-3 text-[13px]">
          <Play className="h-3.5 w-3.5" />
          Watch guided demo
        </button>
        <span className="text-[12.5px] text-[var(--fg)]/80">See the three experiments on this track.</span>
      </div>
    );
  }

  return (
    <div className="mt-2" data-motion-guide={guide.index}>
      <p className="m-0 min-h-[2.8em] text-[13.5px] leading-[1.4] text-[var(--fg)]">
        <span className="mr-1.5 font-mono-tabular text-[12px] text-[var(--muted)]">{guide.index + 1}/{GUIDE.length}</span>
        {CAPTIONS[variant][guide.index]}
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Guided demo beats" className="flex items-center gap-1">
          {GUIDE.map((g, i) => (
            <button key={g.id} type="button" onClick={() => guide.jump(i)}
              aria-label={'Demo beat ' + (i + 1) + ': ' + CAPTIONS[variant][i]}
              aria-current={guide.index === i ? 'step' : undefined}
              className="learn-focus inline-flex h-9 w-7 items-center justify-center rounded cursor-pointer">
              <span className={'block rounded-full ' + (guide.index === i ? 'h-2.5 w-2.5 bg-[var(--accent-active)]' : 'h-2 w-2 border border-[var(--muted)]')} />
            </button>
          ))}
        </div>
        {!guide.isReduced ? (
          <>
            <button type="button" onClick={guide.toggle} className={button} aria-label={guide.playing ? 'Pause guided demo' : 'Play guided demo'}>
              {guide.playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button type="button" onClick={guide.start} className={button} aria-label="Replay guided demo">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </>
        ) : null}
        <button type="button" onClick={guide.stop} className="learn-focus learn-btn-secondary min-h-[36px] px-3 text-[13px]">
          Done watching
        </button>
      </div>
    </div>
  );
};
