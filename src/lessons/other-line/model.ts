import { defineModel, fmt, pick } from '../../kit/model';
import type { TryResult } from '../../kit/LessonPage';
import { beatenPct, fastestPct, shoppingTrips, unluckyTrips } from './otherLineMath';

export const BASE = { lines: 3, trips: 100, tripsPerYear: 50 } as const;
export const base = { ...shoppingTrips(BASE.lines, BASE.trips), fastestPct: fastestPct(BASE.lines) };

const pct = (v: number) => fmt(v, { suffix: '%' });

export function tryIt(v: Record<string, number>): TryResult {
  const lines = Math.max(1, Math.round(v.lines));
  const unlucky = Math.round(unluckyTrips(lines, v.trips));
  return {
    answer: pct(fastestPct(lines)),
    meaning:
      lines === 1
        ? 'With a single shared line, nobody gets stuck behind one slow register.'
        : `How often your lane finishes first. Another lane beats yours ${pct(beatenPct(lines))} of the time.`,
    next: `Over ${fmt(v.trips)} trips a year, you'll watch another lane win about ${fmt(unlucky)} ${unlucky === 1 ? 'time' : 'times'} — completely normal.`,
    tone: lines <= 2 ? 'pass' : 'secondary',
  };
}

export default defineModel({
  spec: {
    objective:
      'Recognize why another checkout line or traffic lane beats yours most of the time, and resist wasteful lane-switching.',
    misconception: 'If neighboring lines or traffic lanes usually move faster, you have bad luck or poor judgment.',
  },
  params: {
    lines: { initial: BASE.lines, min: 2, max: 10, step: 1, label: 'Number of lines', tone: 'accent' },
  },
  derive: (p) => shoppingTrips(p.lines, BASE.trips),
  recall: [
    {
      id: 'fastest',
      make: (rng) => {
        const lines = pick(rng, [2, 3, 4, 5, 6]);
        const f = fastestPct(lines);
        return {
          prompt: `A supermarket has ${lines} open registers moving at similar speeds. About what percent of trips will your register finish fastest?`,
          answer: f,
          tolerance: 3,
          suffix: '%',
          explain: `Each register wins 1 time in ${lines}, or about ${pct(f)}.`,
        };
      },
    },
    {
      id: 'beaten',
      make: (rng) => {
        const lines = pick(rng, [3, 4, 5, 8]);
        const b = beatenPct(lines);
        return {
          prompt: `On a ${lines}-lane highway in heavy traffic, about what percent of the time is at least one other lane moving faster than yours?`,
          answer: b,
          tolerance: 3,
          suffix: '%',
          explain: `Your lane is fastest 1 time in ${lines}; another lane wins ${lines - 1} times in ${lines} (${pct(b)}).`,
        };
      },
    },
    {
      id: 'unlucky-trips',
      make: (rng) => {
        const lines = pick(rng, [3, 4, 5]);
        const trips = pick(rng, [20, 50, 100]);
        const u = unluckyTrips(lines, trips);
        return {
          prompt: `You buy groceries ${trips} times a year at a store with ${lines} checkout lines. About how many trips will another line beat yours?`,
          answer: u,
          tolerance: Math.max(2, u * 0.1),
          explain: `Another line wins ${lines - 1} out of ${lines} times: ${trips} × ${lines - 1} ÷ ${lines} ≈ ${fmt(u)} trips.`,
        };
      },
    },
  ],
});
