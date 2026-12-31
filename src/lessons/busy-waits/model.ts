import { defineModel, fmt, pick } from '../../kit/model';
import type { TryResult } from '../../kit/LessonPage';
import { averageWait, clinic, visitsOfWait } from './busyWaitsMath';

export const BASE = { busyPct: 90, visitMin: 10, spareMin: 6 } as const;
export const CALM_PCT = 80;
export const base = clinic(BASE.busyPct, BASE.visitMin);

const one = (v: number) => fmt(v, { d: v >= 10 || Math.abs(v - Math.round(v)) < 0.05 ? 0 : 1 });
const mins = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return fmt(r, { d: r < 10 && !Number.isInteger(r) ? 1 : 0, suffix: ' min' });
};

export function tryIt(v: Record<string, number>): TryResult {
  const wait = averageWait(v.busy, v.minutes);
  let next: string;
  if (v.busy > CALM_PCT) {
    const calm = averageWait(CALM_PCT, v.minutes);
    next = `Leaving 20% breathing room (${CALM_PCT}% full) drops the wait to ${mins(calm)} — saving ${mins(wait - calm)}.`;
  } else {
    next = `You have healthy breathing room. Pushing to 90% full would stretch waits to ${mins(averageWait(90, v.minutes))}.`;
  }
  return {
    answer: mins(wait),
    meaning: `Average wait before being seen — about ${one(visitsOfWait(v.busy))} tasks' worth of backlog.`,
    next,
    tone: v.busy > CALM_PCT ? 'secondary' : 'pass',
  };
}

export default defineModel({
  spec: {
    objective:
      'Estimate how waits explode past 80% capacity in clinics, shops, or your own workday, and leave 20% breathing room.',
    misconception: 'A clinic or schedule that is 90% booked still has 10% free time, so waits should be brief.',
  },
  params: {
    busyPct: { initial: BASE.busyPct, min: 10, max: 97, step: 1, suffix: '%', label: 'How full the schedule is', tone: 'accent' },
  },
  derive: (p) => clinic(p.busyPct, BASE.visitMin),
  recall: [
    {
      id: 'wait',
      make: (rng) => {
        const busy = pick(rng, [50, 75, 80, 90, 95]);
        const each = pick(rng, [4, 6, 10, 15]);
        const w = averageWait(busy, each);
        return {
          prompt: `A barber shop is busy ${busy}% of the day and each haircut takes ${each} minutes. About how many minutes is the average wait?`,
          answer: w,
          tolerance: Math.max(1, w * 0.15),
          decimals: w < 10 ? 1 : 0,
          suffix: ' min',
          explain: `Busy ÷ spare = ${busy} ÷ ${100 - busy} ≈ ${fmt(visitsOfWait(busy), { d: 1 })} haircuts of backlog × ${each} min ≈ ${mins(w)}.`,
        };
      },
    },
    {
      id: 'visits',
      make: (rng) => {
        const busy = pick(rng, [50, 75, 80, 90, 95]);
        const n = visitsOfWait(busy);
        return {
          prompt: `You pack your workday ${busy}% full. An urgent new task waits behind about how many tasks' worth of backlog on average?`,
          answer: n,
          tolerance: Math.max(0.5, n * 0.15),
          decimals: 1,
          explain: `Busy ÷ spare = ${busy} ÷ ${100 - busy} ≈ ${fmt(n, { d: 1 })} tasks.`,
        };
      },
    },
    {
      id: 'savings',
      make: (rng) => {
        const busy = pick(rng, [90, 95]);
        const each = pick(rng, [5, 6, 10]);
        const now = averageWait(busy, each);
        const calm = averageWait(CALM_PCT, each);
        const saved = now - calm;
        return {
          prompt: `A walk-in clinic is ${busy}% booked with ${each}-minute visits. How many minutes of lobby wait does it save per patient by easing to ${CALM_PCT}% booked?`,
          answer: saved,
          tolerance: Math.max(2, saved * 0.15),
          suffix: ' min',
          explain: `At ${busy}%: ${mins(now)}. At ${CALM_PCT}%: ${mins(calm)}. Easing slightly saves ${mins(saved)} per person.`,
        };
      },
    },
  ],
});
