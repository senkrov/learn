import { useState } from 'react';
import { ArrowRight, BookOpen, Check, ChevronDown, Clock } from 'lucide-react';
import {
  COURSES,
  DOMAINS,
  getAllAvailableLessons,
  getDomainById,
  getLegacyLessons,
  getLessonsForFilter,
} from '../../data/curriculum';
import { getLessonMastery } from '../../lib/progressStore';
import { useProgress } from '../../lib/progressContext';
import type { PillarId } from '../../types/curriculum';
import { ReviewDeck } from './ReviewDeck';
import { NAV_ITEMS } from './TopBar';

interface HomeLabsViewProps {
  activeFilter: PillarId;
  onSelectPillar: (pillarId: PillarId) => void;
  onSelectLesson: (slug: string) => void;
}

/**
 * Home: structured Course > Unit > Lesson catalog led by Physics from First Principles,
 * with earlier micro-lessons tucked into a secondary archive so nothing is lost.
 */
export function HomeLabsView({ activeFilter, onSelectPillar, onSelectLesson }: HomeLabsViewProps) {
  const { activeLearner } = useProgress();
  const [showArchive, setShowArchive] = useState(false);

  const all = getAllAvailableLessons();
  const byId = new Map(all.map((ctx) => [ctx.lesson.id, ctx]));
  const legacyLessons = getLegacyLessons();

  const isLegacyFilter =
    activeFilter === 'health' || activeFilter === 'money' || activeFilter === 'time' || activeFilter === 'ai';

  if (isLegacyFilter) {
    const domain = getDomainById(activeFilter);
    const lessons = getLessonsForFilter(activeFilter);
    return (
      <main className="w-full max-w-[760px] mx-auto px-5 sm:px-6 pt-8 sm:pt-14 pb-24">
        <header className="mb-10">
          <div className="font-mono-tabular text-[12px] text-[var(--muted)] mb-2">Archived short lessons</div>
          <h1 className="font-serif-editorial text-[2.1rem] sm:text-[2.45rem] font-medium tracking-[-0.022em] leading-[1.13] text-[var(--fg)]">
            {domain.title}
          </h1>
          <p className="mt-3 max-w-[52ch] text-[16px] leading-[1.65] text-[var(--muted)]">{domain.tagline}</p>
        </header>

        <ul className="border-t border-[var(--border)] divide-y divide-[var(--border)]">
          {lessons.map(({ lesson }) => {
            const done = getLessonMastery(activeLearner, lesson).isComplete;
            return (
              <li key={lesson.id}>
                <button
                  type="button"
                  onClick={() => onSelectLesson(lesson.slug)}
                  className="learn-focus group w-full text-left py-4 px-2 -mx-2 rounded-lg hover:bg-[var(--surface-subtle)]/70 flex items-center justify-between gap-5 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-serif-editorial text-[1.22rem] font-medium leading-[1.25] text-[var(--fg)] group-hover:text-[var(--accent-active)] transition-colors">
                      {lesson.title}
                    </div>
                    <div className="mt-1 text-[14px] leading-[1.55] text-[var(--muted)]">{lesson.question}</div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {done ? (
                      <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--status-pass)]">
                        <Check className="w-3.5 h-3.5" strokeWidth={2} />
                        Done
                      </span>
                    ) : (
                      <span className="font-mono-tabular text-[12px] text-[var(--muted)]">{`${lesson.estimatedMinutes} min`}</span>
                    )}
                    <ArrowRight className="w-4 h-4 text-[var(--muted)] group-hover:text-[var(--fg)] group-hover:translate-x-0.5 transition-all" strokeWidth={1.7} />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </main>
    );
  }

  const visibleCourses =
    activeFilter === 'all' ? COURSES : COURSES.filter((c) => c.domainId === activeFilter);

  return (
    <main className="w-full max-w-[780px] mx-auto px-5 sm:px-6 pt-8 sm:pt-14 pb-24">
      <nav
        aria-label="Primary navigation"
        className="flex md:hidden items-center gap-5 mb-7 border-b border-[var(--border)]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = item.id === activeFilter;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPillar(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`learn-focus inline-flex items-center justify-center min-h-[42px] px-1 text-[13px] whitespace-nowrap transition-colors cursor-pointer relative ${
                isActive ? 'text-[var(--fg)] font-medium' : 'text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              <span>{item.label}</span>
              {isActive ? (
                <span aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[var(--fg)]" />
              ) : null}
            </button>
          );
        })}
      </nav>

      <header className="mb-10 sm:mb-12">
        <h1 className="font-serif-editorial text-[2.15rem] sm:text-[2.6rem] font-medium tracking-[-0.025em] leading-[1.12] text-[var(--fg)]">
          Learn real subjects from first principles.
        </h1>
        <p className="mt-3 max-w-[56ch] text-[16.5px] leading-[1.68] text-[var(--muted)]">
          Structured courses with live simulations you can play with and practice checks that show you how you're doing.
        </p>
      </header>

      {activeFilter === 'all' ? <ReviewDeck /> : null}

      {/* Featured Courses */}
      <div className="space-y-12">
        {visibleCourses.map((course) => {
          const domain = getDomainById(course.domainId);
          return (
            <section
              key={course.id}
              aria-labelledby={`course-${course.id}`}
              style={{
                ['--course-accent' as string]: `var(${domain.accentVar})`,
                ['--course-accent-soft' as string]: `var(${domain.accentSoftVar})`,
              }}
              className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden"
            >
              {/* Course Banner */}
              <div className="p-6 sm:p-7 border-b border-[var(--border)] bg-[var(--surface-subtle)]/45">
                <div className="flex flex-wrap items-center gap-2 mb-2.5">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-mono-tabular text-[11.5px] font-semibold"
                    style={{
                      color: 'var(--course-accent)',
                      backgroundColor: 'var(--course-accent-soft)',
                    }}
                  >
                    <BookOpen className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                    Course
                  </span>
                  <span className="text-[12.5px] text-[var(--muted)]">{course.audience}</span>
                </div>

                <h2
                  id={`course-${course.id}`}
                  className="font-serif-editorial text-[1.75rem] sm:text-[2rem] font-medium tracking-[-0.02em] leading-[1.15] text-[var(--fg)]"
                >
                  {course.title}
                </h2>
                <p className="mt-2.5 text-[15.5px] leading-[1.65] text-[var(--muted)] max-w-[60ch]">
                  {course.description}
                </p>
              </div>

              {/* Units inside course */}
              <div className="divide-y divide-[var(--border)]">
                {course.units.map((unit) => {
                  const unitLessons = unit.lessonIds
                    .map((id) => byId.get(id))
                    .filter((x): x is NonNullable<typeof x> => Boolean(x));

                  return (
                    <div key={unit.id} className="p-6 sm:p-7">
                      <div className="mb-4">
                        <div className="font-mono-tabular text-[12px] font-semibold text-[var(--course-accent)]">
                          {`Unit ${unit.number}`}
                        </div>
                        <h3 className="font-serif-editorial text-[1.32rem] font-medium text-[var(--fg)] mt-0.5">
                          {unit.title}
                        </h3>
                        <p className="text-[14.5px] text-[var(--muted)] mt-1">{unit.summary}</p>
                      </div>

                      {/* Available Interactive Lessons */}
                      {unitLessons.length > 0 ? (
                        <ul className="space-y-3">
                          {unitLessons.map(({ lesson }) => {
                            const mastery = getLessonMastery(activeLearner, lesson);
                            return (
                              <li key={lesson.id}>
                                <button
                                  type="button"
                                  onClick={() => onSelectLesson(lesson.slug)}
                                  className="learn-focus group w-full text-left rounded-xl border border-[var(--border-strong)] bg-[var(--bg)]/60 hover:bg-[var(--bg)] hover:border-[var(--course-accent)] p-4 sm:p-5 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 font-mono-tabular text-[12px] text-[var(--muted)] mb-1">
                                      <span className="font-semibold text-[var(--course-accent)]">
                                        {`Lesson ${lesson.number}`}
                                      </span>
                                      <span>·</span>
                                      <span className="inline-flex items-center gap-1">
                                        <Clock className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
                                        {`${lesson.estimatedMinutes} min`}
                                      </span>
                                      {mastery.isComplete ? (
                                        <>
                                          <span>·</span>
                                          <span className="inline-flex items-center gap-1 font-medium text-[var(--status-pass)]">
                                            <Check className="w-3.5 h-3.5" strokeWidth={2.3} />
                                            Completed
                                          </span>
                                        </>
                                      ) : null}
                                    </div>
                                    <div className="font-serif-editorial text-[1.28rem] sm:text-[1.36rem] font-medium leading-[1.22] text-[var(--fg)] group-hover:text-[var(--course-accent)] transition-colors">
                                      {lesson.title}
                                    </div>
                                    <p className="mt-1.5 text-[14.5px] leading-[1.58] text-[var(--muted)]">
                                      {lesson.question}
                                    </p>
                                  </div>

                                  <span
                                    className="inline-flex items-center justify-center gap-1.5 shrink-0 min-h-[40px] px-4 rounded-lg text-[13.5px] font-semibold transition-transform group-hover:translate-x-0.5"
                                    style={{
                                      backgroundColor: 'var(--course-accent)',
                                      color: 'var(--bg)',
                                    }}
                                  >
                                    <span>{mastery.isComplete ? 'Review lesson' : 'Start lesson'}</span>
                                    <ArrowRight className="w-4 h-4" strokeWidth={2} />
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      ) : null}

                      {/* Upcoming non-interactive roadmap items */}
                      {unit.upcoming && unit.upcoming.length > 0 ? (
                        <div className={unitLessons.length > 0 ? 'mt-4 pt-4 border-t border-[var(--border)]' : ''}>
                          <div className="font-mono-tabular text-[11px] text-[var(--muted)] mb-2">
                            Planned next in Unit {unit.number}
                          </div>
                          <ul className="space-y-2">
                            {unit.upcoming.map((item) => (
                              <li
                                key={item.number}
                                className="flex items-baseline gap-3 text-[14px] text-[var(--muted)]/85 select-none"
                              >
                                <span className="font-mono-tabular text-[12px] shrink-0">{item.number}</span>
                                <span>
                                  <span className="font-medium text-[var(--fg)]/65">{item.title}</span>
                                  {' — '}
                                  {item.summary}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Secondary archive of earlier 2-minute micro-lessons */}
      {activeFilter === 'all' && legacyLessons.length > 0 ? (
        <section aria-label="Earlier short lessons" className="mt-14 pt-8 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={() => setShowArchive((v) => !v)}
            aria-expanded={showArchive}
            className="learn-focus inline-flex items-center gap-2 text-[14px] font-medium text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer transition-colors"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform ${showArchive ? 'rotate-180' : ''}`}
              strokeWidth={1.8}
            />
            <span>{`Earlier archive: ${legacyLessons.length} short everyday-decision lessons`}</span>
          </button>

          {showArchive ? (
            <div className="mt-6 space-y-8">
              {DOMAINS.filter((d) => d.id !== 'physics').map((domain) => {
                const items = legacyLessons.filter((ctx) => ctx.domain.id === domain.id);
                if (items.length === 0) return null;
                return (
                  <div key={domain.id}>
                    <h3 className="font-serif-editorial text-[1.15rem] font-medium text-[var(--fg)]/85 mb-2">
                      {domain.title}
                    </h3>
                    <ul className="border-t border-[var(--border)] divide-y divide-[var(--border)]">
                      {items.map(({ lesson }) => (
                        <li key={lesson.id}>
                          <button
                            type="button"
                            onClick={() => onSelectLesson(lesson.slug)}
                            className="learn-focus group w-full text-left py-3 px-2 -mx-2 rounded-lg hover:bg-[var(--surface-subtle)]/70 flex items-center justify-between gap-4 cursor-pointer transition-colors"
                          >
                            <span className="text-[15px] text-[var(--fg)]/85 group-hover:text-[var(--fg)]">
                              {lesson.title}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-[var(--muted)] group-hover:text-[var(--fg)] shrink-0" strokeWidth={1.7} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}
