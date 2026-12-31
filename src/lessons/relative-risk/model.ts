import { defineModel, fmt, pick } from '../../kit/model';
import type { TryResult } from '../../kit/LessonPage';
import { extraPer, newOneIn, perGroup, riskCrowd } from './relativeRiskMath';

export const BASE = { population: 1000, oneIn: 1000, times: 2 } as const;
export const base = {
  ...riskCrowd(BASE.population, BASE.oneIn, BASE.times),
  newOneIn: newOneIn(BASE.oneIn, BASE.times),
  extraPer1000: extraPer(BASE.oneIn, BASE.times, 1000),
};

const oneInText = (n: number) => fmt(n, { d: n < 10 && n % 1 !== 0 ? 1 : 0, prefix: '1 in ' });

export function tryIt(v: Record<string, number>): TryResult {
  const now = newOneIn(v.oneIn, v.times);
  if (now < 1) {
    return {
      answer: 'Over 100%',
      meaning: 'Those two numbers cannot both be true — a risk cannot exceed everyone. Check the starting risk.',
      tone: 'warn',
    };
  }
  if (v.times <= 1) {
    return { answer: oneInText(now), meaning: 'Unchanged — 1× means no added risk at all.', tone: 'pass' };
  }
  const per = perGroup(v.oneIn, v.times);
  const extra = extraPer(v.oneIn, v.times, per);
  return {
    answer: oneInText(now),
    meaning: `Your actual risk, compared with ${oneInText(v.oneIn)} before.`,
    next: `That adds about ${fmt(extra, { d: extra < 10 && extra % 1 !== 0 ? 1 : 0 })} extra ${extra === 1 ? 'case' : 'cases'} per ${fmt(per)} people. Weigh that number, not the scary verb.`,
    tone: now < 100 ? 'secondary' : 'pass',
  };
}

export default defineModel({
  spec: {
    objective:
      'Translate a "doubles your risk" health headline into actual extra cases per 1,000 people before changing daily habits.',
    misconception: '"Doubles your risk" always means a high, dangerous risk regardless of the starting number.',
  },
  params: {
    oneIn: { initial: BASE.oneIn, min: 10, max: 1000, step: 10, prefix: '1 in ', label: 'Usual risk', tone: 'accent' },
  },
  derive: (p) => riskCrowd(BASE.population, p.oneIn, BASE.times),
  recall: [
    {
      id: 'new-risk',
      make: (rng) => {
        const oneIn = pick(rng, [1000, 2000, 5000, 10000]);
        const times = pick(rng, [2, 3, 4]);
        const now = newOneIn(oneIn, times);
        return {
          prompt: `A long flight raises a 1 in ${fmt(oneIn)} blood-clot risk by ${times}×. Your risk on that flight is 1 in about how many?`,
          answer: now,
          tolerance: Math.max(1, now * 0.1),
          prefix: '1 in ',
          explain: `Multiplying the risk by ${times} divides the "1 in" number by ${times}: 1 in ${fmt(oneIn)} becomes 1 in ${fmt(now)}.`,
        };
      },
    },
    {
      id: 'extra-doubling',
      make: (rng) => {
        const oneIn = pick(rng, [500, 1000, 2000, 5000]);
        const extra = extraPer(oneIn, 2, 10000);
        return {
          prompt: `A headline says bacon doubles the risk of an illness that affects 1 in ${fmt(oneIn)} people. Out of 10,000 bacon eaters, about how many extra get sick?`,
          answer: extra,
          tolerance: Math.max(1, extra * 0.1),
          explain: `Out of 10,000 people, ${fmt(10000 / oneIn)} would get it anyway. Doubling adds ${fmt(extra)} extra — while ${fmt(10000 - 2 * (10000 / oneIn))} stay fine.`,
        };
      },
    },
    {
      id: 'extra-half',
      make: (rng) => {
        const oneIn = pick(rng, [200, 500, 1000]);
        const times = pick(rng, [1.5, 3]);
        const extra = extraPer(oneIn, times, 1000);
        const word = times === 1.5 ? 'raises the risk by 50%' : 'triples the risk';
        return {
          prompt: `A painkiller ${word} of a side effect that normally hits 1 in ${fmt(oneIn)} users. About how many extra people per 1,000 get it?`,
          answer: extra,
          tolerance: Math.max(0.5, extra * 0.15),
          decimals: extra < 10 ? 1 : 0,
          explain: `Normally ${fmt(1000 / oneIn, { d: 1 })} per 1,000 get it. At ${times}× that becomes ${fmt((1000 * times) / oneIn, { d: 1 })}, adding ${fmt(extra, { d: 1 })} per 1,000.`,
        };
      },
    },
  ],
});
