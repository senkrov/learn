/**
 * Lesson model contract. A lesson's `model.ts` is the single source of truth:
 * - `spec`: the learning objective and the misconception it targets.
 * - `params`: every learner-adjustable quantity, with range + formatting.
 * - `derive`: pure function from params to everything prose and figures display.
 * - `recall`: spaced-retrieval prompts that pull fresh numbers from the same math.
 */

export type Tone = 'accent' | 'secondary' | 'pass' | 'warn' | 'muted' | 'fg';

export interface NumberParamDef {
  initial: number;
  min: number;
  max: number;
  step: number;
  label: string;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  tone?: Tone;
}

export interface BoolParamDef {
  initial: boolean;
  label: string;
  /** Inline text shown when the toggle is on / off. */
  on: string;
  off: string;
  tone?: Tone;
}

export type ParamDef = NumberParamDef | BoolParamDef;
export type ParamValue = number | boolean;

export type ParamValues<P extends Record<string, ParamDef>> = {
  [K in keyof P]: P[K] extends BoolParamDef ? boolean : number;
};

export interface LessonSpec {
  /** What the learner should be able to do afterwards, in one sentence. */
  objective: string;
  /** The specific wrong intuition the lesson is built to dislodge. */
  misconception: string;
}

export interface RecallItem {
  prompt: string;
  answer: number;
  /** Absolute tolerance for counting an answer correct. */
  tolerance: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  explain: string;
}

export interface RecallPrompt {
  id: string;
  make: (rng: () => number) => RecallItem;
}

export interface LessonModel<
  P extends Record<string, ParamDef> = Record<string, ParamDef>,
  D = unknown,
> {
  spec: LessonSpec;
  params: P;
  derive: (p: ParamValues<P>) => D;
  recall: RecallPrompt[];
}

/** Identity helper that preserves param/derived inference for lesson authors. */
export function defineModel<P extends Record<string, ParamDef>, D>(
  model: LessonModel<P, D>
): LessonModel<P, D> {
  return model;
}

export function isBoolParam(def: ParamDef): def is BoolParamDef {
  return typeof def.initial === 'boolean';
}

export function initialParams<P extends Record<string, ParamDef>>(params: P): ParamValues<P> {
  const out: Record<string, ParamValue> = {};
  for (const [k, def] of Object.entries(params)) out[k] = def.initial;
  return out as ParamValues<P>;
}

export function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))];
}

export interface FormatOptions {
  d?: number;
  prefix?: string;
  suffix?: string;
}

export function fmt(value: number, { d = 0, prefix = '', suffix = '' }: FormatOptions = {}): string {
  if (!Number.isFinite(value)) return `${prefix}—${suffix}`;
  const body = value.toLocaleString('en-US', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
  return `${prefix}${body}${suffix}`;
}

export function getPath(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const seg of path.split('.')) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[seg];
  }
  return cur;
}

export function toneVar(tone: Tone = 'accent'): string {
  switch (tone) {
    case 'secondary':
      return 'var(--diagram-secondary)';
    case 'pass':
      return 'var(--status-pass)';
    case 'warn':
      return 'var(--status-warn)';
    case 'muted':
      return 'var(--muted)';
    case 'fg':
      return 'var(--fg)';
    default:
      return 'var(--accent-active)';
  }
}
