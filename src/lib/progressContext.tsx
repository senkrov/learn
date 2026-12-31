import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { themeTransition } from '../engine/themeTransition';
import type {
  ExplainStyle,
  LearnerProfileProgress,
  Lesson,
  ThemePreference,
  UserProgressStoreV2,
} from '../types/curriculum';
import {
  PROGRESS_STORAGE_KEY,
  addLearnerProfile,
  exportProgressJSON,
  getActiveLearner,
  importProgressJSON,
  isLocalStorageAvailable,
  loadProgress,
  recordCheckpointAttemptWithXp,
  recordEstimate as recordEstimateInStore,
  recordLessonVisit,
  recordReviewAnswer,
  recordStepCheckpointWithXp,
  removeLearnerProfile,
  renameLearnerProfile,
  replaceActiveLearnerProfile,
  resetActiveLearnerProgress,
  setExplainStylePreference,
  setFocusModePreference,
  setThemePreference,
  switchActiveLearner,
  togglePreviewedLesson as togglePreviewedInStore,
  type ValidationResult,
} from './progressStore';

export interface XpToastEvent {
  id: number;
  amount: number;
  reason: string;
  leveledUpTo?: number;
}

interface ProgressContextValue {
  progress: UserProgressStoreV2;
  activeLearner: LearnerProfileProgress;
  learnersList: LearnerProfileProgress[];
  resolvedTheme: 'light' | 'dark';
  storageAvailable: boolean;
  xpToast: XpToastEvent | null;
  dismissXpToast: () => void;
  markLessonVisited: (lessonId: string) => void;
  completeStep: (lesson: Lesson, stepId: string) => void;
  togglePreviewedLesson: (lessonId: string) => void;
  setFocusMode: (enabled: boolean) => void;
  setExplainStyle: (style: ExplainStyle) => void;
  submitCheckpoint: (lesson: Lesson, checkpointId: string, isCorrect: boolean) => void;
  recordEstimate: (lesson: Lesson, checkpointId: string, estimate: number, actual: number, recallKeys: string[]) => void;
  answerReview: (cardKey: string, correct: boolean) => void;
  replaceActiveLearner: (profile: LearnerProfileProgress) => void;
  addLearner: (name: string) => void;
  switchLearner: (learnerId: string) => void;
  renameLearner: (learnerId: string, newName: string) => void;
  removeLearner: (learnerId: string) => void;
  setTheme: (theme: ThemePreference) => void;
  toggleTheme: (initialMoonOverride?: number) => void;
  exportJson: () => string;
  importJson: (rawJson: string) => ValidationResult;
  resetActiveLearner: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [progress, setProgress] = useState<UserProgressStoreV2>(() => loadProgress());
  const [storageAvailable] = useState<boolean>(() => isLocalStorageAvailable());
  const [xpToast, setXpToast] = useState<XpToastEvent | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef(1);

  const showXpToast = useCallback((amount: number, reason: string, leveledUpTo?: number) => {
    if (amount <= 0) return;
    const id = toastIdRef.current++;
    setXpToast({ id, amount, reason, leveledUpTo });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setXpToast((cur) => (cur?.id === id ? null : cur));
    }, leveledUpTo ? 3800 : 2600);
  }, []);

  const dismissXpToast = useCallback(() => setXpToast(null), []);

  const activeLearner = useMemo(() => getActiveLearner(progress), [progress]);
  const learnersList = useMemo(
    () =>
      Object.values(progress.learners).sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt)
      ),
    [progress.learners]
  );

  const resolvedTheme: 'light' | 'dark' = progress.theme === 'light' ? 'light' : 'dark';

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.style.colorScheme = resolvedTheme;
    if (!themeTransition.getSnapshot().active) {
      themeTransition.syncRestingTheme(resolvedTheme);
    }
  }, [resolvedTheme]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === PROGRESS_STORAGE_KEY) {
        setProgress(loadProgress());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const markLessonVisited = useCallback((lessonId: string) => {
    setProgress((current) => recordLessonVisit(current, lessonId));
  }, []);

  const completeStep = useCallback(
    (lesson: Lesson, stepId: string) => {
      setProgress((current) => {
        const outcome = recordStepCheckpointWithXp(current, lesson, stepId);
        if (outcome.xpAwarded > 0) {
          queueMicrotask(() => showXpToast(outcome.xpAwarded, outcome.reason, outcome.leveledUpTo));
        }
        return outcome.store;
      });
    },
    [showXpToast]
  );

  const togglePreviewedLesson = useCallback((lessonId: string) => {
    setProgress((current) => togglePreviewedInStore(current, lessonId));
  }, []);

  const setFocusMode = useCallback((enabled: boolean) => {
    setProgress((current) => setFocusModePreference(current, enabled));
  }, []);

  const setExplainStyle = useCallback((style: ExplainStyle) => {
    setProgress((current) => setExplainStylePreference(current, style));
  }, []);

  const submitCheckpoint = useCallback(
    (lesson: Lesson, checkpointId: string, isCorrect: boolean) => {
      setProgress((current) => {
        const outcome = recordCheckpointAttemptWithXp(current, lesson, checkpointId, isCorrect);
        if (outcome.xpAwarded > 0) {
          queueMicrotask(() => showXpToast(outcome.xpAwarded, outcome.reason, outcome.leveledUpTo));
        }
        return outcome.store;
      });
    },
    [showXpToast]
  );

  const recordEstimate = useCallback(
    (lesson: Lesson, checkpointId: string, estimate: number, actual: number, recallKeys: string[]) => {
      setProgress((current) => recordEstimateInStore(current, lesson, checkpointId, estimate, actual, recallKeys));
    },
    []
  );

  const answerReview = useCallback((cardKey: string, correct: boolean) => {
    setProgress((current) => recordReviewAnswer(current, cardKey, correct));
  }, []);

  const replaceActiveLearner = useCallback((profile: LearnerProfileProgress) => {
    setProgress((current) => replaceActiveLearnerProfile(current, profile));
  }, []);

  const addLearner = useCallback((name: string) => {
    setProgress((current) => addLearnerProfile(current, name));
  }, []);

  const switchLearner = useCallback((learnerId: string) => {
    setProgress((current) => switchActiveLearner(current, learnerId));
  }, []);

  const renameLearner = useCallback((learnerId: string, newName: string) => {
    setProgress((current) => renameLearnerProfile(current, learnerId, newName));
  }, []);

  const removeLearner = useCallback((learnerId: string) => {
    setProgress((current) => removeLearnerProfile(current, learnerId));
  }, []);

  const setTheme = useCallback((theme: ThemePreference) => {
    const resolved: 'light' | 'dark' = theme === 'light' ? 'light' : 'dark';
    themeTransition.animateToTheme(resolved);
    setProgress((current) => setThemePreference(current, theme));
  }, []);

  const toggleTheme = useCallback((initialMoonOverride?: number) => {
    setProgress((current) => {
      const next: 'light' | 'dark' = current.theme === 'light' ? 'light' === current.theme ? 'dark' : 'light' : 'light';
      themeTransition.animateToTheme(next, initialMoonOverride);
      return setThemePreference(current, next);
    });
  }, []);

  const exportJson = useCallback(() => exportProgressJSON(progress), [progress]);

  const importJson = useCallback((rawJson: string): ValidationResult => {
    const result = importProgressJSON(rawJson);
    if (result.ok) {
      setProgress(result.data);
    }
    return result;
  }, []);

  const resetActiveLearner = useCallback(() => {
    setProgress((current) => resetActiveLearnerProgress(current));
  }, []);

  const value = useMemo<ProgressContextValue>(
    () => ({
      progress,
      activeLearner,
      learnersList,
      resolvedTheme,
      storageAvailable,
      xpToast,
      dismissXpToast,
      markLessonVisited,
      completeStep,
      togglePreviewedLesson,
      setFocusMode,
      setExplainStyle,
      submitCheckpoint,
      recordEstimate,
      answerReview,
      replaceActiveLearner,
      addLearner,
      switchLearner,
      renameLearner,
      removeLearner,
      setTheme,
      toggleTheme,
      exportJson,
      importJson,
      resetActiveLearner,
    }),
    [
      progress,
      activeLearner,
      learnersList,
      resolvedTheme,
      storageAvailable,
      xpToast,
      dismissXpToast,
      markLessonVisited,
      completeStep,
      togglePreviewedLesson,
      setFocusMode,
      setExplainStyle,
      submitCheckpoint,
      recordEstimate,
      answerReview,
      replaceActiveLearner,
      addLearner,
      switchLearner,
      renameLearner,
      removeLearner,
      setTheme,
      toggleTheme,
      exportJson,
      importJson,
      resetActiveLearner,
    ]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
};

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used inside <ProgressProvider>.');
  }
  return ctx;
}
