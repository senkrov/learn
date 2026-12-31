import React, { useId, useState } from 'react';
import { useProgress } from '../lib/progressContext';
import type { ExplainStyle } from '../types/curriculum';

export const EXPLAIN_STYLE_ORDER: readonly ExplainStyle[] = ['standard', 'simpler', 'game', 'reallife'];

export const EXPLAIN_STYLE_LABELS: Record<ExplainStyle, string> = {
  standard: 'Standard',
  simpler: 'Simpler',
  game: 'Game world',
  reallife: 'Real life',
};

interface VariantProps {
  children: React.ReactNode;
}

type VariantComponent = React.FC<VariantProps> & { explainStyle: ExplainStyle };

function makeVariant(style: ExplainStyle): VariantComponent {
  const Variant: React.FC<VariantProps> = ({ children }) => <>{children}</>;
  return Object.assign(Variant, { explainStyle: style });
}

/** The original explanation, exactly as written. */
export const Standard = makeVariant('standard');
/** Shorter, plainer words — aimed at a curious 10-year-old, never babyish. */
export const Simpler = makeVariant('simpler');
/** The same idea explained through a video game example. */
export const GameWorld = makeVariant('game');
/** The same idea explained through an everyday real-life situation. */
export const RealLife = makeVariant('reallife');

function variantStyleOf(child: React.ReactNode): ExplainStyle | null {
  if (!React.isValidElement(child)) return null;
  const type = child.type as Partial<VariantComponent> | string;
  if (typeof type === 'string') return null;
  return type.explainStyle ?? null;
}

function collectVariants(children: React.ReactNode): Partial<Record<ExplainStyle, React.ReactNode>> {
  const out: Partial<Record<ExplainStyle, React.ReactNode>> = {};
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const style = variantStyleOf(child);
    if (style) {
      out[style] = (child.props as VariantProps).children;
    } else if (child.type === React.Fragment) {
      Object.assign(out, collectVariants((child.props as { children?: React.ReactNode }).children));
    }
  });
  return out;
}

export interface ExplainProps {
  children: React.ReactNode;
}

/**
 * "Explain it another way": pre-written variants of one explanation.
 *
 * <Explain>
 *   <Standard>…</Standard>
 *   <Simpler>…</Simpler>
 *   <GameWorld>…</GameWorld>
 *   <RealLife>…</RealLife>   (optional)
 * </Explain>
 *
 * Options without a written variant are hidden. With fewer than two variants,
 * the switcher is hidden and the content renders as-is.
 * The learner's preferred style is the default; switching one block only changes
 * that block (and saves the new preference for blocks not switched individually).
 * Switching only swaps which text is shown — XP and step state are untouched.
 */
export const Explain: React.FC<ExplainProps> = ({ children }) => {
  const { activeLearner, setExplainStyle } = useProgress();
  const [localChoice, setLocalChoice] = useState<ExplainStyle | null>(null);
  const groupId = useId();

  const variants = collectVariants(children);
  const available = EXPLAIN_STYLE_ORDER.filter((style) => variants[style] !== undefined);

  if (available.length === 0) {
    return <>{children}</>;
  }

  const preferred = activeLearner.explainStyle ?? 'standard';
  const wanted = localChoice ?? preferred;
  const shown: ExplainStyle = available.includes(wanted)
    ? wanted
    : available.includes('standard')
      ? 'standard'
      : available[0];

  return (
    <div className="my-2">
      {available.length > 1 ? (
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span id={`${groupId}-label`} className="text-[13px] text-[var(--muted)]">
            Explain it:
          </span>
          <div
            role="radiogroup"
            aria-labelledby={`${groupId}-label`}
            className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] p-0.5"
          >
            {available.map((style) => {
              const active = style === shown;
              return (
                <button
                  key={style}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setLocalChoice(style);
                    setExplainStyle(style);
                  }}
                  className={`learn-focus min-h-[32px] px-3 rounded-full text-[13px] cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--accent-active-soft)] text-[var(--accent-active)] font-medium'
                      : 'text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  {EXPLAIN_STYLE_LABELS[style]}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      <div>{variants[shown]}</div>
    </div>
  );
};
