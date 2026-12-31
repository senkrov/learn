import { describe, expect, it } from 'vitest';
import {
  beatStartMs,
  easeInOut,
  locateBeat,
  motionAt,
  phase,
  totalDurationMs,
} from '../kit/animatedTimeline';

const beats = [{ durationMs: 1000 }, { durationMs: 2000 }, { durationMs: 1000 }];

describe('animated timeline', () => {
  it('adds up beat durations and finds beat starts', () => {
    expect(totalDurationMs(beats)).toBe(4000);
    expect(beatStartMs(beats, 0)).toBe(0);
    expect(beatStartMs(beats, 2)).toBe(3000);
  });

  it('maps elapsed time to the right beat and progress', () => {
    expect(locateBeat(beats, 0)).toEqual({ index: 0, progress: 0, done: false });
    expect(locateBeat(beats, 500)).toEqual({ index: 0, progress: 0.5, done: false });
    expect(locateBeat(beats, 2000)).toEqual({ index: 1, progress: 0.5, done: false });
    expect(locateBeat(beats, 3500)).toEqual({ index: 2, progress: 0.5, done: false });
  });

  it('rests on the final frame of the last beat when finished', () => {
    expect(locateBeat(beats, 4000)).toEqual({ index: 2, progress: 1, done: true });
    expect(locateBeat(beats, 9999)).toEqual({ index: 2, progress: 1, done: true });
    expect(locateBeat([], 10).done).toBe(true);
  });

  it('eases smoothly and clamps', () => {
    expect(easeInOut(-1)).toBe(0);
    expect(easeInOut(2)).toBe(1);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
    expect(easeInOut(0.25)).toBeLessThan(0.25);
  });

  it('splits a beat into ordered sub-moments', () => {
    expect(phase(0.1, 0.2, 0.6)).toBe(0);
    expect(phase(0.4, 0.2, 0.6)).toBeCloseTo(0.5);
    expect(phase(0.9, 0.2, 0.6)).toBe(1);
  });

  it('keeps motion physically consistent: +2 m/s each second from rest gives 0, 2, 4, 6', () => {
    expect([0, 1, 2, 3].map((t) => motionAt(0, 0, 2, t).v)).toEqual([0, 2, 4, 6]);
    expect(motionAt(0, 6, -2, 3).v).toBe(0);
    expect(motionAt(0, 6, -2, 5).v).toBe(-4);
    expect(motionAt(0, 5, 0, 2).x).toBe(10);
  });
});
