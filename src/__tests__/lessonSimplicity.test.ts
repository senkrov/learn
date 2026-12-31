import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COURSES, DOMAINS, LABS } from '../data/curriculum';
import { proseOnly } from './lessonContent.test';

export const COURSE_LIMITS = {
  minWords: 250,
  maxWords: 2200,
  minObjectives: 2,
  minChecks: 2,
} as const;

function words(text: string): string[] {
  return text.match(/[A-Za-z’']+/g) ?? [];
}

const LESSONS_DIR = join(__dirname, '..', 'lessons');
const liveLessons = LABS.filter((l) => l.status === 'live');

describe('4-course catalog structure', () => {
  it('defines exactly the four modern subjects: Physics, Basic Math, Biology, AI', () => {
    expect(DOMAINS.map((d) => d.id)).toEqual(['physics', 'math', 'biology', 'ai']);
    expect(COURSES.map((c) => c.id)).toEqual(['physics', 'math', 'biology', 'ai']);
  });

  it('every course has 3 units and 9+ lessons with unique slugs and objectives', () => {
    const slugs = new Set<string>();
    for (const course of COURSES) {
      expect(course.units).toHaveLength(3);
      const lessons = LABS.filter((l) => l.courseId === course.id);
      expect(lessons.length).toBeGreaterThanOrEqual(9);
      for (const lesson of lessons) {
        expect(slugs.has(lesson.slug), `duplicate slug: ${lesson.slug}`).toBe(false);
        slugs.add(lesson.slug);
        expect(lesson.learningObjectives.length).toBeGreaterThanOrEqual(COURSE_LIMITS.minObjectives);
      }
    }
  });
});

describe('live course lesson guardrails', () => {
  it('has at least one live course lesson', () => {
    expect(liveLessons.length).toBeGreaterThan(0);
  });

  it.each(liveLessons.map((l) => [l.labId, l] as const))('%s: includes objectives, interactive lab, worked example/key idea, and practice checks', (labId) => {
    const mdx = readFileSync(join(LESSONS_DIR, labId, 'lesson.mdx'), 'utf8');
    expect(mdx).toMatch(/<LessonObjectives\b/);
    expect(mdx).toMatch(/<InteractiveLab\b/);
    expect(mdx).toMatch(/<(WorkedExample|KeyIdea)\b/);
    const checks = mdx.match(/<(CheckQuestion|NumericCheck)\b/g) ?? [];
    expect(checks.length).toBeGreaterThanOrEqual(COURSE_LIMITS.minChecks);
  });

  it.each(liveLessons.map((l) => [l.labId, l] as const))('%s: teaches in plain language without raw LaTeX delimiters', (labId) => {
    const mdx = readFileSync(join(LESSONS_DIR, labId, 'lesson.mdx'), 'utf8');
    const prose = proseOnly(mdx);
    const count = words(prose).length;
    expect(count).toBeGreaterThanOrEqual(COURSE_LIMITS.minWords);
    expect(count).toBeLessThanOrEqual(COURSE_LIMITS.maxWords);
    expect(prose).not.toMatch(/\$[^\s$][^$]*\$/);
  });
});
