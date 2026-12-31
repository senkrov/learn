import { defineModel, fmt, pick } from '../../kit/model';
import type { TryResult } from '../../kit/LessonPage';
import { doublingTimes, grow, quickDouble, yearsToDouble } from './doublingMath';

export const BASE = { amount: 1000, ratePct: 7, horizon: 30, shortcut: 72 } as const;
export const base = {
  years: yearsToDouble(BASE.ratePct),
  quick: quickDouble(BASE.ratePct),
  end: Math.round(grow(BASE.amount, BASE.ratePct, BASE.horizon)),
};

const usd = (v: number) => fmt(v, { prefix: '$' });
const yrs = (v: number) => fmt(v, { d: v < 20 ? 1 : 0 });

export interface Doubling {
  rate: number;
  years: number;
  quick: number;
  end: number;
  doublings: number[];
}

export function deriveDoubling(rate: number): Doubling {
  return {
    rate,
    years: yearsToDouble(rate),
    quick: quickDouble(rate),
    end: Math.round(grow(BASE.amount, rate, BASE.horizon)),
    doublings: doublingTimes(rate, BASE.horizon),
  };
}

export function tryIt(v: Record<string, number>): TryResult {
  const years = yearsToDouble(v.rate);
  const end = Math.round(grow(v.amount, v.rate, BASE.horizon));
  const rateText = fmt(v.rate, { d: v.rate % 1 ? 1 : 0 });
  return {
    answer: `${yrs(years)} years`,
    meaning: `Time for ${usd(v.amount)} to double at ${rateText}% a year (72 ÷ ${rateText} ≈ ${yrs(quickDouble(v.rate))} years).`,
    next: `Over ${BASE.horizon} years untouched, it grows to about ${usd(end)}.`,
    tone: 'pass',
  };
}

export default defineModel({
  spec: {
    objective: 'Mentally estimate how fast savings or unpaid debt doubles by dividing 72 by the yearly interest rate.',
    misconception: 'At 7% a year, money takes 14 years to double (100 ÷ 7), ignoring gains earning gains.',
  },
  params: {
    rate: { initial: BASE.ratePct, min: 1, max: 12, step: 1, suffix: '%', label: 'Yearly rate', tone: 'pass' },
  },
  derive: (p) => deriveDoubling(p.rate),
  recall: [
    {
      id: 'years',
      make: (rng) => {
        const rate = pick(rng, [3, 4, 6, 8, 9, 12]);
        const exact = yearsToDouble(rate);
        return {
          prompt: `An index fund or loan grows at ${rate}% a year. About how many years until the balance doubles?`,
          answer: quickDouble(rate),
          tolerance: Math.max(1, quickDouble(rate) * 0.1),
          suffix: ' years',
          explain: `72 ÷ ${rate} = ${yrs(quickDouble(rate))} years (exact: ${yrs(exact)} years).`,
        };
      },
    },
    {
      id: 'rate',
      make: (rng) => {
        const years = pick(rng, [6, 8, 9, 12, 18, 24]);
        const rate = 72 / years;
        return {
          prompt: `You want your down-payment fund to double in ${years} years without adding more cash. About what yearly return would that take?`,
          answer: rate,
          tolerance: Math.max(0.6, rate * 0.12),
          suffix: '%',
          explain: `72 ÷ ${years} years = ${fmt(rate, { d: rate % 1 ? 1 : 0 })}% a year.`,
        };
      },
    },
    {
      id: 'twice',
      make: (rng) => {
        const rate = pick(rng, [6, 8, 9, 12]);
        const amount = pick(rng, [2000, 5000, 10000]);
        const years = 2 * quickDouble(rate);
        const end = grow(amount, rate, years);
        return {
          prompt: `${usd(amount)} earns ${rate}% a year. About how much is it worth after ${fmt(years)} years?`,
          answer: end,
          tolerance: Math.round(end * 0.1),
          prefix: '$',
          explain: `It doubles every ${fmt(quickDouble(rate))} years (72 ÷ ${rate}). In ${fmt(years)} years it doubles twice: ${usd(amount)} → ${usd(amount * 2)} → ${usd(amount * 4)}.`,
        };
      },
    },
  ],
});
