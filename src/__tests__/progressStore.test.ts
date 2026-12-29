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
  recordLessonStep,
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

  it('exposes all 4 lessons across 4 domains with 2 earned checkpoints each', () => {
    const all = getAllAvailableLessons();
    expect(all).toHaveLength(4);
    expect(DOMAINS.map((d) => d.id)).toEqual(['decisions', 'systems', 'money', 'ai']);
    for (const { lesson } of all) {
      expect(lesson.checkpoints).toHaveLength(2);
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
    expect(getActiveLearner(reloaded).checkpointAnswers['fp-predict']?.passed).toBe(true);
  });

  it('marks a lesson completed only when both checkpoints are earned and isolates learner profiles', () => {
    const lesson = getAllAvailableLessons()[0].lesson;
    let store = createDefaultProgressStore();
    store = recordLessonStep(store, lesson.id, 1, lesson.steps.length);

    store = recordCheckpointAttempt(store, lesson, lesson.checkpoints[0].id, true);
    expect(getLessonMastery(store, lesson).passed).toBe(1);
    expect(getLessonMastery(store, lesson).isComplete).toBe(false);

    store = recordCheckpointAttempt(store, lesson, lesson.checkpoints[1].id, true);
    expect(getLessonMastery(store, lesson).passed).toBe(2);
    expect(getLessonMastery(store, lesson).isComplete).toBe(true);

    store = addLearnerProfile(store, 'Maya');
    const maya = getActiveLearner(store);
    expect(getLessonMastery(store, lesson).isComplete).toBe(false);

    store = switchActiveLearner(store, 'default');
    expect(getLessonMastery(store, lesson).isComplete).toBe(true);

    const exported = exportProgressJSON(store);
    const reimported = importProgressJSON(exported);
    expect(reimported.ok).toBe(true);

    store = removeLearnerProfile(store, maya.id);
    expect(Object.keys(store.learners)).toEqual(['default']);
  });
});
