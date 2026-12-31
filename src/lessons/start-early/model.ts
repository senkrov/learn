import { defineModel, fmt, pick } from '../../kit/model';
import type { TryResult } from '../../kit/LessonPage';
import { balanceAt, savedAfter, twoSavers, type TwoSavers } from './startEarlyMath';

export const BASE = {
  monthly: 400,
  yearly: 4800,
  earlyStart: 25,
  earlyYears: 10,
  lateStart: 35,
  endAge: 65,
  ratePct: 7,
  wait: 5,
} as const;

export const base = twoSavers(BASE.yearly, BASE.earlyStart, BASE.earlyYears, BASE.lateStart, BASE.endAge, BASE.ratePct);

const usd = (v: number) => fmt(v, { prefix: '$' });
const round1k = (v: number) => Math.round(v / 1000) * 1000;

export const guessQuestion = `Ben retires with about ${usd(round1k(base.lateEnd))}. How much does Ana have at ${BASE.endAge}?`;

export type StartEarly = TwoSavers & { years: number; stopAge: number };

export function tryIt(v: Record<string, number>): TryResult {
  const yearly = v.monthly * 12;
  const years = Math.max(0, Math.round(v.retire - v.age));
  const now = Math.round(savedAfter(yearly, years, BASE.ratePct));
  const later = Math.round(savedAfter(yearly, Math.max(0, years - BASE.wait), BASE.ratePct));
  if (years === 0) {
    return { answer: '$0', meaning: 'Pick a retirement age later than your age today.', tone: 'muted' };
  }
  const skippedCash = yearly * Math.min(BASE.wait, years);
  return {
    answer: usd(now),
    meaning: `Saving ${usd(v.monthly)}/month from age ${fmt(v.age)} to ${fmt(v.retire)} at ${BASE.ratePct}% yearly growth.`,
    next: `Putting it off ${BASE.wait} years would cost about ${usd(now - later)} at retirement — even though you only skipped ${usd(skippedCash)} in deposits.`,
    tone: 'pass',
  };
}

export default defineModel({
  spec: {
    objective:
      'Explain why starting monthly paycheck savings in your twenties beats saving three times as much later, and price a five-year delay.',
    misconception: 'Whoever deposits the most cash retires with the most, regardless of when they start.',
  },
  params: {
    years: { initial: BASE.earlyYears, min: 1, max: 15, step: 1, suffix: ' years', label: 'Years Ana saves', tone: 'pass' },
  },
  derive: (p): StartEarly => ({
    ...twoSavers(BASE.yearly, BASE.earlyStart, p.years, BASE.lateStart, BASE.endAge, BASE.ratePct),
    years: p.years,
    stopAge: BASE.earlyStart + p.years,
  }),
  recall: [
    {
      id: 'early',
      make: (rng) => {
        const monthly = pick(rng, [200, 300, 400, 500]);
        const yearly = monthly * 12;
        const end = balanceAt(yearly, 25, 10, 65, 7);
        return {
          prompt: `You save ${usd(monthly)} a month (${usd(yearly)}/year) from age 25 to 35, then stop. At 7% yearly growth, about how much do you have at 65?`,
          answer: end,
          tolerance: Math.round(end * 0.15),
          prefix: '$',
          explain: `Your ${usd(yearly * 10)} grows to ${usd(savedAfter(yearly, 10, 7))} by 35, then doubles roughly three times by 65: about ${usd(end)}.`,
        };
      },
    },
    {
      id: 'late',
      make: (rng) => {
        const monthly = pick(rng, [250, 400, 500]);
        const yearly = monthly * 12;
        const start = pick(rng, [35, 40, 45]);
        const n = 65 - start;
        const end = balanceAt(yearly, start, n, 65, 7);
        return {
          prompt: `You save ${usd(monthly)} a month (${usd(yearly)}/year) from age ${start} to 65 at 7% yearly growth. About how much do you have at 65?`,
          answer: end,
          tolerance: Math.round(end * 0.15),
          prefix: '$',
          explain: `You deposit ${usd(yearly * n)} over ${n} years, growing to about ${usd(end)} by age 65.`,
        };
      },
    },
    {
      id: 'wait',
      make: (rng) => {
        const monthly = pick(rng, [300, 400, 500]);
        const yearly = monthly * 12;
        const age = pick(rng, [25, 30, 35]);
        const n = 65 - age;
        const now = savedAfter(yearly, n, 7);
        const later = savedAfter(yearly, n - 5, 7);
        return {
          prompt: `You can save ${usd(monthly)} a month at 7% growth until 65. Roughly how much less do you retire with if you wait from age ${age} until ${age + 5} to start?`,
          answer: now - later,
          tolerance: Math.round((now - later) * 0.15),
          prefix: '$',
          explain: `Starting at ${age} reaches ${usd(now)}; waiting until ${age + 5} reaches ${usd(later)}. Delaying ${usd(yearly * 5)} in deposits costs ${usd(now - later)}.`,
        };
      },
    },
  ],
});
