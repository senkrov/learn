import React from 'react';
import { ScrubNumber } from '../engine/ScrubNumber';
import { fmt, getPath, isBoolParam, toneVar, type FormatOptions, type Tone } from './model';
import { useLessonSelect, useLessonStore, useParam } from './store';

export interface VProps extends FormatOptions {
  /** Dotted path into the lesson's derived object, e.g. `withFee`. */
  k?: string;
  /** Param key, when the number shown is a raw param rather than a derived value. */
  p?: string;
  /** Wrap in <strong>. Defaults to true: live numbers are the facts that matter. */
  strong?: boolean;
  tone?: Tone;
}

/** Live number in prose. Styled calmly (never button-like) so it is clearly a live readout, not a control. */
export const V: React.FC<VProps> = ({ k, p, d, prefix, suffix, strong = true, tone }) => {
  const store = useLessonStore();
  if (!k && !p) throw new Error('<V> needs a `k` (derived path) or `p` (param) prop.');
  const def = p ? store.model.params[p] : undefined;
  const numDef = def && !isBoolParam(def) ? def : undefined;
  const raw = useLessonSelect((s) =>
    k ? (getPath(s.getDerived(), k) as number) : (s.getParam(p!) as number)
  );
  const text = fmt(Number(raw), {
    d: d ?? numDef?.decimals ?? 0,
    prefix: prefix ?? numDef?.prefix,
    suffix: suffix ?? numDef?.suffix,
  });
  const style = tone ? { color: toneVar(tone) } : undefined;
  return strong ? (
    <strong className="tabular-nums" style={style}>
      {text}
    </strong>
  ) : (
    <span className="tabular-nums" style={style}>
      {text}
    </span>
  );
};

/** Static number computed from the model at render time (`<N v={BASE.x} />`). */
export const N: React.FC<FormatOptions & { v: number; strong?: boolean }> = ({
  v,
  strong = true,
  ...opts
}) => (strong ? <strong className="tabular-nums">{fmt(v, opts)}</strong> : <>{fmt(v, opts)}</>);

function scrubAccent(tone?: Tone): 'primary' | 'secondary' | 'pass' {
  return tone === 'secondary' ? 'secondary' : tone === 'pass' ? 'pass' : 'primary';
}

/** Inline scrubbable number bound to a numeric param (range + format from the model). */
export const Scrub: React.FC<{ p: string; tone?: Tone }> = ({ p, tone }) => {
  const store = useLessonStore();
  const def = store.model.params[p];
  const value = useParam<number>(p);
  if (!def || isBoolParam(def)) throw new Error(`<Scrub p="${p}"> needs a numeric param.`);
  return (
    <ScrubNumber
      value={value}
      min={def.min}
      max={def.max}
      step={def.step}
      decimals={def.decimals ?? 0}
      prefix={def.prefix}
      suffix={def.suffix}
      label={def.label}
      accent={scrubAccent(tone ?? def.tone)}
      onChange={(v) => store.setParam(p, v)}
    />
  );
};

/** Inline two-state interactive switch bound to a boolean param. */
export const Toggle: React.FC<{ p: string; tone?: Tone }> = ({ p, tone }) => {
  const store = useLessonStore();
  const def = store.model.params[p];
  const on = useParam<boolean>(p);
  if (!def || !isBoolParam(def)) throw new Error(`<Toggle p="${p}"> needs a boolean param.`);
  const color = toneVar(tone ?? def.tone ?? 'accent');
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={def.label}
      title={`Click to toggle: ${def.label}`}
      onClick={() => store.setParam(p, !on)}
      style={{
        color,
        borderColor: `color-mix(in srgb, ${color} 50%, var(--border-strong))`,
        backgroundColor: `color-mix(in srgb, ${color} ${on ? 16 : 8}%, var(--surface))`,
      }}
      className="learn-focus inline-flex items-center gap-1.5 min-h-[28px] px-2 mx-[2px] rounded-md border font-semibold text-[0.92em] cursor-pointer align-baseline transition-all hover:brightness-105"
    >
      <span
        aria-hidden="true"
        className="w-2 h-2 rounded-full transition-opacity"
        style={{ backgroundColor: color, opacity: on ? 1 : 0.35 }}
      />
      <span>{on ? def.on : def.off}</span>
    </button>
  );
};

export const proseElements = {
  p: (props: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p className="text-[16.5px] leading-[1.74] text-[var(--fg)]/90 mb-4" {...props} />
  ),
  strong: (props: React.HTMLAttributes<HTMLElement>) => (
    <strong className="font-semibold text-[var(--fg)]" {...props} />
  ),
  em: (props: React.HTMLAttributes<HTMLElement>) => <em className="italic" {...props} />,
  h2: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2
      className="font-serif-editorial text-[1.45rem] font-medium tracking-[-0.015em] text-[var(--fg)] mt-12 mb-3.5"
      {...props}
    />
  ),
  h3: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3 className="font-serif-editorial text-[1.18rem] font-medium text-[var(--fg)] mt-8 mb-2.5" {...props} />
  ),
  ul: (props: React.HTMLAttributes<HTMLUListElement>) => (
    <ul className="list-disc pl-5 space-y-2 mb-5 text-[16px] leading-[1.7] text-[var(--fg)]/90" {...props} />
  ),
  ol: (props: React.HTMLAttributes<HTMLOListElement>) => (
    <ol className="list-decimal pl-5 space-y-2 mb-5 text-[16px] leading-[1.7] text-[var(--fg)]/90" {...props} />
  ),
  li: (props: React.HTMLAttributes<HTMLLIElement>) => <li className="pl-1" {...props} />,
};
