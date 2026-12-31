import { defineModel, fmt, pick } from '../../kit/model';
import type { TryResult } from '../../kit/LessonPage';
import { feeCost } from './feesMath';

export const BASE = { amount: 10000, years: 30, growthPct: 7, feePct: 1, lowFeePct: 0.1 } as const;
export const base = feeCost(BASE.amount, BASE.years, BASE.growthPct, BASE.feePct);

const usd = (v: number) => fmt(v, { prefix: '$' });
const pct = (v: number) => fmt(v, { d: v < 10 ? 1 : 0, suffix: '%' });

export function tryIt(v: Record<string, number>): TryResult {
  const c = feeCost(v.amount, v.years, BASE.growthPct, v.fee);
  const low = feeCost(v.amount, v.years, BASE.growthPct, BASE.lowFeePct);
  const saved = c.lost - low.lost;
  return {
    answer: usd(c.lost),
    meaning: `Lost to fees over ${fmt(v.years)} years — ${pct(c.sharePct)} of your potential retirement balance (at ${BASE.growthPct}% yearly growth).`,
    next:
      v.fee > BASE.lowFeePct
        ? `Switching to a ${BASE.lowFeePct}% index fund would keep about ${usd(saved)} in your account.`
        : `Your fee is already rock-bottom. Stay the course.`,
    tone: c.sharePct >= 10 ? 'secondary' : 'pass',
  };
}

export default defineModel({
  spec: {
    objective:
      'Estimate how much of a retirement balance a yearly advisor or fund fee takes over decades, and switch from high-fee funds to low-fee index funds.',
    misconception: 'A 1% yearly retirement fee only costs about 1% of your money.',
  },
  params: {
    fee: { initial: BASE.feePct, min: 0.1, max: 3, step: 0.1, decimals: 1, suffix: '%', label: 'Yearly fee', tone: 'secondary' },
  },
  derive: (p) => ({ ...feeCost(BASE.amount, BASE.years, BASE.growthPct, p.fee), fee: p.fee }),
  recall: [
    {
      id: 'share',
      make: (rng) => {
        const fee = pick(rng, [0.5, 1, 1.5, 2]);
        const years = pick(rng, [20, 30, 40]);
        const c = feeCost(10000, years, 7, fee);
        return {
          prompt: `Your retirement fund earns 7% a year and charges a ${fee}% yearly fee. After ${years} years, about what share of your final balance went to fees?`,
          answer: c.sharePct,
          tolerance: Math.max(3, c.sharePct * 0.15),
          suffix: '%',
          explain: `You net ${fmt(7 - fee, { d: 1 })}% instead of 7%. Over ${years} years, $10,000 grows to ${usd(c.withFee)} instead of ${usd(c.noFee)} — losing ${pct(c.sharePct)}.`,
        };
      },
    },
    {
      id: 'dollars',
      make: (rng) => {
        const amount = pick(rng, [10000, 25000, 50000, 100000]);
        const fee = pick(rng, [1, 2]);
        const c = feeCost(amount, 30, 7, fee);
        return {
          prompt: `You roll ${usd(amount)} from an old job into a fund earning 7% a year with a ${fee}% yearly advisor fee. Over 30 years, roughly how many dollars does that fee cost?`,
          answer: c.lost,
          tolerance: Math.round(c.lost * 0.12),
          prefix: '$',
          explain: `Without fees it reaches ${usd(c.noFee)}. At ${7 - fee}% net growth it reaches ${usd(c.withFee)}, costing ${usd(c.lost)}.`,
        };
      },
    },
    {
      id: 'end',
      make: (rng) => {
        const amount = pick(rng, [10000, 25000, 40000]);
        const years = pick(rng, [20, 30]);
        const c = feeCost(amount, years, 7, 1);
        return {
          prompt: `${usd(amount)} earns 7% a year for ${years} years, minus a 1% yearly fund fee. About how much do you actually keep?`,
          answer: c.withFee,
          tolerance: Math.round(c.withFee * 0.1),
          prefix: '$',
          explain: `After the 1% yearly cut, your money grows at 6% a year: ${usd(amount)} becomes ${usd(c.withFee)} instead of ${usd(c.noFee)}.`,
        };
      },
    },
  ],
});
