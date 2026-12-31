#!/usr/bin/env node
// Scaffold a two-minute lesson: node scripts/new-lesson.mjs <lab-id> <prefix> "<Title>" <health|money|time|ai>
// Creates src/lessons/<lab-id>/{model.ts,figures.tsx,lesson.mdx} and prints the curriculum line to add.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [labId, prefix, title = 'Untitled lesson', domain = 'health'] = process.argv.slice(2);
if (!labId || !/^[a-z0-9-]+$/.test(labId) || !prefix || !/^[a-z]{2,3}$/.test(prefix)) {
  console.error('Usage: npm run new-lesson -- <lab-id> <2-3 letter prefix> "<Title>" <health|money|time|ai>');
  process.exit(1);
}
const dir = join(process.cwd(), 'src', 'lessons', labId);
if (existsSync(dir)) {
  console.error(`src/lessons/${labId} already exists.`);
  process.exit(1);
}
mkdirSync(dir, { recursive: true });

writeFileSync(
  join(dir, 'model.ts'),
  `import { defineModel, fmt, pick } from '../../kit/model';
import type { TryResult } from '../../kit/LessonPage';

/** Replace with the lesson's pure math (and test it in src/__tests__/${labId}Math.test.ts). */
export function outcome(x: number): number {
  return x * 2;
}

export const BASE = { x: 10 } as const;
export const base = { value: outcome(BASE.x) };

export function tryIt(v: Record<string, number>): TryResult {
  const value = outcome(v.x);
  return { answer: fmt(value), meaning: 'TODO: what this number means for you, in one sentence.' };
}

export default defineModel({
  spec: {
    objective: 'TODO: what the learner can do afterwards, in one sentence.',
    misconception: 'TODO: the specific wrong intuition this lesson dislodges.',
  },
  params: {
    x: { initial: BASE.x, min: 1, max: 50, step: 1, label: 'TODO control label' },
  },
  derive: (p) => ({ value: outcome(p.x) }),
  recall: [1, 2, 3].map((k) => ({
    id: \`q\${k}\`,
    make: (rng: () => number) => {
      const x = pick(rng, [5, 10, 20]);
      return {
        prompt: \`TODO question \${k} using x = \${x}?\`,
        answer: outcome(x),
        tolerance: 1,
        explain: \`TODO: worked answer, \${fmt(outcome(x))}.\`,
      };
    },
  })),
});
`
);

writeFileSync(
  join(dir, 'figures.tsx'),
  `import { DotGrid, Figure, fmt, useDerived, useEstimate } from '../../kit';

export function MainFigure() {
  const d = useDerived<{ value: number }>();
  const guessed = useEstimate('${prefix}-guess') !== undefined;
  return (
    <Figure label={\`Value \${fmt(d.value)}\`} title={guessed ? 'The answer' : 'The setup'} readout={guessed ? [{ label: 'value', value: fmt(d.value) }] : undefined}>
      <DotGrid total={100} groups={[{ n: guessed ? d.value : 0, tone: 'accent' }]} />
    </Figure>
  );
}
`
);

writeFileSync(
  join(dir, 'lesson.mdx'),
  `import { MainFigure } from './figures';
import { BASE, base, tryIt } from './model';

<Situation>

A concrete everyday moment, with numbers like <N v={BASE.x} /> written through components.

</Situation>

<Guess id="${prefix}-guess" question="The lesson question, in plain words?" answer={base.value} min={0} max={100} initial={50} label="Your guess">

One or two sentences about what most people guess and why.

</Guess>

<SeeIt figure={<MainFigure />}>

What the picture shows. At <Scrub p="x" /> the answer is <V k="value" />.

</SeeIt>

<Rule>

The one sentence to remember.

</Rule>

<TryIt
  id="${prefix}-try"
  inputs={[{ id: 'x', label: 'A question about your own life?', initial: BASE.x, min: 1, max: 1000 }]}
  result={tryIt}
/>
`
);

console.log(`Created src/lessons/${labId}/ (model.ts, figures.tsx, lesson.mdx).

Add this line to LABS in src/data/curriculum.ts:

  lesson(NN, '${labId}', '${domain}', '${prefix}', '${labId}', ${JSON.stringify(title)}, 'Question?', 'Rule of thumb.'),

Then run: npm test (guardrails: five slots, ≤120 words, ≤1 control, grade ≤8, no jargon, no typed numbers).`);
