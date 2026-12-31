import { beforeEach, describe, expect, it } from 'vitest';
import { DOMAINS, getAllAvailableLessons } from '../data/curriculum';
import {
  PROGRESS_STORAGE_KEY,
  addLearnerProfile,
  createDefaultProgressStore,
  exportProgressJSON,
  getActiveLearner,
  getLessonMastery,
  importProgressJSON,
  loadProgress,
  recordCheckpointAttempt,
  recordLessonVisit,
  removeLearnerProfile,
  setThemePreference,
  switchActiveLearner,
} from '../lib/progressStore';

function installMemoryLocalStorage() {
  const map = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'window', {
    value: { localStorage: mockStorage },
    configurable: true,
    writable: true,
  });
  return map;
}

describe('Learn progressStore (learn:progress:v1)', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  it('exposes the featured course lessons and archived legacy lessons with valid checkpoints', () => {
    const all = getAllAvailableLessons();
    expect(all.length).toBe(13);
    expect(DOMAINS.map((d) => d.id)).toEqual(['physics', 'health', 'money', 'time', 'ai']);
    for (const { lesson } of all) {
      expect(DOMAINS.map((d) => d.id)).toContain(lesson.domainId);
      expect(lesson.checkpoints.length).toBeGreaterThanOrEqual(2);
    }
    expect(PROGRESS_STORAGE_KEY).toBe('learn:progress:v1');
  });

  it('persists and reloads theme and checkpoint state under learn:progress:v1', () => {
    const lesson = getAllAvailableLessons()[0].lesson;
    let store = createDefaultProgressStore();
    store = setThemePreference(store, 'light');
    store = recordCheckpointAttempt(store, lesson, lesson.checkpoints[0].id, true);

    const reloaded = loadProgress();
    expect(reloaded.theme).toBe('light');
    expect(getActiveLearner(reloaded).checkpointAnswers[lesson.checkpoints[0].id]?.passed).toBe(true);
  });

  it('marks a lesson completed only when all checkpoints are earned and isolates learner profiles', () => {
    const lesson = getAllAvailableLessons()[0].lesson;
    let store = createDefaultProgressStore();
    store = recordLessonVisit(store, lesson.id);
    expect(getLessonMastery(store, lesson).hasStarted).toBe(true);

    for (let i = 0; i < lesson.checkpoints.length - 1; i += 1) {
      store = recordCheckpointAttempt(store, lesson, lesson.checkpoints[i].id, true);
      expect(getLessonMastery(store, lesson).passed).toBe(i + 1);
      expect(getLessonMastery(store, lesson).isComplete).toBe(false);
    }

    const last = lesson.checkpoints[lesson.checkpoints.length - 1];
    store = recordCheckpointAttempt(store, lesson, last.id, true);
    expect(getLessonMastery(store, lesson).passed).toBe(lesson.checkpoints.length);
    expect(getLessonMastery(store, lesson).isComplete).toBe(true);

    store = addLearnerProfile(store, 'Maya');
    const maya = getActiveLearner(store);
    expect(getLessonMastery(store, lesson).isComplete).toBe(false);

    store = switchActiveLearner(store, 'default');
    expect(getLessonMastery(store, lesson).isComplete).toBe(true);

    const exported = JSON.parse(exportProgressJSON(store));
    exported.learners.default.lessonStepState = { [lesson.id]: { currentStep: 0, furthestStep: 0 } };
    const reimported = importProgressJSON(JSON.stringify(exported));
    expect(reimported.ok).toBe(true);

    store = removeLearnerProfile(store, maya.id);
    expect(Object.keys(store.learners)).toEqual(['default']);
  });
});
