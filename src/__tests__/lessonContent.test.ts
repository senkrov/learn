import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LABS } from '../data/curriculum';
import { getLessonModel, listLabIds } from '../lessons/registry';
import { mulberry32 } from '../lib/review';

const LESSONS_DIR = join(__dirname, '..', 'lessons');
const lessonDirs = readdirSync(LESSONS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(LESSONS_DIR, d.name, 'lesson.mdx')))
  .map((d) => d.name);

const legacyDirs = lessonDirs.filter((dir) => {
  const lesson = LABS.find((l) => l.labId === dir);
  return lesson && lesson.format !== 'course';
});

/**
 * Removes everything that is not reader-facing paragraph prose: ESM lines,
 * JSX tags (with their attributes), `{expressions}`, and markdown headings.
 */
export function proseOnly(mdx: string): string {
  const lines = mdx.split('\n');
  const body: string[] = [];
  let inEsm = false;
  for (const line of lines) {
    if (/^(import|export)\s/.test(line)) inEsm = !/;\s*$/.test(line) && !/from\s+['"].+['"]\s*;?\s*$/.test(line);
    else if (inEsm) {
      if (/;\s*$|from\s+['"].+['"]/.test(line)) inEsm = false;
    } else if (!/^\s*#/.test(line)) body.push(line);
    else body.push('');
  }
  const src = body.join('\n');
  let out = '';
  let i = 0;
  const skipBalanced = (open: '<' | '{') => {
    let depth = 0;
    let quote: string | null = null;
    for (; i < src.length; i += 1) {
      const c = src[i];
      if (quote) {
        if (c === quote && src[i - 1] !== '\\') quote = null;
        continue;
      }
      if (c === '"' || c === "'" || c === '`') quote = c;
      else if (c === '{') depth += 1;
      else if (c === '}') depth -= 1;
      else if (open === '<' && c === '>' && depth === 0) return;
      if (open === '{' && depth === 0) return;
    }
  };
  while (i < src.length) {
    const c = src[i];
    if (c === '<' && /[A-Za-z/]/.test(src[i + 1] ?? '')) {
      skipBalanced('<');
      i += 1;
      out += ' ';
    } else if (c === '{') {
      skipBalanced('{');
      i += 1;
      out += ' ';
    } else {
      out += c;
      i += 1;
    }
  }
  return out;
}

describe('lesson content guardrails', () => {
  it('discovers every curriculum lesson in the registry', () => {
    const ids = listLabIds();
    for (const lesson of LABS) {
      expect(ids, `missing model.ts/lesson.mdx for ${lesson.labId}`).toContain(lesson.labId);
    }
  });

  it.each(legacyDirs)('%s (legacy): prose numbers come from the model, not typed by hand', (dir) => {
    const prose = proseOnly(readFileSync(join(LESSONS_DIR, dir, 'lesson.mdx'), 'utf8'));
    const offenders = prose
      .split('\n')
      .filter((l) => /\d/.test(l))
      .map((l) => l.trim());
    expect(offenders, 'Use <V>, <N>, or <Scrub> for every number in legacy paragraph text').toEqual([]);
  });

  it.each(lessonDirs)('%s: checkpoint ids in MDX match the curriculum', (dir) => {
    const mdx = readFileSync(join(LESSONS_DIR, dir, 'lesson.mdx'), 'utf8');
    const lesson = LABS.find((l) => l.labId === dir);
    expect(lesson, `no curriculum entry with labId "${dir}"`).toBeDefined();
    const used = [
      ...mdx.matchAll(/<(?:Predict|Challenge|Guess|TryIt|CheckQuestion|NumericCheck)\s+id="([^"]+)"/g),
    ]
      .map((m) => m[1])
      .sort();
    const declared = lesson!.checkpoints.map((c) => c.id).sort();
    expect(used).toEqual(declared);
  });

  it.each(lessonDirs)('%s: model has a learning spec and working recall prompts', (dir) => {
    const model = getLessonModel(dir);
    expect(model).toBeDefined();
    expect(model!.spec.objective.length).toBeGreaterThan(20);
    expect(model!.spec.misconception.length).toBeGreaterThan(20);
    expect(model!.recall.length).toBeGreaterThanOrEqual(2);
    for (const prompt of model!.recall) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const item = prompt.make(mulberry32(seed));
        expect(item.prompt.length, `${prompt.id} prompt`).toBeGreaterThan(10);
        expect(Number.isFinite(item.answer), `${prompt.id} answer`).toBe(true);
        expect(item.tolerance, `${prompt.id} tolerance`).toBeGreaterThan(0);
        expect(item.explain.length, `${prompt.id} explain`).toBeGreaterThan(10);
      }
    }
  });

  it.each(lessonDirs)('%s: derive() runs on initial params', (dir) => {
    const model = getLessonModel(dir)!;
    const params = Object.fromEntries(Object.entries(model.params).map(([k, d]) => [k, d.initial]));
    expect(() => model.derive(params as never)).not.toThrow();
  });
});

describe('proseOnly', () => {
  it('strips JSX, expressions, ESM, and headings', () => {
    const src = [
      "import { a } from './x';",
      '## Heading with 90%',
      'Text <V k="a.b" d={1} /> and {fmt(3)} and <Term id="t">inner</Term>.',
      '<Beat figure={<Fig live />}>',
      'Bad 12 here',
    ].join('\n');
    const prose = proseOnly(src);
    expect(prose).not.toMatch(/90|fmt|d=\{1\}/);
    expect(prose).toMatch(/inner/);
    expect(prose).toMatch(/Bad 12/);
  });
});
