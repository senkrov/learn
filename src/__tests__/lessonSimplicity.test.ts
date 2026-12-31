import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COURSES, LABS } from '../data/curriculum';
import { proseOnly } from './lessonContent.test';

/**
 * Course lessons follow the structured first-principles standard (COURSE_DESIGN.md).
 * Archived legacy micro-lessons retain their original simplicity limits so they do not regress.
 */
export const COURSE_LIMITS = {
  minWords: 300,
  maxWords: 2500,
  minObjectives: 2,
  minChecks: 2,
} as const;

export const MICRO_LIMITS = {
  maxWords: 120,
  maxControls: 1,
  maxGrade: 8,
} as const;

export const BANNED_JARGON = [
  'utilization',
  'burstiness',
  'softmax',
  'posterior',
  'prior probability',
  'base rate',
  'bayes',
  'sensitivity',
  'specificity',
  'kingman',
  'stochastic',
  'logit',
  'coefficient',
  'variance',
  'compounding',
  'nominal',
];

const SLOT_ORDER = ['Situation', 'Guess', 'SeeIt', 'Rule', 'TryIt'];

function words(text: string): string[] {
  return text.match(/[A-Za-z’']+/g) ?? [];
}

function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[’']/g, '');
  if (w.length <= 3) return 1;
  const groups = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '').match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
}

/** Flesch–Kincaid grade level. */
export function gradeLevel(text: string): number {
  const ws = words(text);
  if (ws.length === 0) return 0;
  const sentences = Math.max(1, (text.match(/[.!?]+(\s|$)/g) ?? []).length);
  const syl = ws.reduce((a, w) => a + syllables(w), 0);
  return 0.39 * (ws.length / sentences) + 11.8 * (syl / ws.length) - 15.59;
}

const LESSONS_DIR = join(__dirname, '..', 'lessons');
const courseLessons = LABS.filter((l) => l.format === 'course');
const micro = LABS.filter((l) => l.format !== 'course');

describe('course lesson standard guardrails', () => {
  it('has at least one structured course lesson', () => {
    expect(courseLessons.length).toBeGreaterThan(0);
  });

  it.each(courseLessons.map((l) => [l.labId, l] as const))('%s: sits inside a valid Course > Unit hierarchy with objectives', (_labId, lesson) => {
    const course = COURSES.find((c) => c.id === lesson.courseId);
    expect(course, `courseId "${lesson.courseId}" must exist in COURSES`).toBeDefined();
    const unit = course!.units.find((u) => u.id === lesson.unitId);
    expect(unit, `unitId "${lesson.unitId}" must exist in course "${course!.id}"`).toBeDefined();
    expect(unit!.lessonIds).toContain(lesson.id);
    expect(lesson.learningObjectives?.length ?? 0).toBeGreaterThanOrEqual(COURSE_LIMITS.minObjectives);
  });

  it.each(courseLessons.map((l) => [l.labId, l] as const))('%s: includes objectives, interactive lab, worked example/key idea, and practice checks', (labId) => {
    const mdx = readFileSync(join(LESSONS_DIR, labId, 'lesson.mdx'), 'utf8');
    expect(mdx).toMatch(/<LessonObjectives\b/);
    expect(mdx).toMatch(/<InteractiveLab\b/);
    expect(mdx).toMatch(/<(WorkedExample|KeyIdea)\b/);
    const checks = mdx.match(/<(CheckQuestion|NumericCheck)\b/g) ?? [];
    expect(checks.length).toBeGreaterThanOrEqual(COURSE_LIMITS.minChecks);
  });

  it.each(courseLessons.map((l) => [l.labId, l] as const))('%s: teaches with substantive prose and no raw LaTeX delimiters', (labId) => {
    const mdx = readFileSync(join(LESSONS_DIR, labId, 'lesson.mdx'), 'utf8');
    const prose = proseOnly(mdx);
    const count = words(prose).length;
    expect(count).toBeGreaterThanOrEqual(COURSE_LIMITS.minWords);
    expect(count).toBeLessThanOrEqual(COURSE_LIMITS.maxWords);
    // MDX does not run KaTeX; catch accidental $x(t)$ raw LaTeX syntax
    expect(prose).not.toMatch(/\$[^\s$][^$]*\$/);
  });
});

describe('legacy micro-lesson simplicity guardrails', () => {
  it('there is at least one legacy micro lesson', () => {
    expect(micro.length).toBeGreaterThan(0);
  });

  it.each(micro.map((l) => [l.labId, l] as const))('%s: uses the five slots, in order, once each', (labId) => {
    const mdx = readFileSync(join(LESSONS_DIR, labId, 'lesson.mdx'), 'utf8');
    const found = [...mdx.matchAll(/<(Situation|Guess|SeeIt|Rule|TryIt)\b/g)].map((m) => m[1]);
    expect(found).toEqual(SLOT_ORDER);
    expect(mdx, 'only the five slots structure a legacy micro lesson').not.toMatch(/<(Beat|Challenge|Eq|EqTerm|Recall)\b/);
  });

  it.each(micro.map((l) => [l.labId, l] as const))(`%s: at most ${MICRO_LIMITS.maxWords} words of prose`, (labId) => {
    const prose = proseOnly(readFileSync(join(LESSONS_DIR, labId, 'lesson.mdx'), 'utf8'));
    expect(words(prose).length).toBeLessThanOrEqual(MICRO_LIMITS.maxWords);
  });

  it.each(micro.map((l) => [l.labId, l] as const))(`%s: at most ${MICRO_LIMITS.maxControls} control`, (labId) => {
    const mdx = readFileSync(join(LESSONS_DIR, labId, 'lesson.mdx'), 'utf8');
    const figPath = join(LESSONS_DIR, labId, 'figures.tsx');
    const figs = existsSync(figPath) ? readFileSync(figPath, 'utf8') : '';
    const controls = (mdx.match(/<(Scrub|Toggle)\b/g) ?? []).length + (figs.match(/<Handle\b/g) ?? []).length;
    expect(controls).toBeLessThanOrEqual(MICRO_LIMITS.maxControls);
  });

  it.each(micro.map((l) => [l.labId, l] as const))('%s: no jargon', (labId) => {
    const mdx = readFileSync(join(LESSONS_DIR, labId, 'lesson.mdx'), 'utf8');
    const text = (proseOnly(mdx) + ' ' + [...mdx.matchAll(/(?:question|label)="([^"]+)"/g)].map((m) => m[1]).join(' ')).toLowerCase();
    const hits = BANNED_JARGON.filter((j) => text.includes(j));
    expect(hits).toEqual([]);
  });

  it.each(micro.map((l) => [l.labId, l] as const))(`%s: reads at grade ${MICRO_LIMITS.maxGrade} or below`, (labId) => {
    const prose = proseOnly(readFileSync(join(LESSONS_DIR, labId, 'lesson.mdx'), 'utf8'));
    expect(gradeLevel(prose)).toBeLessThanOrEqual(MICRO_LIMITS.maxGrade);
  });
});

describe('gradeLevel', () => {
  it('scores plain text lower than dense text', () => {
    const plain = 'The test is wrong for some people. Most of them are not sick.';
    const dense =
      'Probabilistic diagnostic instrumentation systematically overestimates posterior likelihoods under conditions of substantial population heterogeneity.';
    expect(gradeLevel(plain)).toBeLessThan(6);
    expect(gradeLevel(dense)).toBeGreaterThan(14);
  });
});
