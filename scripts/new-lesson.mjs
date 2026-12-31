#!/usr/bin/env node
/**
 * Scaffold a new interactive course lesson:
 *   npm run new-lesson -- <lab-id> <prefix> "<Title>" <physics|math|biology|ai>
 *
 * Creates src/lessons/<lab-id>/{<prefix>Math.ts,model.ts,figures.tsx,lesson.mdx}
 * and src/__tests__/<prefix>Math.test.ts using the plain-language Course Lesson Standard.
 */
import fs from 'node:fs';
import path from 'node:path';

const [, , labId, prefix, title, courseId = 'physics'] = process.argv;
const VALID = ['physics', 'math', 'biology', 'ai'];

if (!labId || !prefix || !title || !VALID.includes(courseId)) {
  console.error('Usage: npm run new-lesson -- <lab-id> <prefix> "<Title>" <physics|math|biology|ai>');
  process.exit(1);
}

const root = process.cwd();
const dir = path.join(root, 'src', 'lessons', labId);
if (fs.existsSync(dir)) {
  console.error(`Lesson folder already exists: ${dir}`);
  process.exit(1);
}

fs.mkdirSync(dir, { recursive: true });

fs.writeFileSync(
  path.join(dir, `${prefix}Math.ts`),
  `/** Pure domain math for "${title}". */
export function computeResult(input: number): number {
  return input * 2;
}
`
);

fs.writeFileSync(
  path.join(dir, 'model.ts'),
  `import { defineModel, pick } from '../../kit/model';
import { computeResult } from './${prefix}Math';

export default defineModel({
  spec: {
    objective: 'Explain ${title} in plain everyday terms and apply it to real-world decisions.',
    misconception: 'State the common wrong intuition this lesson clears up.',
  },
  params: {
    input: {
      initial: 5,
      min: 0,
      max: 20,
      step: 1,
      label: 'Starting value',
      tone: 'accent',
    },
  },
  derive: (p) => ({
    output: computeResult(p.input),
  }),
  recall: [
    {
      id: 'basic',
      make: (rng) => {
        const n = pick(rng, [3, 5, 8, 10]);
        const ans = computeResult(n);
        return {
          prompt: \`Plain-language recall question using ${n}?\`,
          answer: ans,
          tolerance: 0.1,
          explain: \`Plain-language explanation leading to ${ans}.\`,
        };
      },
    },
    {
      id: 'followup',
      make: (rng) => {
        const n = pick(rng, [4, 6, 9, 12]);
        const ans = computeResult(n);
        return {
          prompt: \`Second everyday recall question using ${n}?\`,
          answer: ans,
          tolerance: 0.1,
          explain: \`Plain-language explanation leading to ${ans}.\`,
        };
      },
    },
  ],
});
`
);

fs.writeFileSync(
  path.join(dir, 'figures.tsx'),
  `import React from 'react';
import { ControlSlider } from '../../kit/course';
import { useLessonSelect, useParam } from '../../kit/store';

export const MainSandbox: React.FC = () => {
  const input = useParam<number>('input');
  const output = useLessonSelect((s) => (s.getDerived() as { output: number }).output);
  return (
    <div className="space-y-4">
      <ControlSlider p="input" label="Adjust starting value" tone="accent" showReset />
      <div className="rounded-lg bg-[var(--surface-subtle)] px-4 py-3 font-mono-tabular text-[14px]">
        Input: <strong>{input}</strong> · Output: <strong>{output}</strong>
      </div>
    </div>
  );
};
`
);

fs.writeFileSync(
  path.join(dir, 'lesson.mdx'),
  `import { MainSandbox } from './figures';

<LessonObjectives
  items={[
    'Understand ${title} in plain everyday language.',
    'Use the interactive sandbox to see cause and effect directly.',
    'Apply this idea to a real-world decision.',
  ]}
  prerequisites="None — plain everyday curiosity."
/>

<Section title="1. The core idea in plain language">

<Explain>
<Standard>
<Visual>
  {/* Optional animated visual for this variant. Build it with <Animated beats={[...]}> and useAnimatedFrame(). */}
</Visual>

Explain the concept from first principles using everyday examples. Never drop unexplained symbols or equations.

</Standard>
<Simpler>

Same idea in shorter, plainer words — for a curious 10-year-old, never babyish.

</Simpler>
<GameWorld>

Same idea explained through a video game example (a character on a map, speed stats, sprinting or jumping).

</GameWorld>
</Explain>

<KeyIdea title="Key takeaway">

Summarize the single clearest rule of thumb here.

</KeyIdea>

</Section>

<Section title="2. Play with the live simulation">

<InteractiveLab title="${title} Sandbox" hint="Drag the slider to test how the output changes">
  <MainSandbox />
</InteractiveLab>

</Section>

<Section title="3. Real-world example">

<WorkedExample
  title="Applying this to a real decision"
  problem="Describe a concrete everyday scenario here."
>

**Step 1:** Walk through the reasoning in plain English.

**Step 2:** State the clear conclusion and why it matters.

</WorkedExample>

</Section>

<Section title="4. Check your understanding">

<CheckQuestion
  id="${prefix}-check-1"
  question="First conceptual check question?"
  choices={['Option A', 'Option B', 'Option C']}
  correctIndex={0}
  explanation="Plain-language explanation of why Option A is right."
/>

<NumericCheck
  id="${prefix}-check-2"
  question="Quick practical number check?"
  answer={10}
  tolerance={0.1}
  unit="units"
  explanation="Plain-language walkthrough of the answer."
/>

</Section>
`
);

fs.writeFileSync(
  path.join(root, 'src', '__tests__', `${prefix}Math.test.ts`),
  `import { describe, expect, it } from 'vitest';
import { computeResult } from '../lessons/${labId}/${prefix}Math';

describe('${prefix}Math', () => {
  it('computes expected values', () => {
    expect(computeResult(5)).toBe(10);
  });
});
`
);

console.log(`Scaffolded live lesson in src/lessons/${labId}/`);
console.log(`Next: flip its entry in src/data/curriculum.ts to status: 'live', labId: '${labId}', and wire checkpoints '${prefix}-check-1' and '${prefix}-check-2'.`);
