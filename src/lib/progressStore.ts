import type {
  CalibrationRecord,
  CheckpointAnswerRecord,
  CompletedLessonRecord,
  LearnerProfileProgress,
  Lesson,
  ReviewCardRecord,
  StreakRecord,
  ExplainStyle,
  ThemePreference,
  UserProgressStoreV2,
} from '../types/curriculum';
import { MAX_REVIEW_BOX, enrollCards, scheduleAnswer } from './review';
import {
  XP_REWARDS,
  computeLegacyBackfillXp,
  getLevelInfo,
  localDateKey,
  updateStreak,
} from './xp';

export const PROGRESS_STORAGE_KEY = 'learn:progress:v1';

const memoryFallback = new Map<string, string>();

export function isLocalStorageAvailable(): boolean {
  try {
    const probeKey = '__learn_storage_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

function safeReadRaw(key: string): string | null {
  try {
    const value = window.localStorage.getItem(key);
    if (value !== null) return value;
  } catch {
    // Fallback to memory store in restricted / private environments
  }
  return memoryFallback.get(key) ?? null;
}

function safeWriteRaw(key: string, value: string): void {
  memoryFallback.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode or storage quota exceeded: state stays active in memory
  }
}

export function createLearnerProfile(
  id: string,
  name: string,
  createdAt: string = new Date().toISOString()
): LearnerProfileProgress {
  return {
    id,
    name: name.trim() || 'Learner',
    createdAt,
    completedLessons: {},
    checkpointAnswers: {},
    xp: 0,
    completedSteps: {},
    previewedLessons: {},
    focusMode: true,
  };
}

export function createDefaultProgressStore(
  theme?: ThemePreference
): UserProgressStoreV2 {
  const defaultLearner = createLearnerProfile('default', 'Learner 1');
  return {
    version: 2,
    ...(theme === 'light' || theme === 'dark' ? { theme } : {}),
    activeLearnerId: 'default',
    learners: {
      default: defaultLearner,
    },
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseCompletedLessons(
  raw: unknown
): { ok: true; data: Record<string, CompletedLessonRecord> } | { ok: false; error: string } {
  if (!isPlainRecord(raw)) {
    return { ok: false, error: 'Missing or invalid "completedLessons" object.' };
  }
  const result: Record<string, CompletedLessonRecord> = {};
  for (const [lessonId, entry] of Object.entries(raw)) {
    if (!isPlainRecord(entry)) {
      return { ok: false, error: `Invalid completedLessons entry for "${lessonId}".` };
    }
    const { completedAt, checkpointsPassed, checkpointsTotal } = entry;
    if (
      typeof completedAt !== 'string' ||
      typeof checkpointsPassed !== 'number' ||
      !Number.isFinite(checkpointsPassed) ||
      checkpointsPassed < 0 ||
      typeof checkpointsTotal !== 'number' ||
      !Number.isFinite(checkpointsTotal) ||
      checkpointsTotal < 0
    ) {
      return { ok: false, error: `Malformed completion record for lesson "${lessonId}".` };
    }
    result[lessonId] = {
      completedAt,
      checkpointsPassed: Math.floor(checkpointsPassed),
      checkpointsTotal: Math.floor(checkpointsTotal),
    };
  }
  return { ok: true, data: result };
}

function parseCheckpointAnswers(
  raw: unknown
): { ok: true; data: Record<string, CheckpointAnswerRecord> } | { ok: false; error: string } {
  if (!isPlainRecord(raw)) {
    return { ok: false, error: 'Missing or invalid "checkpointAnswers" object.' };
  }
  const result: Record<string, CheckpointAnswerRecord> = {};
  for (const [checkpointId, entry] of Object.entries(raw)) {
    if (!isPlainRecord(entry)) {
      return { ok: false, error: `Invalid checkpointAnswers entry for "${checkpointId}".` };
    }
    const { passed, attempts } = entry;
    if (
      typeof passed !== 'boolean' ||
      typeof attempts !== 'number' ||
      !Number.isFinite(attempts) ||
      attempts < 0
    ) {
      return { ok: false, error: `Malformed checkpoint record for "${checkpointId}".` };
    }
    result[checkpointId] = {
      passed,
      attempts: Math.floor(attempts),
    };
  }
  return { ok: true, data: result };
}

export type ValidationResult =
  | { ok: true; data: UserProgressStoreV2 }
  | { ok: false; error: string };

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function parseStringMap(raw: unknown): Record<string, string> | undefined {
  if (!isPlainRecord(raw)) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string') out[k] = v;
  }
  return out;
}

function parseOptionalLearnerExtras(
  rawProfile: Record<string, unknown>,
  base: Pick<LearnerProfileProgress, 'id' | 'name' | 'createdAt' | 'completedLessons' | 'checkpointAnswers'>
): Pick<
  LearnerProfileProgress,
  'calibration' | 'review' | 'xp' | 'completedSteps' | 'previewedLessons' | 'streak' | 'focusMode' | 'explainStyle'
> {
  const out: Pick<
    LearnerProfileProgress,
    'calibration' | 'review' | 'xp' | 'completedSteps' | 'previewedLessons' | 'streak' | 'focusMode' | 'explainStyle'
  > = {};

  if (isPlainRecord(rawProfile.calibration)) {
    const cal: Record<string, CalibrationRecord> = {};
    for (const [k, v] of Object.entries(rawProfile.calibration)) {
      if (isPlainRecord(v) && isFiniteNumber(v.estimate) && isFiniteNumber(v.actual) && typeof v.at === 'string') {
        cal[k] = { estimate: v.estimate, actual: v.actual, at: v.at };
      }
    }
    out.calibration = cal;
  }

  if (isPlainRecord(rawProfile.review)) {
    const rev: Record<string, ReviewCardRecord> = {};
    for (const [k, v] of Object.entries(rawProfile.review)) {
      if (
        isPlainRecord(v) &&
        isFiniteNumber(v.box) &&
        typeof v.due === 'string' &&
        isFiniteNumber(v.seen) &&
        isFiniteNumber(v.correct)
      ) {
        rev[k] = {
          box: Math.max(0, Math.min(MAX_REVIEW_BOX, Math.floor(v.box))),
          due: v.due,
          seen: Math.max(0, Math.floor(v.seen)),
          correct: Math.max(0, Math.floor(v.correct)),
          ...(typeof v.lastAnsweredAt === 'string' ? { lastAnsweredAt: v.lastAnsweredAt } : {}),
        };
      }
    }
    out.review = rev;
  }

  const completedSteps = parseStringMap(rawProfile.completedSteps);
  if (completedSteps) out.completedSteps = completedSteps;

  const previewedLessons = parseStringMap(rawProfile.previewedLessons);
  if (previewedLessons) out.previewedLessons = previewedLessons;

  if (isPlainRecord(rawProfile.streak) && isFiniteNumber(rawProfile.streak.current) && isFiniteNumber(rawProfile.streak.longest)) {
    const streak: StreakRecord = {
      current: Math.max(0, Math.floor(rawProfile.streak.current)),
      longest: Math.max(0, Math.floor(rawProfile.streak.longest)),
      ...(typeof rawProfile.streak.lastActiveDate === 'string'
        ? { lastActiveDate: rawProfile.streak.lastActiveDate }
        : {}),
    };
    out.streak = streak;
  }

  if (typeof rawProfile.focusMode === 'boolean') {
    out.focusMode = rawProfile.focusMode;
  } else {
    out.focusMode = true;
  }

  if (isExplainStyle(rawProfile.explainStyle)) {
    out.explainStyle = rawProfile.explainStyle;
  }

  if (isFiniteNumber(rawProfile.xp) && rawProfile.xp >= 0) {
    out.xp = Math.floor(rawProfile.xp);
  } else {
    // Seamless migration for existing v2 profiles saved before XP existed
    out.xp = computeLegacyBackfillXp({ ...base, completedSteps: out.completedSteps });
  }

  return out;
}

export function validateAndNormalizeProgress(raw: unknown): ValidationResult {
  if (!isPlainRecord(raw)) {
    return { ok: false, error: 'Progress data must be a JSON object.' };
  }

  let theme: ThemePreference | undefined;
  if (raw.theme !== undefined) {
    if (raw.theme !== 'light' && raw.theme !== 'dark' && raw.theme !== 'system') {
      return { ok: false, error: '"theme" must be "light" or "dark".' };
    }
    if (raw.theme === 'light' || raw.theme === 'dark') {
      theme = raw.theme;
    }
  }

  if (raw.version !== 2) {
    return {
      ok: false,
      error: `Unsupported progress schema version (${String(raw.version)}). Expected version 2.`,
    };
  }

  if (typeof raw.activeLearnerId !== 'string' || !raw.activeLearnerId.trim()) {
    return { ok: false, error: 'Missing or invalid "activeLearnerId".' };
  }

  if (!isPlainRecord(raw.learners) || Object.keys(raw.learners).length === 0) {
    return { ok: false, error: 'Missing or empty "learners" map.' };
  }

  const learners: Record<string, LearnerProfileProgress> = {};
  for (const [learnerKey, rawProfile] of Object.entries(raw.learners)) {
    if (!isPlainRecord(rawProfile)) {
      return { ok: false, error: `Invalid learner profile for "${learnerKey}".` };
    }
    const id = typeof rawProfile.id === 'string' && rawProfile.id.trim() ? rawProfile.id : learnerKey;
    const name =
      typeof rawProfile.name === 'string' && rawProfile.name.trim()
        ? rawProfile.name.trim()
        : 'Learner';
    const createdAt =
      typeof rawProfile.createdAt === 'string' && rawProfile.createdAt
        ? rawProfile.createdAt
        : new Date().toISOString();

    const completedRes = parseCompletedLessons(rawProfile.completedLessons ?? {});
    if (!completedRes.ok) return completedRes;

    const answersRes = parseCheckpointAnswers(rawProfile.checkpointAnswers ?? {});
    if (!answersRes.ok) return answersRes;

    let lastVisitedLessonId: string | undefined;
    if (rawProfile.lastVisitedLessonId !== undefined) {
      if (typeof rawProfile.lastVisitedLessonId !== 'string') {
        return {
          ok: false,
          error: `"lastVisitedLessonId" for learner "${name}" must be a string.`,
        };
      }
      lastVisitedLessonId = rawProfile.lastVisitedLessonId;
    }

    const base = {
      id,
      name,
      createdAt,
      completedLessons: completedRes.data,
      checkpointAnswers: answersRes.data,
    };

    learners[id] = {
      ...base,
      ...(lastVisitedLessonId ? { lastVisitedLessonId } : {}),
      ...parseOptionalLearnerExtras(rawProfile, base),
    };
  }

  const activeLearnerId = learners[raw.activeLearnerId]
    ? raw.activeLearnerId
    : Object.keys(learners)[0];

  return {
    ok: true,
    data: {
      version: 2,
      ...(theme ? { theme } : {}),
      activeLearnerId,
      learners,
    },
  };
}

export function saveProgress(store: UserProgressStoreV2): void {
  try {
    safeWriteRaw(PROGRESS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore serialization errors gracefully
  }
}

export function loadProgress(): UserProgressStoreV2 {
  const rawString = safeReadRaw(PROGRESS_STORAGE_KEY);
  if (!rawString) {
    return createDefaultProgressStore();
  }
  try {
    const parsed: unknown = JSON.parse(rawString);
    const validated = validateAndNormalizeProgress(parsed);
    if (validated.ok) {
      return validated.data;
    }
    return createDefaultProgressStore();
  } catch {
    return createDefaultProgressStore();
  }
}

export function getActiveLearner(store: UserProgressStoreV2): LearnerProfileProgress {
  return (
    store.learners[store.activeLearnerId] ??
    Object.values(store.learners)[0] ??
    createLearnerProfile('default', 'Learner 1')
  );
}

function updateActiveLearner(
  store: UserProgressStoreV2,
  updater: (learner: LearnerProfileProgress) => LearnerProfileProgress
): UserProgressStoreV2 {
  const active = getActiveLearner(store);
  const updated = updater(active);
  if (updated === active) return store;
  const next: UserProgressStoreV2 = {
    ...store,
    activeLearnerId: active.id,
    learners: {
      ...store.learners,
      [active.id]: updated,
    },
  };
  saveProgress(next);
  return next;
}

export function replaceActiveLearnerProfile(
  store: UserProgressStoreV2,
  profile: LearnerProfileProgress
): UserProgressStoreV2 {
  const next: UserProgressStoreV2 = {
    ...store,
    activeLearnerId: profile.id,
    learners: {
      ...store.learners,
      [profile.id]: profile,
    },
  };
  saveProgress(next);
  return next;
}

export function getLessonCheckpointIds(lesson: Lesson): string[] {
  return lesson.checkpoints ? lesson.checkpoints.map((cp) => cp.id) : [];
}

export function getLessonMastery(
  storeOrLearner: UserProgressStoreV2 | LearnerProfileProgress,
  lesson: Lesson
): {
  passed: number;
  total: number;
  isComplete: boolean;
  hasStarted: boolean;
} {
  const learner =
    'version' in storeOrLearner ? getActiveLearner(storeOrLearner) : storeOrLearner;
  const checkpointIds = getLessonCheckpointIds(lesson);
  const total = checkpointIds.length;
  const passed = checkpointIds.filter((id) => learner.checkpointAnswers[id]?.passed).length;
  const isComplete =
    Boolean(learner.completedLessons[lesson.id]) || (total > 0 && passed === total);
  const hasStarted =
    passed > 0 || isComplete || learner.lastVisitedLessonId === lesson.id;

  return {
    passed,
    total,
    isComplete,
    hasStarted,
  };
}

export function recordLessonVisit(
  current: UserProgressStoreV2,
  lessonId: string
): UserProgressStoreV2 {
  return updateActiveLearner(current, (learner) => {
    if (learner.lastVisitedLessonId === lessonId) {
      return learner;
    }
    return {
      ...learner,
      lastVisitedLessonId: lessonId,
    };
  });
}

export interface XpAwardOutcome {
  store: UserProgressStoreV2;
  xpAwarded: number;
  reason: string;
  leveledUpTo?: number;
}

/**
 * Records a lesson section/step checkpoint. Awards +10 XP once per step on live lessons.
 * Placeholder lessons award 0 XP.
 */
export function recordStepCheckpointWithXp(
  current: UserProgressStoreV2,
  lesson: Lesson,
  stepId: string,
  now: Date = new Date()
): XpAwardOutcome {
  if (lesson.status !== 'live') {
    return { store: current, xpAwarded: 0, reason: '' };
  }
  const key = `${lesson.id}:${stepId}`;
  const active = getActiveLearner(current);
  if (active.completedSteps?.[key]) {
    return { store: current, xpAwarded: 0, reason: '' };
  }

  const prevXp = active.xp ?? 0;
  const prevLevel = getLevelInfo(prevXp).level;
  const xpAwarded = XP_REWARDS.step;
  const nextXp = prevXp + xpAwarded;
  const nextLevel = getLevelInfo(nextXp).level;

  const store = updateActiveLearner(current, (learner) => ({
    ...learner,
    lastVisitedLessonId: lesson.id,
    xp: nextXp,
    completedSteps: {
      ...(learner.completedSteps ?? {}),
      [key]: now.toISOString(),
    },
    streak: updateStreak(learner.streak, localDateKey(now)),
  }));

  return {
    store,
    xpAwarded,
    reason: 'Step complete',
    ...(nextLevel > prevLevel ? { leveledUpTo: nextLevel } : {}),
  };
}

/** Marks or unmarks a placeholder lesson as previewed (honestly awards 0 XP). */
export function togglePreviewedLesson(
  current: UserProgressStoreV2,
  lessonId: string,
  now: Date = new Date()
): UserProgressStoreV2 {
  return updateActiveLearner(current, (learner) => {
    const nextPreviewed = { ...(learner.previewedLessons ?? {}) };
    if (nextPreviewed[lessonId]) {
      delete nextPreviewed[lessonId];
    } else {
      nextPreviewed[lessonId] = now.toISOString();
    }
    return {
      ...learner,
      previewedLessons: nextPreviewed,
    };
  });
}

export const EXPLAIN_STYLES: readonly ExplainStyle[] = ['standard', 'simpler', 'game', 'reallife'];

export function isExplainStyle(value: unknown): value is ExplainStyle {
  return typeof value === 'string' && (EXPLAIN_STYLES as readonly string[]).includes(value);
}

/** Saves the learner's preferred "Explain it" style. Does not touch XP or step state. */
export function setExplainStylePreference(
  current: UserProgressStoreV2,
  style: ExplainStyle
): UserProgressStoreV2 {
  return updateActiveLearner(current, (learner) => {
    if ((learner.explainStyle ?? 'standard') === style) return learner;
    return { ...learner, explainStyle: style };
  });
}

export function setFocusModePreference(
  current: UserProgressStoreV2,
  enabled: boolean
): UserProgressStoreV2 {
  return updateActiveLearner(current, (learner) => {
    if ((learner.focusMode ?? true) === enabled) return learner;
    return {
      ...learner,
      focusMode: enabled,
    };
  });
}

export function recordCheckpointAttemptWithXp(
  current: UserProgressStoreV2,
  lesson: Lesson,
  checkpointId: string,
  isCorrect: boolean,
  now: Date = new Date()
): XpAwardOutcome {
  const active = getActiveLearner(current);
  const previous = active.checkpointAnswers[checkpointId] ?? { passed: false, attempts: 0 };
  const newlyPassed = isCorrect && !previous.passed;
  const isFirstTry = newlyPassed && previous.attempts === 0;

  let xpAwarded = 0;
  let reason = '';

  const nextAnswers: LearnerProfileProgress['checkpointAnswers'] = {
    ...active.checkpointAnswers,
    [checkpointId]: {
      passed: previous.passed || isCorrect,
      attempts: previous.attempts + 1,
    },
  };

  const checkpointIds = getLessonCheckpointIds(lesson);
  const checkpointsTotal = checkpointIds.length;
  const checkpointsPassed = checkpointIds.filter((id) => nextAnswers[id]?.passed).length;

  const wasComplete = Boolean(active.completedLessons[lesson.id]);
  const nowComplete = checkpointsTotal > 0 && checkpointsPassed === checkpointsTotal;
  const newlyCompleted = nowComplete && !wasComplete;

  if (lesson.status === 'live') {
    if (newlyPassed) {
      xpAwarded += XP_REWARDS.checkPass;
      if (isFirstTry) {
        xpAwarded += XP_REWARDS.firstTryBonus;
        reason = 'Right on the first try';
      } else {
        reason = 'Check passed';
      }
    }
    if (newlyCompleted) {
      xpAwarded += XP_REWARDS.lessonComplete;
      reason = 'Lesson complete!';
    }
  }

  const prevXp = active.xp ?? 0;
  const prevLevel = getLevelInfo(prevXp).level;
  const nextXp = prevXp + xpAwarded;
  const nextLevel = getLevelInfo(nextXp).level;

  const store = updateActiveLearner(current, (learner) => {
    const nextCompleted = { ...learner.completedLessons };
    if (nowComplete) {
      const existing = nextCompleted[lesson.id];
      nextCompleted[lesson.id] = {
        completedAt: existing?.completedAt ?? now.toISOString(),
        checkpointsPassed,
        checkpointsTotal,
      };
    }

    return {
      ...learner,
      lastVisitedLessonId: lesson.id,
      checkpointAnswers: nextAnswers,
      completedLessons: nextCompleted,
      xp: nextXp,
      ...(xpAwarded > 0 ? { streak: updateStreak(learner.streak, localDateKey(now)) } : {}),
    };
  });

  return {
    store,
    xpAwarded,
    reason,
    ...(nextLevel > prevLevel ? { leveledUpTo: nextLevel } : {}),
  };
}

export function recordCheckpointAttempt(
  current: UserProgressStoreV2,
  lesson: Lesson,
  checkpointId: string,
  isCorrect: boolean
): UserProgressStoreV2 {
  return recordCheckpointAttemptWithXp(current, lesson, checkpointId, isCorrect).store;
}

export function recordEstimate(
  current: UserProgressStoreV2,
  lesson: Lesson,
  checkpointId: string,
  estimate: number,
  actual: number,
  recallKeys: string[],
  now: Date = new Date()
): UserProgressStoreV2 {
  const withCheckpoint = recordCheckpointAttempt(current, lesson, checkpointId, true);
  return updateActiveLearner(withCheckpoint, (learner) => ({
    ...learner,
    calibration: {
      ...(learner.calibration ?? {}),
      [checkpointId]: { estimate, actual, at: now.toISOString() },
    },
    review: enrollCards(learner.review ?? {}, recallKeys, now),
  }));
}

export function recordReviewAnswer(
  current: UserProgressStoreV2,
  cardKey: string,
  correct: boolean,
  now: Date = new Date()
): UserProgressStoreV2 {
  return updateActiveLearner(current, (learner) => ({
    ...learner,
    review: {
      ...(learner.review ?? {}),
      [cardKey]: scheduleAnswer(learner.review?.[cardKey], correct, now),
    },
  }));
}

export function addLearnerProfile(
  current: UserProgressStoreV2,
  rawName: string
): UserProgressStoreV2 {
  const existingCount = Object.keys(current.learners).length;
  const trimmed = rawName.trim() || `Learner ${existingCount + 1}`;
  const slugBase =
    trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 18) || 'learner';
  let candidateId = `${slugBase}-${Date.now().toString(36).slice(-4)}`;
  while (current.learners[candidateId]) {
    candidateId = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const profile = createLearnerProfile(candidateId, trimmed);
  const next: UserProgressStoreV2 = {
    ...current,
    activeLearnerId: candidateId,
    learners: {
      ...current.learners,
      [candidateId]: profile,
    },
  };
  saveProgress(next);
  return next;
}

export function switchActiveLearner(
  current: UserProgressStoreV2,
  learnerId: string
): UserProgressStoreV2 {
  if (!current.learners[learnerId] || current.activeLearnerId === learnerId) {
    return current;
  }
  const next: UserProgressStoreV2 = {
    ...current,
    activeLearnerId: learnerId,
  };
  saveProgress(next);
  return next;
}

export function renameLearnerProfile(
  current: UserProgressStoreV2,
  learnerId: string,
  newName: string
): UserProgressStoreV2 {
  const target = current.learners[learnerId];
  const trimmed = newName.trim();
  if (!target || !trimmed || target.name === trimmed) {
    return current;
  }
  const next: UserProgressStoreV2 = {
    ...current,
    learners: {
      ...current.learners,
      [learnerId]: {
        ...target,
        name: trimmed,
      },
    },
  };
  saveProgress(next);
  return next;
}

export function removeLearnerProfile(
  current: UserProgressStoreV2,
  learnerId: string
): UserProgressStoreV2 {
  const keys = Object.keys(current.learners);
  if (keys.length <= 1 || !current.learners[learnerId]) {
    return current;
  }
  const nextLearners = { ...current.learners };
  delete nextLearners[learnerId];
  const nextActiveId =
    current.activeLearnerId === learnerId ? Object.keys(nextLearners)[0] : current.activeLearnerId;
  const next: UserProgressStoreV2 = {
    ...current,
    activeLearnerId: nextActiveId,
    learners: nextLearners,
  };
  saveProgress(next);
  return next;
}

export function setThemePreference(
  current: UserProgressStoreV2,
  theme: ThemePreference
): UserProgressStoreV2 {
  if (current.theme === theme) {
    return current;
  }
  const next: UserProgressStoreV2 = {
    ...current,
    theme,
  };
  saveProgress(next);
  return next;
}

export function exportProgressJSON(current: UserProgressStoreV2): string {
  return JSON.stringify(current, null, 2);
}

export function importProgressJSON(rawJson: string): ValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Invalid syntax';
    return { ok: false, error: `Could not parse JSON: ${detail}` };
  }
  const validated = validateAndNormalizeProgress(parsed);
  if (validated.ok) {
    saveProgress(validated.data);
  }
  return validated;
}

export function resetActiveLearnerProgress(
  current: UserProgressStoreV2
): UserProgressStoreV2 {
  const active = getActiveLearner(current);
  const next: UserProgressStoreV2 = {
    ...current,
    learners: {
      ...current.learners,
      [active.id]: createLearnerProfile(active.id, active.name, active.createdAt),
    },
  };
  saveProgress(next);
  return next;
}
