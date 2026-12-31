import { createContext, useContext } from 'react';
import type { Lesson } from '../types/curriculum';
import type { LessonModel, ParamDef } from './model';

export interface RuntimeContextValue {
  lesson: Lesson;
  labId: string;
  model: LessonModel<Record<string, ParamDef>, unknown>;
}

const RuntimeContext = createContext<RuntimeContextValue | null>(null);

export const RuntimeProvider = RuntimeContext.Provider;

export function useRuntime(): RuntimeContextValue {
  const ctx = useContext(RuntimeContext);
  if (!ctx) throw new Error('Lesson kit components must render inside <LessonPage>.');
  return ctx;
}

export function useRuntimeOptional(): RuntimeContextValue | null {
  return useContext(RuntimeContext);
}
