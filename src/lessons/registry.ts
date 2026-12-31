import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { MDXContent } from 'mdx/types';
import type { LessonModel, ParamDef } from '../kit/model';

type AnyModel = LessonModel<Record<string, ParamDef>, unknown>;

/**
 * Lessons are discovered by folder: `src/lessons/<labId>/model.ts` + `lesson.mdx`.
 * Models load eagerly (they are small and the review deck needs them on the home
 * page); MDX bodies are code-split and load when a lesson opens.
 */
const modelModules = import.meta.glob<{ default: AnyModel }>('./*/model.ts', { eager: true });
const mdxModules = import.meta.glob<{ default: MDXContent }>('./*/lesson.mdx');

const labIdFromPath = (path: string) => path.split('/')[1];

const MODELS: Record<string, AnyModel> = {};
for (const [path, mod] of Object.entries(modelModules)) MODELS[labIdFromPath(path)] = mod.default;

const LOADERS: Record<string, () => Promise<{ default: MDXContent }>> = {};
for (const [path, load] of Object.entries(mdxModules)) LOADERS[labIdFromPath(path)] = load;

const lazyCache = new Map<string, LazyExoticComponent<ComponentType<Record<string, unknown>>>>();

export function listLabIds(): string[] {
  return Object.keys(MODELS).filter((id) => id in LOADERS);
}

export function getLessonModel(labId: string): AnyModel | undefined {
  return MODELS[labId];
}

export function getLessonContent(labId: string) {
  const loader = LOADERS[labId];
  if (!loader) return undefined;
  let comp = lazyCache.get(labId);
  if (!comp) {
    comp = lazy(loader as () => Promise<{ default: ComponentType<Record<string, unknown>> }>);
    lazyCache.set(labId, comp);
  }
  return comp as unknown as MDXContent;
}
