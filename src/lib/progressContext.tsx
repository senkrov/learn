import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { themeTransition } from '../engine/themeTransition';
import type {
  LearnerProfileProgress,
  Lesson,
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
  recordCheckpointAttempt,
  recordEstimate as recordEstimateInStore,
  recordReviewAnswer,
  recordLessonVisit,
  removeLearnerProfile,
  renameLearnerProfile,
  resetActiveLearnerProgress,
  setThemePreference,
  switchActiveLearner,
  type ValidationResult,
} from './progressStore';

interface ProgressContextValue {
  progress: UserProgressStoreV2;
  activeLearner: LearnerProfileProgress;
  learnersList: LearnerProfileProgress[];
  resolvedTheme: 'light' | 'dark';
  storageAvailable: boolean;
  markLessonVisited: (lessonId: string) => void;
  submitCheckpoint: (lesson: Lesson, checkpointId: string, isCorrect: boolean) => void;
  recordEstimate: (
    lesson: Lesson,
    checkpointId: string,
    estimate: number,
    actual: number,
    recallKeys: string[]
  ) => void;
  answerReview: (cardKey: string, correct: boolean) => void;
  addLearner: (name: string) => void;
  switchLearner: (learnerId: string) => void;
  renameLearner: (learnerId: string, newName: string) => void;
  removeLearner: (learnerId: string) => void;
  setTheme: (theme: 'light' | 'dark', initialMoonOverride?: number) => void;
  toggleTheme: (initialMoonOverride?: number) => void;
  exportJson: () => string;
  importJson: (rawJson: string) => ValidationResult;
  resetActiveLearner: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<UserProgressStoreV2>(() => loadProgress());
  const [storageAvailable] = useState<boolean>(() => isLocalStorageAvailable());

  const resolvedTheme: 'light' | 'dark' = progress.theme === 'light' ? 'light' : 'dark';

  const activeLearner = useMemo(() => getActiveLearner(progress), [progress]);
  const learnersList = useMemo(
    () =>
      Object.values(progress.learners).sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt)
      ),
    [progress.learners]
  );

  useEffect(() => {
    if (!themeTransition.getSnapshot().active) {
      document.documentElement.setAttribute('data-theme', resolvedTheme);
      themeTransition.syncRestingTheme(resolvedTheme);
    }
  }, [resolvedTheme]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === PROGRESS_STORAGE_KEY) {
        setProgress(loadProgress());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const markLessonVisited = useCallback((lessonId: string) => {
    setProgress((current) => recordLessonVisit(current, lessonId));
  }, []);

  const submitCheckpoint = useCallback(
    (lesson: Lesson, checkpointId: string, isCorrect: boolean) => {
      setProgress((current) => recordCheckpointAttempt(current, lesson, checkpointId, isCorrect));
    },
    []
  );

  const recordEstimate = useCallback(
    (lesson: Lesson, checkpointId: string, estimate: number, actual: number, recallKeys: string[]) => {
      setProgress((current) =>
        recordEstimateInStore(current, lesson, checkpointId, estimate, actual, recallKeys)
      );
    },
    []
  );

  const answerReview = useCallback((cardKey: string, correct: boolean) => {
    setProgress((current) => recordReviewAnswer(current, cardKey, correct));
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

  const setTheme = useCallback((theme: 'light' | 'dark', initialMoonOverride?: number) => {
    themeTransition.animateToTheme(theme, initialMoonOverride);
    setProgress((current) => setThemePreference(current, theme));
  }, []);

  const toggleTheme = useCallback((initialMoonOverride?: number) => {
    setProgress((current) => {
      const next: 'light' | 'dark' = current.theme === 'light' ? 'dark' : 'light';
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
      markLessonVisited,
      submitCheckpoint,
      recordEstimate,
      answerReview,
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
      markLessonVisited,
      submitCheckpoint,
      recordEstimate,
      answerReview,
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
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used inside <ProgressProvider>.');
  }
  return ctx;
}
