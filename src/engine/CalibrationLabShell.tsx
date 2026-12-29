import React from 'react';
import { ArrowLeft, ArrowRight, Check, Moon, Sun } from 'lucide-react';
import type { DomainMeta, Lesson } from '../types/curriculum';
import { useProgress } from '../lib/progressContext';

export interface CalibrationLabShellProps {
  lesson: Lesson;
  domain: DomainMeta;
  nextLesson?: Lesson;
  progress: number;
  predictEarned: boolean;
  missionEarned: boolean;
  onBack: () => void;
  onSelectLesson: (slug: string) => void;
  canvasSlot: React.ReactNode;
  canvasOverlay?: React.ReactNode;
  narrativeRef: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}

/**
 * Single-plane borderless simulation layout:
 * - Prose and `<canvas>` inhabit one shared `var(--bg)` surface with zero card boxes.
 * - Desktop (`>= 1024px`): Open left editorial column + unobstructed right 60fps `<canvas>`.
 * - Mobile (`< 1024px`): Sticky top `46dvh` `<canvas>` above open vertical prose.
 */
export const CalibrationLabShell: React.FC<CalibrationLabShellProps> = ({
  lesson,
  domain,
  nextLesson,
  progress,
  predictEarned,
  missionEarned,
  onBack,
  onSelectLesson,
  canvasSlot,
  canvasOverlay,
  narrativeRef,
  children,
}) => {
  const { resolvedTheme, toggleTheme } = useProgress();
  const clampedProgress = Math.max(0, Math.min(1, progress));

  return (
    <div
      className="min-h-dvh bg-[var(--bg)] text-[var(--fg)] relative"
      style={{
        ['--accent-active' as string]: `var(${domain.accentVar})`,
        ['--accent-active-soft' as string]: `var(${domain.accentSoftVar})`,
      }}
    >
      {/* Continuous 2px top reading hair-line */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-50 pointer-events-none bg-[var(--border)]/40"
      >
        <div
          className="h-full origin-left bg-[var(--accent-active)]"
          style={{
            transform: `scaleX(${clampedProgress.toFixed(4)})`,
            transition: 'transform 60ms linear',
          }}
        />
      </div>

      {/* Quiet 44px persistent bar */}
      <header className="fixed top-0 left-0 right-0 h-11 z-40 px-4 sm:px-6 flex items-center justify-between gap-3 bg-[var(--bg)]/90 backdrop-blur-md border-b border-[var(--border)]/65">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Learn"
            className="learn-focus inline-flex items-center gap-1.5 min-h-[40px] pr-2 text-[13px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span className="font-serif-editorial text-[16px] font-medium text-[var(--fg)]">
              Learn
            </span>
          </button>
          <span className="hidden sm:inline text-[var(--border-strong)]" aria-hidden="true">
            /
          </span>
          <span className="hidden sm:inline text-[12.5px] text-[var(--muted)] truncate">
            {lesson.title}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div
            className="inline-flex items-center gap-3 text-[11.5px] font-mono-tabular"
            aria-label="Lesson checkpoints"
          >
            <span
              className={`inline-flex items-center gap-1 transition-colors ${
                predictEarned ? 'text-[var(--status-pass)] font-medium' : 'text-[var(--muted)]'
              }`}
            >
              {predictEarned ? (
                <Check className="w-3.5 h-3.5" strokeWidth={2} />
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--border-strong)]" />
              )}
              <span>Estimate</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 transition-colors ${
                missionEarned ? 'text-[var(--status-pass)] font-medium' : 'text-[var(--muted)]'
              }`}
            >
              {missionEarned ? (
                <Check className="w-3.5 h-3.5" strokeWidth={2} />
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--border-strong)]" />
              )}
              <span>System</span>
            </span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="learn-focus inline-flex items-center justify-center w-9 h-9 rounded-md text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-3.5 h-3.5" strokeWidth={1.7} />
            ) : (
              <Moon className="w-3.5 h-3.5" strokeWidth={1.7} />
            )}
          </button>
        </div>
      </header>

      {/* Unified Borderless Plane */}
      <div className="relative pt-11">
        {/* Unobstructed 60fps Canvas Stage sharing var(--bg) */}
        <div className="sticky top-11 z-20 w-full h-[46dvh] min-h-[296px] lg:fixed lg:top-11 lg:left-[468px] xl:left-[500px] lg:right-0 lg:bottom-0 lg:w-auto lg:h-[calc(100dvh-44px)] bg-[var(--bg)] border-b border-[var(--border)]/65 lg:border-b-0">
          {canvasSlot}
          {canvasOverlay ? (
            <div className="pointer-events-none absolute inset-0">{canvasOverlay}</div>
          ) : null}
        </div>

        {/* Open Left Editorial Column */}
        <main
          ref={narrativeRef}
          className="relative z-10 w-full lg:w-[468px] xl:w-[500px] lg:min-h-[calc(100dvh-44px)] px-5 sm:px-8 lg:pl-10 lg:pr-7 pt-8 lg:pt-12 pb-24 lg:pb-32 bg-[var(--bg)]"
        >
          <div className="max-w-[54ch] mx-auto lg:mx-0">
            <header className="mb-12 pb-7 border-b border-[var(--border)]">
              <div className="text-[12.5px] text-[var(--accent-active)] font-medium mb-2">
                {domain.title}
              </div>
              <h1 className="font-serif-editorial text-[2rem] sm:text-[2.3rem] font-medium tracking-[-0.024em] leading-[1.12] text-[var(--fg)]">
                {lesson.title}
              </h1>
              <p className="mt-3.5 text-[15.5px] leading-[1.66] text-[var(--muted)]">
                {lesson.question}
              </p>
            </header>

            {children}

            <footer className="mt-14 pt-8 border-t border-[var(--border)] space-y-7">
              <blockquote className="pl-4 border-l-2 border-[var(--accent-active)] font-serif-editorial italic text-[1.14rem] leading-[1.6] text-[var(--fg)]/92">
                {lesson.pocketRule}
              </blockquote>

              {nextLesson ? (
                <button
                  type="button"
                  onClick={() => onSelectLesson(nextLesson.slug)}
                  className="learn-focus group w-full text-left py-3 border-t border-[var(--border)] transition-colors cursor-pointer flex items-center justify-between gap-4 min-h-[48px]"
                >
                  <div className="min-w-0">
                    <div className="text-[12px] text-[var(--muted)]">Up next</div>
                    <div className="font-serif-editorial text-[1.22rem] font-medium text-[var(--fg)] group-hover:text-[var(--accent-active)] transition-colors mt-0.5 truncate">
                      {nextLesson.title}
                    </div>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-[var(--muted)] group-hover:text-[var(--fg)] group-hover:translate-x-0.5 transition-all shrink-0"
                    strokeWidth={1.8}
                  />
                </button>
              ) : null}

              <button
                type="button"
                onClick={onBack}
                className="learn-focus inline-flex items-center gap-2 min-h-[44px] text-[13px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
                <span>All lessons</span>
              </button>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
};
