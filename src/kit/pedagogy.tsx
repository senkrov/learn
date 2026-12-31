import React, { useEffect, useRef, useState } from 'react';
import { clamp } from '../engine/spring';
import { useProgress } from '../lib/progressContext';
import { hashString, mulberry32, reviewCardKey } from '../lib/review';
import { fmt, type FormatOptions, type RecallItem, type RecallPrompt } from './model';
import { useRuntime } from './runtime';
import { useLessonStore } from './store';

/* ------------------------------------------------------------------------ */
/* Predict — blind estimate committed before the mechanism is revealed       */
/* ------------------------------------------------------------------------ */

export interface PredictProps extends FormatOptions {
  /** Checkpoint id (must match a `predict` checkpoint in the curriculum). */
  id: string;
  /** True value, computed from the model in the MDX file. */
  answer: number;
  min: number;
  max: number;
  step?: number;
  initial: number;
  /** Accessible name of the estimate scale. */
  label: string;
  /** Explanation revealed after committing. */
  children?: React.ReactNode;
}

export const Predict: React.FC<PredictProps> = ({ id, answer, min, max, step = 1, initial, label, children, ...fmtOpts }) => {
  const rt = useRuntime();
  const store = useLessonStore();
  const { activeLearner, recordEstimate } = useProgress();
  const saved = activeLearner.calibration?.[id];
  const committed = Boolean(saved) || Boolean(activeLearner.checkpointAnswers[id]?.passed);
  const [estimate, setEstimate] = useState<number>(saved?.estimate ?? initial);
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (saved) store.setEstimate(id, saved.estimate);
  }, [id, saved, store]);

  const q = (v: number) => Number(clamp(Math.round(v / step) * step, min, max).toFixed(6));
  const t = (v: number) => (clamp(v, min, max) - min) / (max - min);
  const f = (v: number) => {
    const suffix = fmtOpts.suffix && v === 1 ? fmtOpts.suffix.replace(/(\w)s\s*$/, '$1') : fmtOpts.suffix;
    return fmt(v, { d: fmtOpts.d ?? 0, prefix: fmtOpts.prefix, suffix });
  };

  const setFromPointer = (clientX: number) => {
    const el = trackRef.current;
    if (!el || committed) return;
    const r = el.getBoundingClientRect();
    setEstimate(q(min + ((clientX - r.left) / r.width) * (max - min)));
  };

  const commit = () => {
    store.setEstimate(id, estimate);
    recordEstimate(
      rt.lesson,
      id,
      estimate,
      answer,
      rt.model.recall.map((p) => reviewCardKey(rt.labId, p.id))
    );
  };

  const shown = saved?.estimate ?? estimate;

  return (
    <div className="my-6">
      <div
        ref={trackRef}
        role="slider"
        tabIndex={committed ? -1 : 0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={shown}
        aria-valuetext={f(shown)}
        aria-readonly={committed}
        className="learn-focus relative h-[64px] select-none touch-none"
        style={{ cursor: committed ? 'default' : 'ew-resize' }}
        onPointerDown={(e) => {
          if (committed) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          setFromPointer(e.clientX);
        }}
        onPointerMove={(e) => dragging && setFromPointer(e.clientX)}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onKeyDown={(e) => {
          if (committed) return;
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setEstimate((v) => q(v + step));
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setEstimate((v) => q(v - step));
          else if (e.key === 'Enter') commit();
          else return;
          e.preventDefault();
        }}
      >
        <div className="absolute left-0 right-0 top-[34px] h-[2px] bg-[var(--border-strong)] rounded" />
        <div className="absolute left-0 top-[46px] font-mono-tabular text-[11px] text-[var(--muted)]">{fmt(min, { prefix: fmtOpts.prefix, suffix: fmtOpts.suffix })}</div>
        <div className="absolute right-0 top-[46px] font-mono-tabular text-[11px] text-[var(--muted)]">{fmt(max, { prefix: fmtOpts.prefix, suffix: fmtOpts.suffix })}</div>

        {committed ? (
          <>
            <div
              className="absolute top-[34px] h-[2px] bg-[var(--status-warn)]/60"
              style={{ left: `${Math.min(t(shown), t(answer)) * 100}%`, width: `${Math.abs(t(shown) - t(answer)) * 100}%` }}
            />
            <Marker at={t(shown)} hollow text={f(shown)} />
            <Marker at={t(answer)} color="var(--status-pass)" text={f(answer)} below />
          </>
        ) : (
          <Marker at={t(estimate)} color="var(--accent-active)" text={f(estimate)} big={dragging} />
        )}
      </div>

      {!committed ? (
        <button
          type="button"
          onClick={commit}
          className="learn-focus mt-1 inline-flex items-center min-h-[44px] text-[14px] font-medium text-[var(--accent-active)] underline underline-offset-4 cursor-pointer"
        >
          Lock in {f(estimate)}
        </button>
      ) : (
        <div className="mt-2 pl-3.5 border-l-2 border-[var(--status-pass)]">
          <div className="font-mono-tabular text-[12.5px] font-semibold text-[var(--status-pass)] mb-1">
            {`Estimate ${f(shown)}  ·  Actual ${f(answer)}`}
          </div>
          <div className="[&_p]:text-[14.5px] [&_p]:leading-[1.66] [&_p]:mb-2">{children}</div>
        </div>
      )}
    </div>
  );
};

const Marker: React.FC<{ at: number; text: string; color?: string; hollow?: boolean; below?: boolean; big?: boolean }> = ({
  at,
  text,
  color = 'var(--fg)',
  hollow,
  below,
  big,
}) => (
  <div className="absolute top-0 bottom-0 pointer-events-none" style={{ left: `${at * 100}%`, transition: 'left 60ms linear' }}>
    <span
      className="absolute -translate-x-1/2 rounded-full"
      style={{
        top: big ? 26 : 28,
        width: big ? 18 : 14,
        height: big ? 18 : 14,
        backgroundColor: hollow ? 'var(--bg)' : color,
        border: hollow ? `1.5px dashed ${color}` : '2px solid var(--bg)',
        transition: 'all 120ms',
      }}
    />
    <span
      className="absolute font-mono-tabular text-[12px] font-semibold whitespace-nowrap"
      style={{
        top: below ? 46 : 6,
        color: hollow ? 'var(--muted)' : color,
        // Keep labels inside the track near the ends instead of clipping/colliding.
        transform: `translateX(${at < 0.08 ? '0%' : at > 0.92 ? '-100%' : '-50%'})`,
        backgroundColor: 'var(--bg)',
        padding: '0 3px',
      }}
    >
      {text}
    </span>
  </div>
);

/* ------------------------------------------------------------------------ */
/* Recall — spaced retrieval with fresh numbers from the model               */
/* ------------------------------------------------------------------------ */

export function makeRecallItem(prompt: RecallPrompt, cardKey: string, seen: number): RecallItem {
  return prompt.make(mulberry32(hashString(`${cardKey}#${seen}`)));
}

export function isRecallCorrect(item: RecallItem, raw: string): boolean | null {
  const cleaned = raw.replace(/[,%$×x\s]/gi, '');
  if (!cleaned) return null;
  const v = Number(cleaned);
  if (!Number.isFinite(v)) return null;
  return Math.abs(v - item.answer) <= item.tolerance;
}

export interface RecallCardProps {
  cardKey: string;
  item: RecallItem;
  onAnswered?: (correct: boolean) => void;
  onNext?: () => void;
  nextLabel?: string;
}

export const RecallCard: React.FC<RecallCardProps> = ({ cardKey, item, onAnswered, onNext, nextLabel = 'Next' }) => {
  const { answerReview } = useProgress();
  const [raw, setRaw] = useState('');
  const [result, setResult] = useState<boolean | null>(null);
  const inputId = `recall-${cardKey.replace(/[^a-z0-9]/gi, '-')}`;

  const check = () => {
    const ok = isRecallCorrect(item, raw);
    if (ok === null) return;
    setResult(ok);
    answerReview(cardKey, ok);
    onAnswered?.(ok);
  };

  const ans = fmt(item.answer, { d: item.decimals ?? 0, prefix: item.prefix, suffix: item.suffix });

  return (
    <div className="my-4">
      <label htmlFor={inputId} className="block text-[15px] leading-[1.68] text-[var(--fg)]/92 mb-3">
        {item.prompt}
      </label>
      <form
        className="flex items-center gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (result === null) check();
          else onNext?.();
        }}
      >
        <span className="inline-flex items-baseline gap-1 border-b-[1.5px] border-[var(--accent-active)] font-mono-tabular text-[15px]">
          {item.prefix ? <span className="text-[var(--muted)]">{item.prefix}</span> : null}
          <input
            id={inputId}
            inputMode="decimal"
            autoComplete="off"
            value={raw}
            disabled={result !== null}
            onChange={(e) => setRaw(e.target.value)}
            className="learn-focus w-[6.5rem] bg-transparent py-1.5 text-[var(--fg)] outline-none tabular-nums"
          />
          {item.suffix ? <span className="text-[var(--muted)]">{item.suffix.trim()}</span> : null}
        </span>
        {result === null ? (
          <button type="submit" className="learn-focus min-h-[44px] px-1 text-[14px] font-medium text-[var(--accent-active)] underline underline-offset-4 cursor-pointer">
            Check
          </button>
        ) : onNext ? (
          <button type="submit" className="learn-focus min-h-[44px] px-1 text-[14px] font-medium text-[var(--accent-active)] underline underline-offset-4 cursor-pointer">
            {nextLabel}
          </button>
        ) : null}
      </form>
      {result !== null ? (
        <div className={`mt-3 pl-3.5 border-l-2 ${result ? 'border-[var(--status-pass)]' : 'border-[var(--status-warn)]'}`}>
          <div className={`font-mono-tabular text-[12.5px] font-semibold mb-1 ${result ? 'text-[var(--status-pass)]' : 'text-[var(--status-warn)]'}`}>
            {result ? `Right · ${ans}` : `Answer · ${ans}`}
          </div>
          <p className="text-[14px] leading-[1.62] text-[var(--fg)]/88">{item.explain}</p>
        </div>
      ) : null}
    </div>
  );
};
