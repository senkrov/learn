import { ArrowRight, Check } from 'lucide-react';
import { getAllAvailableLessons, getDomainById, getLessonsForFilter } from '../../data/curriculum';
import { getLessonMastery } from '../../lib/progressStore';
import { useProgress } from '../../lib/progressContext';
import type { PillarId } from '../../types/curriculum';
import { LessonGlyph } from '../diagrams/LessonGlyph';

interface HomeLabsViewProps {
  activeFilter: PillarId;
  onSelectLesson: (slug: string) => void;
}

export function HomeLabsView({
  activeFilter,
  onSelectLesson,
}: HomeLabsViewProps) {
  const { activeLearner } = useProgress();
  const allLessons = getAllAvailableLessons();
  const visibleLessons = getLessonsForFilter(activeFilter);
  const activeDomain = activeFilter !== 'all' ? getDomainById(activeFilter) : null;

  let masteredCount = 0;
  for (const { lesson } of allLessons) {
    if (getLessonMastery(activeLearner, lesson).isComplete) {
      masteredCount += 1;
    }
  }

  return (
    <main className="w-full max-w-[820px] mx-auto px-5 sm:px-6 pt-12 sm:pt-16 pb-24">
      <header className="mb-10 sm:mb-14 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-[44ch]">
          <h1 className="font-serif-editorial text-[2.05rem] sm:text-[2.55rem] font-medium tracking-[-0.024em] leading-[1.13] text-[var(--fg)]">
            {activeDomain
              ? activeDomain.title
              : 'Quantitative intuition, tested against live systems.'}
          </h1>
          <p className="mt-3 text-[15.5px] leading-[1.66] text-[var(--muted)]">
            {activeDomain
              ? activeDomain.tagline
              : 'Interactive visual essays on probability, bottlenecks, exponential scale, and machine intelligence.'}
          </p>
        </div>

        {masteredCount > 0 ? (
          <div className="font-mono-tabular text-xs text-[var(--muted)] shrink-0">
            {`${masteredCount} of ${allLessons.length} completed`}
          </div>
        ) : null}
      </header>

      <section
        aria-label="Interactive lessons"
        className="border-t border-[var(--border)] divide-y divide-[var(--border)]"
      >
        {visibleLessons.map(({ domain, lesson }) => {
          const mastery = getLessonMastery(activeLearner, lesson);

          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => onSelectLesson(lesson.slug)}
              style={{
                ['--row-accent' as string]: `var(${domain.accentVar})`,
              }}
              className="learn-focus group w-full text-left py-7 sm:py-8 transition-colors cursor-pointer flex items-start justify-between gap-5"
            >
              <div className="flex items-start gap-4 sm:gap-6 min-w-0">
                <span className="font-mono-tabular text-xs text-[var(--muted)] pt-2 w-5 shrink-0">
                  {lesson.number}
                </span>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-[var(--muted)] mb-1.5">
                    <span className="text-[var(--row-accent)] font-medium">
                      {domain.title}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{`${lesson.estimatedMinutes} min`}</span>
                    {mastery.isComplete ? (
                      <span className="inline-flex items-center gap-1.5 text-[var(--status-pass)] font-medium">
                        <span aria-hidden="true" className="text-[var(--muted)]">
                          ·
                        </span>
                        <Check className="w-3.5 h-3.5" strokeWidth={2} />
                        <span>Completed</span>
                      </span>
                    ) : mastery.passed > 0 ? (
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[var(--fg)]/75">
                        <span aria-hidden="true" className="text-[var(--muted)]">
                          ·
                        </span>
                        <span>{`${mastery.passed}/${mastery.total}`}</span>
                      </span>
                    ) : null}
                  </div>

                  <h2 className="font-serif-editorial text-[1.45rem] sm:text-[1.62rem] font-medium tracking-[-0.018em] leading-[1.2] text-[var(--fg)] group-hover:text-[var(--row-accent)] transition-colors">
                    {lesson.title}
                  </h2>

                  <p className="mt-2 text-[15px] leading-[1.64] text-[var(--fg)]/86 max-w-[60ch]">
                    {lesson.question}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-1 shrink-0">
                <LessonGlyph glyphId={lesson.glyphId} className="hidden sm:flex" />
                <ArrowRight
                  className="w-4 h-4 text-[var(--muted)] group-hover:text-[var(--fg)] group-hover:translate-x-0.5 transition-all"
                  strokeWidth={1.7}
                />
              </div>
            </button>
          );
        })}
      </section>
    </main>
  );
}
