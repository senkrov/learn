import type { MDXComponents } from 'mdx/types';
import { Scrub, Toggle, N, V, proseElements } from './prose';

export * from './model';
export * from './store';
export { RuntimeProvider, useRuntime } from './runtime';
export { LessonPage, Situation, Guess, SeeIt, Rule, TryIt, lessonComponents, type TryInput, type TryResult } from './LessonPage';
export {
  LessonObjectives,
  Section,
  KeyIdea,
  WorkedExample,
  InteractiveLab,
  ControlSlider,
  CheckQuestion,
  NumericCheck,
} from './course';
export { N, Scrub, Toggle, V } from './prose';
export { Explain, Standard, Simpler, GameWorld, RealLife, Visual, EXPLAIN_STYLE_LABELS } from './explain';
export { Animated, useAnimatedFrame, type AnimatedBeat } from './animated';
export { Predict, RecallCard, makeRecallItem, isRecallCorrect } from './pedagogy';
export { Figure, useElementSize, type ReadoutItem } from './figures/Figure';
export { Plot, Curve, Area, Dot, RuleX, RuleY, Band, Label, Ghost, Handle, niceTicks } from './figures/Plot';
export { DotGrid, type DotGroup } from './figures/DotGrid';
export { Bars, type BarItem } from './figures/Bars';

/**
 * Inline tokens + typography any lesson can use without importing. Lesson slots
 * and course primitives are added by `LessonPage`; lesson figures are imported
 * from the lesson's own `figures.tsx`.
 */
export const mdxComponents: MDXComponents = {
  ...proseElements,
  V,
  N,
  Scrub,
  Toggle,
};
