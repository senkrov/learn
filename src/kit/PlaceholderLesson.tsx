import React, { useEffect } from 'react';
import { useProgress } from '../lib/progressContext';
import { ArrowLeft, ArrowRight, Check, Eye, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { CourseMeta, DomainMeta, Lesson } from '../types/curriculum';
import { KeyIdea, LessonObjectives, Section, WorkedExample } from './course';
import { FocusModeProvider } from './focusMode';
import { Explain, GameWorld, Simpler, Standard, Visual } from './explain';
import { Animated, useAnimatedFrame } from './animated';
import { easeInOut } from './animatedTimeline';


/** Simple placeholder animation: a dot moves along a track, one beat per style. */
function PlaceholderVisualScene({ tint }: { tint: string }) {
  const { beat, progress } = useAnimatedFrame();
  const x = 60 + easeInOut(progress) * (beat === 0 ? 240 : 500);
  return (
    <svg viewBox="0 0 640 120" className="block h-auto w-full" aria-hidden="true">
      <line x1={40} y1={80} x2={600} y2={80} stroke="var(--border-strong)" strokeWidth={2.5} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={60 + i * 250} cy={80} r={4} fill="var(--muted)" opacity={0.6} />
      ))}
      <circle cx={x} cy={80} r={12} fill={tint} />
    </svg>
  );
}

function PlaceholderVisual({ style }: { style: 'standard' | 'simpler' | 'game' }) {
  const beats =
    style === 'simpler'
      ? [{ caption: 'Lorem ipsum: a short, simple placeholder beat.', durationMs: 2400 }]
      : style === 'game'
        ? [
            { caption: 'Lorem ipsum: placeholder game-world beat one.', durationMs: 2600 },
            { caption: 'Lorem ipsum: placeholder game-world beat two.', durationMs: 2600 },
          ]
        : [
            { caption: 'Lorem ipsum: placeholder standard beat one.', durationMs: 2600 },
            { caption: 'Lorem ipsum: placeholder standard beat two.', durationMs: 2600 },
            { caption: 'Lorem ipsum: placeholder standard beat three.', durationMs: 2600 },
          ];
  const tint = style === 'game' ? 'var(--diagram-secondary)' : 'var(--accent-active)';
  return (
    <Animated beats={beats} label="Placeholder animation">
      <PlaceholderVisualScene tint={tint} />
    </Animated>
  );
}

interface PlaceholderLessonPageProps {
  lesson: Lesson;
  course: CourseMeta;
  domain: DomainMeta;
  nextLesson?: Lesson;
  onBackToCourse: () => void;
  onSelectLesson: (slug: string) => void;
}

/**
 * Structured placeholder lesson rendered in the exact Lesson 1.1 template layout
 * (Objectives -> Sections -> Key Idea -> Interactive Lab placeholder -> Worked Example -> Practice Checks)
 * so every lesson in the 4-course catalog is browsable and ready to be authored.
 */
export const PlaceholderLessonPage: React.FC<PlaceholderLessonPageProps> = ({
  lesson,
  course,
  nextLesson,
  onBackToCourse,
  onSelectLesson,
}) => {
  const { activeLearner, markLessonVisited, togglePreviewedLesson } = useProgress();
  const isPreviewed = Boolean(activeLearner.previewedLessons?.[lesson.id]);
  useEffect(() => {
    markLessonVisited(lesson.id);
  }, [lesson.id, markLessonVisited]);
  return (
  <div className="flex-1 bg-[var(--bg)] text-[var(--fg)]">
    <main className="max-w-[700px] mx-auto px-5 sm:px-6 pt-12 sm:pt-20 pb-24">
      <div className="text-[14px] text-[var(--muted)]">
        <button
          type="button"
          onClick={onBackToCourse}
          className="learn-focus font-medium text-[var(--accent-active)] hover:underline underline-offset-4 cursor-pointer"
        >
          {course.title}
        </button>
        <span className="mx-2" aria-hidden="true">·</span>
        <span>{`Lesson ${lesson.number}`}</span>
      </div>

      <h1 className="mt-4 font-serif-editorial text-[2.7rem] sm:text-[3.6rem] font-medium tracking-[-0.03em] leading-[1.04]">
        {lesson.title}
      </h1>
      <p className="mt-5 text-[18px] sm:text-[19px] leading-[1.6] text-[var(--muted)]">{lesson.question}</p>
{/* Unmistakable Coming Soon / Placeholder Banner */}
      <div
        role="status"
        className="mt-8 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)]/75 px-4 py-3.5 flex items-start gap-3"
      >
        <Sparkles className="w-4 h-4 text-[var(--accent-active)] mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
        <div className="text-[14px] leading-[1.55] text-[var(--fg)]/88">
          <span className="font-semibold text-[var(--fg)]">Coming soon — placeholder preview.</span>{' '}
          This lesson is outlined in our standard template so you can see the course structure. Real plain-language teaching, a live simulation, and interactive checks will fill these sections next.
        </div>
      </div>

      <FocusModeProvider lesson={lesson}>
      <LessonObjectives
        items={lesson.learningObjectives}
        prerequisites="Plain everyday curiosity — no prior formulas required."
      />

      <Section title="1. Core idea in everyday terms">
        <Explain>
          <Standard>
            <Visual><PlaceholderVisual style="standard" /></Visual>
            <p className="text-[16.5px] leading-[1.74] text-[var(--fg)]/88 mb-4">
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
            </p>
            <p className="text-[16.5px] leading-[1.74] text-[var(--fg)]/88 mb-4">
              Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
            </p>
          </Standard>
          <Simpler>
            <Visual><PlaceholderVisual style="simpler" /></Visual>
            <p className="text-[16.5px] leading-[1.74] text-[var(--fg)]/88 mb-4">
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Shorter, plainer placeholder explanation.
            </p>
          </Simpler>
          <GameWorld>
            <Visual><PlaceholderVisual style="game" /></Visual>
            <p className="text-[16.5px] leading-[1.74] text-[var(--fg)]/88 mb-4">
              Lorem ipsum dolor sit amet — placeholder explanation told through a video game example.
            </p>
          </GameWorld>
        </Explain>

        <KeyIdea title="Key takeaway (draft)">
          <p>{lesson.pocketRule}</p>
        </KeyIdea>
      </Section>

      <Section title="2. Interactive lab (coming soon)">
        <p className="text-[16.5px] leading-[1.74] text-[var(--fg)]/88 mb-4">
          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer nec odio. Praesent libero. Sed cursus ante dapibus diam.
        </p>

        <div className="my-6 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-6 sm:p-8 text-center">
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono-tabular text-[11.5px] font-semibold mb-3"
            style={{
              color: 'var(--accent-active)',
              backgroundColor: 'var(--accent-active-soft)',
            }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
            Interactive simulation placeholder
          </div>
          <p className="font-serif-editorial text-[1.2rem] font-medium text-[var(--fg)]">
            Live hands-on sandbox for “{lesson.title}”
          </p>
          <p className="mt-1.5 text-[14px] text-[var(--muted)] max-w-[46ch] mx-auto">
            Will feature direct sliders, presets, and real-time visual feedback tied directly to everyday examples.
          </p>
        </div>
      </Section>

      <Section title="3. Real-world example">
        <WorkedExample
          title={`Applying ${lesson.title} to a real decision`}
          problem="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vestibulum lacinia arcu eget nulla. Class aptent taciti sociosqu ad litora torquent per conubia nostra."
        >
          <p>
            <strong>Step 1 — Break it down:</strong> Curabitur sodales ligula in libero. Sed dignissim lacinia nunc. Curabitur tortor.
          </p>
          <p>
            <strong>Step 2 — Check the result:</strong> Pellentesque nibh. Aenean quam. In scelerisque sem at dolor. Maecenas mattis.
          </p>
        </WorkedExample>
      </Section>

      <Section title="4. Check your understanding (coming soon)">
        <div className="space-y-4">
          {lesson.checkpoints.map((cp, idx) => (
            <div
              key={cp.id}
              className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/65 p-5"
            >
              <div className="font-mono-tabular text-[11.5px] font-semibold text-[var(--muted)] mb-1.5">
                {`Practice check ${idx + 1} · Coming soon`}
              </div>
              <p className="text-[15.5px] font-medium text-[var(--fg)]/85 mb-2">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit — interactive question placeholder?
              </p>
              <p className="text-[13.5px] text-[var(--muted)] m-0">
                Multiple-choice or quick numeric check with instant feedback and plain-English explanation.
              </p>
            </div>
          ))}
        </div>
      </Section>

      </FocusModeProvider>

      <div className="mt-10 pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[14px] font-medium text-[var(--fg)]">
            {isPreviewed ? 'Marked as previewed' : 'Just browsing this preview?'}
          </div>
          <div className="text-[13px] text-[var(--muted)]">
            Previewing a coming-soon lesson saves your place here. Experience Points unlock once the full lesson is live.
          </div>
        </div>
        <button
          type="button"
          onClick={() => togglePreviewedLesson(lesson.id)}
          className={`learn-focus inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full border text-[13.5px] font-medium cursor-pointer transition-colors ${
            isPreviewed
              ? 'border-[var(--status-pass)]/40 bg-[var(--status-pass-soft)] text-[var(--status-pass)]'
              : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)]/85 hover:border-[var(--fg)]/35'
          }`}
        >
          {isPreviewed ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={2.4} aria-hidden="true" />
              Previewed
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
              Mark as previewed
            </>
          )}
        </button>
      </div>

      <footer className="mt-10 pt-6 border-t border-[var(--border)] flex flex-col gap-3">
        {nextLesson ? (
          <button
            type="button"
            onClick={() => onSelectLesson(nextLesson.slug)}
            className="learn-focus group w-full text-left py-3 px-3 -mx-3 rounded-xl hover:bg-[var(--surface-subtle)]/70 flex items-center justify-between gap-4 min-h-[52px] cursor-pointer transition-colors"
          >
            <div className="min-w-0">
              <div className="font-mono-tabular text-[12px] text-[var(--muted)]">
                {`Up next in ${course.title} · Lesson ${nextLesson.number}`}
              </div>
              <div className="font-serif-editorial text-[1.2rem] font-medium group-hover:text-[var(--accent-active)] transition-colors truncate">
                {nextLesson.title}
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[var(--muted)] group-hover:text-[var(--fg)] shrink-0" strokeWidth={1.8} />
          </button>
        ) : null}

        <button
          type="button"
          onClick={onBackToCourse}
          className="learn-focus self-start inline-flex items-center gap-2 min-h-[42px] text-[13.5px] font-medium text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
          <span>{`Back to ${course.title} course`}</span>
        </button>
      </footer>
    </main>
  </div>
  );
};
