/** Pure timeline math for <Animated> beat sequences. No React, fully testable. */

export interface BeatTiming {
  /** How long this beat plays, in milliseconds. */
  durationMs: number;
}

export interface TimelinePosition {
  /** Index of the beat showing at this time. */
  index: number;
  /** Progress through that beat, 0 at its start and 1 at its end. */
  progress: number;
  /** True once the whole sequence has finished. */
  done: boolean;
}

export function totalDurationMs(beats: readonly BeatTiming[]): number {
  return beats.reduce((sum, b) => sum + Math.max(0, b.durationMs), 0);
}

export function beatStartMs(beats: readonly BeatTiming[], index: number): number {
  let start = 0;
  for (let i = 0; i < Math.min(index, beats.length); i++) start += Math.max(0, beats[i].durationMs);
  return start;
}

/** Maps elapsed playback time to a beat and progress within it. */
export function locateBeat(beats: readonly BeatTiming[], elapsedMs: number): TimelinePosition {
  if (beats.length === 0) return { index: 0, progress: 1, done: true };
  const total = totalDurationMs(beats);
  const t = Math.max(0, elapsedMs);
  if (t >= total) return { index: beats.length - 1, progress: 1, done: true };
  let start = 0;
  for (let i = 0; i < beats.length; i++) {
    const d = Math.max(0, beats[i].durationMs);
    if (t < start + d || d === 0) {
      if (t < start + d) {
        return { index: i, progress: d === 0 ? 1 : (t - start) / d, done: false };
      }
    }
    start += d;
  }
  return { index: beats.length - 1, progress: 1, done: true };
}

/** Smooth ease-in-out (no sudden jumps), clamped to 0..1. */
export function easeInOut(p: number): number {
  const x = Math.min(1, Math.max(0, p));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

export function lerp(a: number, b: number, p: number): number {
  return a + (b - a) * p;
}

/**
 * Progress 0..1 through a sub-window [from, to] of a beat.
 * Lets one beat hold several story moments in order (e.g. walk right, then walk left).
 */
export function phase(progress: number, from: number, to: number): number {
  if (to <= from) return progress >= to ? 1 : 0;
  return Math.min(1, Math.max(0, (progress - from) / (to - from)));
}

/** Constant-acceleration motion: position and velocity after t seconds. */
export function motionAt(x0: number, v0: number, a: number, t: number): { x: number; v: number } {
  return { x: x0 + v0 * t + 0.5 * a * t * t, v: v0 + a * t };
}
