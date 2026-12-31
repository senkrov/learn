import { describe, expect, it } from 'vitest';
import {
  XP_REWARDS,
  computeLegacyBackfillXp,
  getDisplayStreak,
  getLevelInfo,
  getMasteryBadges,
  mergeLearnerProgress,
  updateStreak,
  xpSpanForLevel,
} from '../lib/xp';
import { createLearnerProfile } from '../lib/progressStore';

describe('XP, levels, streaks, and badges', () => {
  it('computes levels and progress cleanly across boundaries', () => {
    expect(xpSpanForLevel(1)).toBe(100);
    expect(xpSpanForLevel(2)).toBe(150);
    expect(xpSpanForLevel(3)).toBe(200);

    const lv1 = getLevelInfo(0);
    expect(lv1.level).toBe(1);
    expect(lv1.xpIntoLevel).toBe(0);
    expect(lv1.xpForNextLevel).toBe(100);
    expect(lv1.progressPct).toBe(0);

    const mid = getLevelInfo(50);
    expect(mid.level).toBe(1);
    expect(mid.progressPct).toBe(50);

    const lv2 = getLevelInfo(100);
    expect(lv2.level).toBe(2);
    expect(lv2.xpIntoLevel).toBe(0);
    expect(lv2.xpForNextLevel).toBe(150);

    const lv3 = getLevelInfo(250);
    expect(lv3.level).toBe(3);
    expect(lv3.xpIntoLevel).toBe(0);
    expect(lv3.xpForNextLevel).toBe(200);
  });

  it('tracks gentle daily streaks without losing longest or XP', () => {
    const day1 = updateStreak(undefined, '2026-12-28');
    expect(day1).toEqual({ current: 1, longest: 1, lastActiveDate: '2026-12-28' });

    // Same day stays 1
    const same = updateStreak(day1, '2026-12-28');
    expect(same.current).toBe(1);

    // Consecutive day increments
    const day2 = updateStreak(day1, '2026-12-29');
    expect(day2).toEqual({ current: 2, longest: 2, lastActiveDate: '2026-12-29' });

    // Display streak on day 3 (not active yet today) still shows 2
    expect(getDisplayStreak(day2, '2026-12-30')).toEqual({ current: 2, longest: 2, activeToday: false });

    // Missing a day resets display to 0 calmly, and next activity starts fresh at 1 while preserving longest
    expect(getDisplayStreak(day2, '2026-12-31')).toEqual({ current: 0, longest: 2, activeToday: false });
    const afterGap = updateStreak(day2, '2026-12-31');
    expect(afterGap).toEqual({ current: 1, longest: 2, lastActiveDate: '2026-12-31' });
  });

  it('backfills legacy v2 learner XP accurately including first-try bonus', () => {
    const learner = createLearnerProfile('default', 'Learner 1');
    learner.checkpointAnswers = {
      'mfp-check-peak': { passed: true, attempts: 1 },
      'mfp-check-signs': { passed: true, attempts: 2 },
    };
    learner.completedLessons = {
      'lab-motion-first-principles': {
        completedAt: '2026-12-31T00:00:00.000Z',
        checkpointsPassed: 3,
        checkpointsTotal: 3,
      },
    };
    const expected =
      XP_REWARDS.checkPass +
      XP_REWARDS.firstTryBonus +
      XP_REWARDS.checkPass +
      XP_REWARDS.lessonComplete;
    expect(computeLegacyBackfillXp(learner)).toBe(expected);
  });

  it('computes milestone and unit mastery badges', () => {
    const learner = createLearnerProfile('default', 'Learner 1');
    learner.xp = 0;
    const initial = getMasteryBadges(learner);
    expect(initial.find((b) => b.id === 'milestone-first-step')?.earned).toBe(false);
    expect(initial.find((b) => b.id === 'unit-physics-u1-motion')?.earned).toBe(false);

    learner.xp = 120;
    learner.completedLessons['lab-motion-first-principles'] = {
      completedAt: '2026-12-31T00:00:00.000Z',
      checkpointsPassed: 3,
      checkpointsTotal: 3,
    };
    const partial = getMasteryBadges(learner);
    expect(partial.find((b) => b.id === 'milestone-first-step')?.earned).toBe(true);
    expect(partial.find((b) => b.id === 'milestone-first-lesson')?.earned).toBe(true);
    expect(partial.find((b) => b.id === 'unit-physics-u1-motion')?.earned).toBe(false);

    learner.completedLessons['lab-physics-1-2'] = {
      completedAt: '2026-12-31T00:05:00.000Z',
      checkpointsPassed: 3,
      checkpointsTotal: 3,
    };
    learner.completedLessons['lab-physics-1-3'] = {
      completedAt: '2026-12-31T00:10:00.000Z',
      checkpointsPassed: 3,
      checkpointsTotal: 3,
    };
    const earned = getMasteryBadges(learner);
    expect(earned.find((b) => b.id === 'unit-physics-u1-motion')?.earned).toBe(true);
    expect(earned.find((b) => b.id === 'unit-math-u1-everyday')?.comingSoon).toBe(true);
  });

  it('merges local guest progress with remote account progress without losing XP or steps', () => {
    const local = createLearnerProfile('default', 'Guest');
    local.xp = 95;
    local.completedSteps = { 'lab-motion-first-principles:s1': '2026-12-31T01:00:00Z' };
    local.checkpointAnswers = { 'mfp-check-peak': { passed: true, attempts: 1 } };
    local.streak = { current: 2, longest: 3, lastActiveDate: '2026-12-31' };

    const remote = createLearnerProfile('acct-1', 'Nev');
    remote.xp = 60;
    remote.completedSteps = { 'lab-motion-first-principles:s2': '2026-12-30T01:00:00Z' };
    remote.checkpointAnswers = { 'mfp-check-signs': { passed: true, attempts: 2 } };
    remote.streak = { current: 1, longest: 5, lastActiveDate: '2026-12-30' };

    const merged = mergeLearnerProgress(local, remote);
    expect(merged.name).toBe('Nev');
    expect(merged.xp).toBe(95);
    expect(Object.keys(merged.completedSteps ?? {}).sort()).toEqual([
      'lab-motion-first-principles:s1',
      'lab-motion-first-principles:s2',
    ]);
    expect(merged.checkpointAnswers['mfp-check-peak'].passed).toBe(true);
    expect(merged.checkpointAnswers['mfp-check-signs'].passed).toBe(true);
    expect(merged.streak?.longest).toBe(5);
    expect(merged.streak?.lastActiveDate).toBe('2026-12-31');
  });
});
