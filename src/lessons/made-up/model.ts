import { defineModel, fmt, pick } from '../../kit/model';
import type { TryResult } from '../../kit/LessonPage';
import { POLICIES, chanceRightPct, chances, expectedWrong } from './madeUpMath';

export const BASE = { believable: POLICIES.length, topGuessDays: 30, withSource: false } as const;
export const base = { memory: chances(false), source: chances(true) };

const pct = (v: number) => fmt(v, { d: v < 10 && v > 0 && !Number.isInteger(v) ? 1 : 0, suffix: '%' });

export function tryIt(v: Record<string, number>): TryResult {
  const n = Math.max(1, Math.round(v.believable));
  const c = chanceRightPct(n);
  const wrong = expectedWrong(v.questions, c);
  const qs = `${fmt(v.questions)} ${v.questions === 1 ? 'question' : 'questions'}`;
  return {
    answer: `1 in ${fmt(n)}`,
    meaning: `Chance a confident guess from memory happens to match your real rule (${pct(c)}).`,
    next: `Across ${qs} without a source, expect about ${fmt(wrong, { d: wrong < 10 && wrong > 0 && !Number.isInteger(wrong) ? 1 : 0 })} made-up answers. Paste your document in first.`,
    tone: c < 50 ? 'secondary' : 'pass',
  };
}

export default defineModel({
  spec: {
    objective:
      'Recognize that a chatbot without your specific receipt, lease, or policy guesses a typical-sounding rule, and paste the text in first.',
    misconception: 'If a chatbot states a specific deadline, price, or rule confidently, it must have looked it up.',
  },
  params: {
    withSource: { initial: BASE.withSource, label: 'Where the answer comes from', on: 'with your receipt pasted in', off: 'from memory', tone: 'accent' },
  },
  derive: (p) => chances(p.withSource),
  recall: [
    {
      id: 'one-in-n',
      make: (rng) => {
        const n = pick(rng, [4, 5, 8, 10]);
        const c = chanceRightPct(n);
        return {
          prompt: `You ask a chatbot your apartment lease's notice rule without pasting the lease. About ${n} standard rules sound equally normal. What is the chance its confident answer matches yours?`,
          answer: c,
          tolerance: Math.max(2, c * 0.2),
          decimals: c < 10 ? 1 : 0,
          suffix: '%',
          explain: `Guessing among ${n} standard-sounding lease rules is right about 1 time in ${n}: ${pct(c)}.`,
        };
      },
    },
    {
      id: 'made-up-count',
      make: (rng) => {
        const n = pick(rng, [3, 4, 5]);
        const q = pick(rng, [10, 20, 30]);
        const w = expectedWrong(q, chanceRightPct(n));
        return {
          prompt: `You ask a chatbot ${q} company policy questions without pasting the handbook. Each time ${n} answers sound plausible. About how many replies will be made up?`,
          answer: w,
          tolerance: Math.max(1, w * 0.15),
          explain: `It guesses wrong ${n - 1} times out of ${n}: roughly ${fmt(w)} of ${q} replies.`,
        };
      },
    },
    {
      id: 'with-source',
      make: (rng) => {
        const s = pick(rng, [90, 95, 98]);
        const q = pick(rng, [20, 50, 100]);
        const w = expectedWrong(q, s);
        return {
          prompt: `When you paste the handbook paragraph into the chat, accuracy jumps to ${s}%. Across ${q} questions, about how many answers still miss?`,
          answer: w,
          tolerance: Math.max(1, w * 0.25),
          explain: `${100 - s}% of ${q} = ${fmt(w)} misses — far safer than guessing from memory.`,
        };
      },
    },
  ],
});
