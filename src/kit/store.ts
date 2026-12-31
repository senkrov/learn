import { createContext, useContext, useSyncExternalStore } from 'react';
import {
  initialParams,
  type LessonModel,
  type ParamDef,
  type ParamValue,
} from './model';

/**
 * Tiny signal-style store per mounted lesson. Prose tokens and figures subscribe
 * to exactly the primitive they display, so scrubbing one number re-renders only
 * the leaves that read it — the MDX tree itself never re-renders.
 */
export interface LessonStore {
  model: LessonModel<Record<string, ParamDef>, unknown>;
  getParam: (key: string) => ParamValue;
  setParam: (key: string, value: ParamValue) => void;
  getParams: () => Record<string, ParamValue>;
  getDerived: () => unknown;
  getEstimate: (id: string) => number | undefined;
  setEstimate: (id: string, value: number | undefined) => void;
  subscribe: (fn: () => void) => () => void;
}

export function createLessonStore(
  model: LessonModel<Record<string, ParamDef>, unknown>
): LessonStore {
  let params: Record<string, ParamValue> = initialParams(model.params);
  let derived: unknown = model.derive(params as never);
  const estimates = new Map<string, number>();
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((fn) => fn());

  return {
    model,
    getParam: (key) => {
      if (!(key in params)) throw new Error(`Unknown lesson param "${key}".`);
      return params[key];
    },
    setParam: (key, value) => {
      if (params[key] === value) return;
      params = { ...params, [key]: value };
      derived = model.derive(params as never);
      emit();
    },
    getParams: () => params,
    getDerived: () => derived,
    getEstimate: (id) => estimates.get(id),
    setEstimate: (id, value) => {
      if (estimates.get(id) === value) return;
      if (value === undefined) estimates.delete(id);
      else estimates.set(id, value);
      emit();
    },
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export const LessonStoreContext = createContext<LessonStore | null>(null);

export function useLessonStore(): LessonStore {
  const store = useContext(LessonStoreContext);
  if (!store) throw new Error('Lesson kit components must render inside <LessonPage>.');
  return store;
}

/** Subscribe to a primitive selected from the store (must be referentially stable). */
export function useLessonSelect<T extends string | number | boolean | null | undefined>(
  select: (store: LessonStore) => T
): T {
  const store = useLessonStore();
  return useSyncExternalStore(store.subscribe, () => select(store));
}

export function useParam<T extends ParamValue = number>(key: string): T {
  return useLessonSelect((s) => s.getParam(key)) as T;
}

/**
 * Subscribe to the whole derived object. Use in lesson figures that need many
 * values at once; the object identity only changes when a param changes.
 */
export function useDerived<D>(): D {
  const store = useLessonStore();
  return useSyncExternalStore(store.subscribe, () => store.getDerived() as D);
}

export function useEstimate(id: string): number | undefined {
  return useLessonSelect((s) => s.getEstimate(id));
}
