import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { locateBeat, totalDurationMs } from './animatedTimeline';

export interface AnimatedBeat {
  /** Tiny caption shown while this beat plays; echo the lesson text. */
  caption: string;
  /** Beat length in milliseconds. Match it to how much this beat explains. */
  durationMs: number;
}

export interface AnimatedFrame {
  /** Current beat index (0-based). */
  beat: number;
  beatCount: number;
  /** Progress through the current beat, 0..1. Always 1 when motion is reduced. */
  progress: number;
  reducedMotion: boolean;
  /** True when the visual is narrow, so scenes can use a phone-sized layout. */
  compact: boolean;
}

const FrameContext = createContext<AnimatedFrame>({ beat: 0, beatCount: 1, progress: 1, reducedMotion: true, compact: false });

/** Read the current beat and progress inside an <Animated> scene. */
export function useAnimatedFrame(): AnimatedFrame {
  return useContext(FrameContext);
}

export interface AnimatedProps {
  beats: AnimatedBeat[];
  /** Accessible description of the whole visual. */
  label: string;
  /** SVG scene; reads the frame with useAnimatedFrame(). */
  children: React.ReactNode;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return reduced;
}

/**
 * Progressing animation player: plays a sequence of beats once when it scrolls
 * into view, then rests on the final frame. Calm controls: play/pause, replay,
 * and clickable beat dots. With prefers-reduced-motion, beats are shown as
 * still frames and stepped through with the dots.
 */
export const Animated: React.FC<AnimatedProps> = ({ beats, label, children }) => {
  const reducedMotion = usePrefersReducedMotion();
  const total = useMemo(() => totalDurationMs(beats), [beats]);
  const rootRef = useRef<HTMLElement | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const startedRef = useRef(false);
  const elapsedRef = useRef(0);
  elapsedRef.current = elapsed;
  const [selectedBeat, setSelectedBeat] = useState<number | null>(null);
  const [compact, setCompact] = useState(false);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = () => setCompact(el.getBoundingClientRect().width < 500);
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Autoplay once when the visual comes into view (never with reduced motion).
  useEffect(() => {
    const el = rootRef.current;
    if (!el || reducedMotion || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !startedRef.current) {
          startedRef.current = true;
          setPlaying(true);
          io.disconnect();
        }
      },
      { threshold: 0.45 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    if (!playing || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // Ignore reverse timestamps and avoid skipping the opening scene after a long stall.
      const delta = Math.min(100, Math.max(0, now - last));
      const next = Math.min(total, elapsedRef.current + delta);
      last = now;
      elapsedRef.current = next;
      setElapsed(next);
      if (next >= total) {
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, reducedMotion, total]);

  const pos = locateBeat(beats, elapsed);
  const [stillBeat, setStillBeat] = useState(Math.max(0, beats.length - 1));
  const currentBeat = reducedMotion ? stillBeat : selectedBeat ?? pos.index;

  const jumpTo = useCallback(
    (index: number) => {
      startedRef.current = true;
      setPlaying(false);
      if (reducedMotion) {
        setStillBeat(index);
        return;
      }
      let start = 0;
      for (let i = 0; i < index; i++) start += beats[i].durationMs;
      // Land on the end of the chosen beat so it shows that beat's finished picture.
      const end = Math.min(total, start + beats[index].durationMs);
      elapsedRef.current = end;
      // The end of one beat is the start of the next; remember the selected picture.
      setSelectedBeat(index);
      setElapsed(end);
    },
    [beats, reducedMotion, total]
  );

  const togglePlay = () => {
    startedRef.current = true;
    if (playing) {
      setPlaying(false);
      return;
    }
    setSelectedBeat(null);
    if (elapsedRef.current >= total) {
      elapsedRef.current = 0;
      setElapsed(0);
    }
    setPlaying(true);
  };

  const replay = () => {
    startedRef.current = true;
    setSelectedBeat(null);
    elapsedRef.current = 0;
    setElapsed(0);
    setPlaying(true);
  };

  const frame: AnimatedFrame = {
    beat: currentBeat,
    beatCount: beats.length,
    progress: reducedMotion || selectedBeat !== null ? 1 : pos.progress,
    reducedMotion,
    compact,
  };
  const caption = beats[currentBeat]?.caption ?? '';

  return (
    <figure
      ref={rootRef}
      aria-label={label}
      data-animated-visual
      data-beat={currentBeat}
      className="my-5 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/35 px-3 pt-3 pb-2.5 sm:px-4"
    >
      <FrameContext.Provider value={frame}>
        <div className="w-full">{children}</div>
      </FrameContext.Provider>

      <figcaption className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1">
        <p className="m-0 min-h-[2.6em] flex-1 basis-[220px] text-[13.5px] leading-[1.35] text-[var(--fg)]/85" aria-live="off">
          <span className="font-mono-tabular text-[12px] text-[var(--muted)] mr-1.5">{currentBeat + 1 + '/' + beats.length}</span>
          {caption}
        </p>
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 mr-1" role="group" aria-label="Animation beats">
            {beats.map((b, i) => (
              <button
                key={i}
                type="button"
                onClick={() => jumpTo(i)}
                aria-label={'Beat ' + (i + 1) + ': ' + b.caption}
                aria-current={i === currentBeat ? 'step' : undefined}
                className="learn-focus group inline-flex h-7 w-5 items-center justify-center cursor-pointer"
              >
                <span
                  className={
                    'block rounded-full transition-all ' +
                    (i === currentBeat
                      ? 'h-2.5 w-2.5 bg-[var(--accent-active)]'
                      : i < currentBeat || (!reducedMotion && pos.done)
                        ? 'h-2 w-2 bg-[var(--accent-active)]/45 group-hover:bg-[var(--accent-active)]/70'
                        : 'h-2 w-2 bg-[var(--border-strong)] group-hover:bg-[var(--muted)]')
                  }
                />
              </button>
            ))}
          </div>
          {!reducedMotion ? (
            <>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? 'Pause animation' : 'Play animation'}
                className="learn-focus inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)]/85 hover:border-[var(--accent-active)] cursor-pointer transition-colors"
              >
                {playing ? <Pause className="h-3.5 w-3.5" strokeWidth={2.2} /> : <Play className="h-3.5 w-3.5 fill-current" strokeWidth={2} />}
              </button>
              <button
                type="button"
                onClick={replay}
                aria-label="Replay animation"
                className="learn-focus inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)]/85 hover:border-[var(--accent-active)] cursor-pointer transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
            </>
          ) : null}
        </div>
      </figcaption>
    </figure>
  );
};
