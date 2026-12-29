import type {
  CheckpointAnswerRecord,
  CompletedLessonRecord,
  LearnerProfileProgress,
  Lesson,
  LessonStepProgressRecord,
  ThemePreference,
  UserProgressStoreV2,
} from '../types/curriculum';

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
    lessonStepState: {},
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

function parseLessonStepState(
  raw: unknown
): { ok: true; data: Record<string, LessonStepProgressRecord> } | { ok: false; error: string } {
  if (raw === undefined) {
    return { ok: true, data: {} };
  }
  if (!isPlainRecord(raw)) {
    return { ok: false, error: 'Invalid "lessonStepState" object.' };
  }
  const result: Record<string, LessonStepProgressRecord> = {};
  for (const [lessonId, entry] of Object.entries(raw)) {
    if (!isPlainRecord(entry)) {
      return { ok: false, error: `Invalid lessonStepState entry for "${lessonId}".` };
    }
    const { currentStep, furthestStep } = entry;
    if (
      typeof currentStep !== 'number' ||
      !Number.isFinite(currentStep) ||
      currentStep < 0 ||
      typeof furthestStep !== 'number' ||
      !Number.isFinite(furthestStep) ||
      furthestStep < 0
    ) {
      return { ok: false, error: `Malformed step state for lesson "${lessonId}".` };
    }
    const cur = Math.floor(currentStep);
    const fur = Math.max(cur, Math.floor(furthestStep));
    result[lessonId] = { currentStep: cur, furthestStep: fur };
  }
  return { ok: true, data: result };
}

export type ValidationResult =
  | { ok: true; data: UserProgressStoreV2 }
  | { ok: false; error: string };

/**
 * Validates and normalizes a stored progress payload into `UserProgressStoreV2`.
 * Defaults cleanly to matte dark mode when no explicit `'light'` preference is saved.
 */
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

    const stepRes = parseLessonStepState(rawProfile.lessonStepState);
    if (!stepRes.ok) return stepRes;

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

    learners[id] = {
      id,
      name,
      createdAt,
      completedLessons: completedRes.data,
      checkpointAnswers: answersRes.data,
      lessonStepState: stepRes.data,
      ...(lastVisitedLessonId ? { lastVisitedLessonId } : {}),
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
  currentStep: number;
  furthestStep: number;
  totalSteps: number;
  hasStarted: boolean;
} {
  const learner =
    'version' in storeOrLearner ? getActiveLearner(storeOrLearner) : storeOrLearner;
  const checkpointIds = getLessonCheckpointIds(lesson);
  const total = checkpointIds.length;
  const passed = checkpointIds.filter((id) => learner.checkpointAnswers[id]?.passed).length;
  const isComplete =
    Boolean(learner.completedLessons[lesson.id]) || (total > 0 && passed === total);

  const totalSteps = Math.max(1, lesson.steps.length);
  const stepRecord = learner.lessonStepState[lesson.id];
  const hasStarted =
    Boolean(stepRecord) ||
    passed > 0 ||
    isComplete ||
    learner.lastVisitedLessonId === lesson.id;

  const currentStep = stepRecord
    ? Math.min(totalSteps - 1, Math.max(0, stepRecord.currentStep))
    : 0;
  const furthestStep = isComplete
    ? totalSteps - 1
    : stepRecord
      ? Math.min(totalSteps - 1, Math.max(currentStep, stepRecord.furthestStep))
      : 0;

  return {
    passed,
    total,
    isComplete,
    currentStep,
    furthestStep,
    totalSteps,
    hasStarted,
  };
}

export function recordLessonVisit(
  current: UserProgressStoreV2,
  lessonId: string
): UserProgressStoreV2 {
  return updateActiveLearner(current, (learner) => {
    const existingStep = learner.lessonStepState[lessonId];
    if (learner.lastVisitedLessonId === lessonId && existingStep) {
      return learner;
    }
    return {
      ...learner,
      lastVisitedLessonId: lessonId,
      lessonStepState: existingStep
        ? learner.lessonStepState
        : {
            ...learner.lessonStepState,
            [lessonId]: { currentStep: 0, furthestStep: 0 },
          },
    };
  });
}

export function recordLessonStep(
  current: UserProgressStoreV2,
  lessonId: string,
  stepIndex: number,
  totalSteps: number
): UserProgressStoreV2 {
  const clamped = Math.max(0, Math.min(Math.max(0, totalSteps - 1), Math.floor(stepIndex)));
  return updateActiveLearner(current, (learner) => {
    const prev = learner.lessonStepState[lessonId];
    const nextFurthest = Math.max(prev?.furthestStep ?? 0, clamped);
    if (
      learner.lastVisitedLessonId === lessonId &&
      prev &&
      prev.currentStep === clamped &&
      prev.furthestStep === nextFurthest
    ) {
      return learner;
    }
    return {
      ...learner,
      lastVisitedLessonId: lessonId,
      lessonStepState: {
        ...learner.lessonStepState,
        [lessonId]: {
          currentStep: clamped,
          furthestStep: nextFurthest,
        },
      },
    };
  });
}

export function recordCheckpointAttempt(
  current: UserProgressStoreV2,
  lesson: Lesson,
  checkpointId: string,
  isCorrect: boolean
): UserProgressStoreV2 {
  return updateActiveLearner(current, (learner) => {
    const previous = learner.checkpointAnswers[checkpointId] ?? { passed: false, attempts: 0 };
    const nextAnswers: LearnerProfileProgress['checkpointAnswers'] = {
      ...learner.checkpointAnswers,
      [checkpointId]: {
        passed: previous.passed || isCorrect,
        attempts: previous.attempts + 1,
      },
    };

    const checkpointIds = getLessonCheckpointIds(lesson);
    const checkpointsTotal = checkpointIds.length;
    const checkpointsPassed = checkpointIds.filter((id) => nextAnswers[id]?.passed).length;

    const nextCompleted = { ...learner.completedLessons };
    if (checkpointsTotal > 0 && checkpointsPassed === checkpointsTotal) {
      const existing = nextCompleted[lesson.id];
      nextCompleted[lesson.id] = {
        completedAt: existing?.completedAt ?? new Date().toISOString(),
        checkpointsPassed,
        checkpointsTotal,
      };
    }

    return {
      ...learner,
      lastVisitedLessonId: lesson.id,
      checkpointAnswers: nextAnswers,
      completedLessons: nextCompleted,
    };
  });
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
      [active.id]: {
        id: active.id,
        name: active.name,
        createdAt: active.createdAt,
        completedLessons: {},
        checkpointAnswers: {},
        lessonStepState: {},
      },
    },
  };
  saveProgress(next);
  return next;
}
