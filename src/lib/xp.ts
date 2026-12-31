import { COURSES, LABS } from '../data/curriculum';
import type { LearnerProfileProgress, StreakRecord } from '../types/curriculum';

export const XP_REWARDS = {
  step: 10,
  checkPass: 15,
  firstTryBonus: 5,
  lessonComplete: 40,
} as const;

export interface LevelInfo {
  level: number;
  totalXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressPct: number;
  currentLevelFloor: number;
  nextLevelAt: number;
}

/** XP required to advance from `level` to `level + 1`. Level 1 -> 2 is 100 XP, then +50 each level. */
export function xpSpanForLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return 100 + (safe - 1) * 50;
}

/** Pure level calculation from total XP. */
export function getLevelInfo(rawXp: number): LevelInfo {
  const totalXp = Math.max(0, Math.floor(Number.isFinite(rawXp) ? rawXp : 0));
  let level = 1;
  let floor = 0;
  let span = xpSpanForLevel(level);
  while (totalXp >= floor + span) {
    floor += span;
    level += 1;
    span = xpSpanForLevel(level);
  }
  const xpIntoLevel = totalXp - floor;
  const progressPct = Math.min(100, Math.round((xpIntoLevel / span) * 100));
  return {
    level,
    totalXp,
    xpIntoLevel,
    xpForNextLevel: span,
    progressPct,
    currentLevelFloor: floor,
    nextLevelAt: floor + span,
  };
}

/** Local calendar date string YYYY-MM-DD (no timezone drift). */
export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dayDiff(fromKey: string, toKey: string): number {
  const a = Date.parse(`${fromKey}T00:00:00Z`);
  const b = Date.parse(`${toKey}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 999;
  return Math.round((b - a) / 86_400_000);
}

/**
 * Gentle daily streak update. Missing a day resets the active run to 1 on the next
 * active day, never loses XP, and keeps `longest` intact.
 */
export function updateStreak(
  prev: StreakRecord | undefined,
  todayKey: string = localDateKey()
): StreakRecord {
  const current = prev?.current ?? 0;
  const longest = prev?.longest ?? 0;
  const last = prev?.lastActiveDate;

  if (!last) {
    return { current: 1, longest: Math.max(1, longest), lastActiveDate: todayKey };
  }
  const diff = dayDiff(last, todayKey);
  if (diff <= 0) {
    return { current: Math.max(1, current), longest: Math.max(1, longest, current), lastActiveDate: last };
  }
  if (diff === 1) {
    const nextCurrent = current + 1;
    return { current: nextCurrent, longest: Math.max(longest, nextCurrent), lastActiveDate: todayKey };
  }
  return { current: 1, longest: Math.max(1, longest), lastActiveDate: todayKey };
}

/** Returns calm display streak values without mutating stored data. */
export function getDisplayStreak(
  streak: StreakRecord | undefined,
  todayKey: string = localDateKey()
): { current: number; longest: number; activeToday: boolean } {
  if (!streak?.lastActiveDate) {
    return { current: 0, longest: streak?.longest ?? 0, activeToday: false };
  }
  const diff = dayDiff(streak.lastActiveDate, todayKey);
  if (diff === 0) {
    return { current: streak.current, longest: streak.longest, activeToday: true };
  }
  if (diff === 1) {
    return { current: streak.current, longest: streak.longest, activeToday: false };
  }
  return { current: 0, longest: streak.longest, activeToday: false };
}

/** Backfills XP for existing v2 learner profiles that predate the XP system. */
export function computeLegacyBackfillXp(learner: LearnerProfileProgress): number {
  let xp = 0;
  for (const ans of Object.values(learner.checkpointAnswers)) {
    if (ans.passed) {
      xp += XP_REWARDS.checkPass;
      if (ans.attempts === 1) xp += XP_REWARDS.firstTryBonus;
    }
  }
  xp += Object.keys(learner.completedLessons).length * XP_REWARDS.lessonComplete;
  xp += Object.keys(learner.completedSteps ?? {}).length * XP_REWARDS.step;
  return xp;
}

export interface MasteryBadge {
  id: string;
  title: string;
  subtitle: string;
  courseId?: string;
  earned: boolean;
  comingSoon: boolean;
  progressLabel: string;
}

/** Data-driven milestone + unit-end mastery badges. */
export function getMasteryBadges(learner: LearnerProfileProgress): MasteryBadge[] {
  const xp = learner.xp ?? 0;
  const completedIds = new Set(Object.keys(learner.completedLessons));

  const badges: MasteryBadge[] = [
    {
      id: 'milestone-first-step',
      title: 'First Step',
      subtitle: 'Earn your first Experience Points',
      earned: xp > 0,
      comingSoon: false,
      progressLabel: xp > 0 ? 'Earned' : 'Complete any step',
    },
    {
      id: 'milestone-first-lesson',
      title: 'First Lesson Complete',
      subtitle: 'Finish every check in a live lesson',
      earned: completedIds.size > 0,
      comingSoon: false,
      progressLabel: completedIds.size > 0 ? 'Earned' : '0 of 1 live lesson',
    },
  ];

  for (const course of COURSES) {
    for (const unit of course.units) {
      const unitLessons = LABS.filter((l) => l.courseId === course.id && l.unitId === unit.id);
      const liveUnitLessons = unitLessons.filter((l) => l.status === 'live');
      const liveDone = liveUnitLessons.filter((l) => completedIds.has(l.id)).length;
      const comingSoon = liveUnitLessons.length === 0;
      const earned = !comingSoon && liveDone === liveUnitLessons.length;

      badges.push({
        id: `unit-${unit.id}`,
        title: `${course.title} · Unit ${unit.number}`,
        subtitle: unit.title,
        courseId: course.id,
        earned,
        comingSoon,
        progressLabel: comingSoon
          ? 'Lessons coming soon'
          : earned
            ? 'Unit mastered'
            : `${liveDone}/${liveUnitLessons.length} live done`,
      });
    }
  }

  return badges;
}

/**
 * Deterministic union/max merge of two learner profiles (used when syncing local
 * guest progress into a signed-in account so no earned XP or checkpoints are lost).
 */
export function mergeLearnerProgress(
  local: LearnerProfileProgress,
  remote: LearnerProfileProgress
): LearnerProfileProgress {
  const completedLessons = { ...remote.completedLessons };
  for (const [id, rec] of Object.entries(local.completedLessons)) {
    const existing = completedLessons[id];
    if (!existing || rec.checkpointsPassed > existing.checkpointsPassed) {
      completedLessons[id] = rec;
    }
  }

  const checkpointAnswers = { ...remote.checkpointAnswers };
  for (const [id, rec] of Object.entries(local.checkpointAnswers)) {
    const existing = checkpointAnswers[id];
    if (!existing) {
      checkpointAnswers[id] = rec;
    } else {
      checkpointAnswers[id] = {
        passed: existing.passed || rec.passed,
        attempts: Math.max(existing.attempts, rec.attempts),
      };
    }
  }

  const completedSteps = { ...(remote.completedSteps ?? {}), ...(local.completedSteps ?? {}) };
  const previewedLessons = { ...(remote.previewedLessons ?? {}), ...(local.previewedLessons ?? {}) };
  const calibration = { ...(remote.calibration ?? {}), ...(local.calibration ?? {}) };

  const review = { ...(remote.review ?? {}) };
  for (const [k, rec] of Object.entries(local.review ?? {})) {
    const existing = review[k];
    if (!existing || rec.seen > existing.seen) {
      review[k] = rec;
    }
  }

  const localStreak = local.streak;
  const remoteStreak = remote.streak;
  const lastActiveDate =
    localStreak?.lastActiveDate && remoteStreak?.lastActiveDate
      ? localStreak.lastActiveDate >= remoteStreak.lastActiveDate
        ? localStreak.lastActiveDate
        : remoteStreak.lastActiveDate
      : localStreak?.lastActiveDate ?? remoteStreak?.lastActiveDate;

  const streak: StreakRecord | undefined =
    localStreak || remoteStreak
      ? {
          current: Math.max(localStreak?.current ?? 0, remoteStreak?.current ?? 0),
          longest: Math.max(localStreak?.longest ?? 0, remoteStreak?.longest ?? 0),
          ...(lastActiveDate ? { lastActiveDate } : {}),
        }
      : undefined;

  const mergedXp = Math.max(local.xp ?? 0, remote.xp ?? 0);

  return {
    ...remote,
    id: remote.id,
    name: remote.name || local.name,
    createdAt: remote.createdAt < local.createdAt ? remote.createdAt : local.createdAt,
    completedLessons,
    checkpointAnswers,
    completedSteps,
    previewedLessons,
    xp: mergedXp,
    ...(streak ? { streak } : {}),
    focusMode: local.focusMode ?? remote.focusMode ?? true,
    ...((local.explainStyle ?? remote.explainStyle) ? { explainStyle: local.explainStyle ?? remote.explainStyle } : {}),
    lastVisitedLessonId: local.lastVisitedLessonId ?? remote.lastVisitedLessonId,
    ...(Object.keys(calibration).length > 0 ? { calibration } : {}),
    ...(Object.keys(review).length > 0 ? { review } : {}),
  };
}
