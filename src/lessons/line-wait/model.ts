import { defineModel, fmt, pick } from '../../kit/model';
import type { TryResult } from '../../kit/LessonPage';
import { line, lineWait } from './lineWaitMath';

export const BASE = { ahead: 6, minutesEach: 4, counters: 2 } as const;
export const base = line(BASE.ahead, BASE.minutesEach, BASE.counters);

const mins = (v: number) => fmt(v, { d: v > 0 && v < 10 && !Number.isInteger(v) ? 1 : 0, suffix: ' min' });

export function tryIt(v: Record<string, number>): TryResult {
  const wait = lineWait(v.ahead, v.each, v.counters);
  const oneMore = lineWait(v.ahead, v.each, v.counters + 1);
  let next: string;
  if (wait <= 10) next = 'Quick enough to stay in line.';
  else if (wait <= 20) next = `If one more counter opens, your wait drops to about ${mins(oneMore)}.`;
  else next = `Long wait — coming back at an off-peak hour will likely save time.`;
  return {
    answer: mins(wait),
    meaning: `Estimated wait before it's your turn.`,
    next,
    tone: wait <= 10 ? 'pass' : 'secondary',
  };
}

export default defineModel({
  spec: {
    objective:
      'Time one customer and count open counters to predict your wait in any store, airport, or coffee line before committing.',
    misconception: 'A long-looking line always means a long wait, regardless of how many counters feed it.',
  },
  params: {
    counters: { initial: BASE.counters, min: 1, max: 3, step: 1, label: 'Open counters', tone: 'accent' },
  },
  derive: (p) => line(BASE.ahead, BASE.minutesEach, p.counters),
  recall: [
    {
      id: 'wait',
      make: (rng) => {
        const ahead = pick(rng, [6, 8, 10, 12]);
        const each = pick(rng, [2, 3, 4, 5]);
        const counters = pick(rng, [1, 2, 3, 4]);
        const w = lineWait(ahead, each, counters);
        return {
          prompt: `At airport bag drop, ${ahead} travelers are ahead of you, ${counters} ${counters === 1 ? 'desk is' : 'desks are'} open, and each bag drop takes ${each} minutes. About how long will you wait?`,
          answer: w,
          tolerance: Math.max(1, w * 0.15),
          decimals: Number.isInteger(w) ? 0 : 1,
          suffix: ' min',
          explain: `${ahead} × ${each} min = ${ahead * each} min of work ÷ ${counters} ${counters === 1 ? 'desk' : 'desks'} = ${mins(w)}.`,
        };
      },
    },
    {
      id: 'pick-line',
      make: (rng) => {
        const a = pick(rng, [4, 5, 6]);
        const b = pick(rng, [10, 12]);
        const each = pick(rng, [3, 4]);
        const wa = lineWait(a, each, 1);
        const wb = lineWait(b, each, 3);
        const diff = Math.abs(wa - wb);
        return {
          prompt: `Register A has ${a} shoppers for 1 cashier. Self-checkout B has ${b} shoppers feeding 3 kiosks. Everyone takes ${each} minutes. How many minutes apart are the two waits?`,
          answer: diff,
          tolerance: 1.5,
          suffix: ' min',
          explain: `A: ${a} × ${each} ÷ 1 = ${mins(wa)}. B: ${b} × ${each} ÷ 3 = ${mins(wb)}. Gap: ${mins(diff)}.`,
        };
      },
    },
    {
      id: 'minutes-each',
      make: (rng) => {
        const ahead = pick(rng, [8, 10, 12]);
        const counters = pick(rng, [2, 4]);
        const each = pick(rng, [2, 3, 5]);
        const w = lineWait(ahead, each, counters);
        return {
          prompt: `At a coffee bar with ${counters} baristas, you waited ${fmt(w, { d: Number.isInteger(w) ? 0 : 1 })} minutes behind ${ahead} people. About how many minutes did each order take?`,
          answer: each,
          tolerance: 0.6,
          suffix: ' min',
          explain: `${fmt(w, { d: Number.isInteger(w) ? 0 : 1 })} min × ${counters} baristas ÷ ${ahead} orders = ${each} minutes per order.`,
        };
      },
    },
  ],
});
