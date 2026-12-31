import { ArrowLeft, ArrowRight, Check, Clock, Play, Sparkles } from 'lucide-react';
import { getAllAvailableLessons, getCourseById, getDomainById } from '../../data/curriculum';
import { getLessonMastery } from '../../lib/progressStore';
import { useProgress } from '../../lib/progressContext';
import type { CourseId } from '../../types/curriculum';

interface CourseViewProps {
  courseId: CourseId;
  onBackHome: () => void;
  onSelectLesson: (slug: string) => void;
}

/**
 * Course page with a visual Unit Map / learning path connecting units and lessons.
 */
export function CourseView({ courseId, onBackHome, onSelectLesson }: CourseViewProps) {
  const { activeLearner } = useProgress();
  const course = getCourseById(courseId);
  const domain = getDomainById(courseId);
  const allById = new Map(getAllAvailableLessons().map((ctx) => [ctx.lesson.id, ctx]));

  const courseLessons = course.units.flatMap((u) =>
    u.lessonIds.map((id) => allById.get(id)).filter((x): x is NonNullable<typeof x> => Boolean(x))
  );
  const liveCount = courseLessons.filter((ctx) => ctx.lesson.status === 'live').length;
  const completedLive = courseLessons.filter(
    (ctx) => ctx.lesson.status === 'live' && getLessonMastery(activeLearner, ctx.lesson).isComplete
  ).length;

  return (
    <main
      className="w-full max-w-[820px] mx-auto px-5 sm:px-6 pt-8 sm:pt-14 pb-24"
      style={{
        ['--course-accent' as string]: `var(${domain.accentVar})`,
        ['--course-accent-soft' as string]: `var(${domain.accentSoftVar})`,
      }}
    >
      <button
        type="button"
        onClick={onBackHome}
        className="learn-focus inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--muted)] hover:text-[var(--fg)] mb-6 cursor-pointer transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.9} />
        <span>All courses</span>
      </button>

      {/* Course Header */}
      <header className="mb-10 pb-8 border-b border-[var(--border)]">
        <div className="flex flex-wrap items-center gap-2.5 mb-3">
          <span
            className="inline-flex items-center px-2.5 py-0.5 rounded-full font-mono-tabular text-[11.5px] font-semibold"
            style={{
              color: 'var(--course-accent)',
              backgroundColor: 'var(--course-accent-soft)',
            }}
          >
            {`${course.units.length} units · ${courseLessons.length} lessons`}
          </span>
          {liveCount > 0 ? (
            <span className="font-mono-tabular text-[12px] text-[var(--muted)]">
              {`${completedLive}/${liveCount} live lesson${liveCount === 1 ? '' : 's'} completed`}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-mono-tabular text-[12px] text-[var(--muted)]">
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
              Course outline · lessons in progress
            </span>
          )}
        </div>

        <h1 className="font-serif-editorial text-[2.2rem] sm:text-[2.7rem] font-medium tracking-[-0.025em] leading-[1.1] text-[var(--fg)]">
          {course.title}
        </h1>
        <p className="mt-3 text-[16.5px] leading-[1.68] text-[var(--muted)] max-w-[60ch]">
          {course.description}
        </p>

        <div
          className="mt-5 py-3 pl-4 pr-3 border-l-2 rounded-r-lg text-[14.5px] leading-[1.6] text-[var(--fg)]/85"
          style={{
            borderLeftColor: 'var(--course-accent)',
            backgroundColor: 'var(--course-accent-soft)',
          }}
        >
          <span className="font-semibold text-[var(--fg)]">Why learn this now: </span>
          {course.whyItMatters}
        </div>
      </header>

      {/* Visual Unit Map / Path */}
      <div className="space-y-12">
        {course.units.map((unit) => {
          const unitLessons = unit.lessonIds
            .map((id) => allById.get(id))
            .filter((x): x is NonNullable<typeof x> => Boolean(x));

          return (
            <section key={unit.id} aria-labelledby={`unit-${unit.id}`}>
              <div className="mb-5">
                <div className="font-mono-tabular text-[12px] font-semibold text-[var(--course-accent)]">
                  {`Unit ${unit.number}`}
                </div>
                <h2
                  id={`unit-${unit.id}`}
                  className="font-serif-editorial text-[1.5rem] sm:text-[1.65rem] font-medium tracking-[-0.018em] text-[var(--fg)] mt-0.5"
                >
                  {unit.title}
                </h2>
                <p className="text-[14.5px] text-[var(--muted)] mt-1">{unit.summary}</p>
              </div>

              {/* Connected path of lesson nodes */}
              <ol className="relative space-y-3 pl-7 sm:pl-9">
                <span
                  aria-hidden="true"
                  className="absolute left-[11px] sm:left-[13px] top-4 bottom-4 w-[2px] bg-[var(--border-strong)]"
                />

                {unitLessons.map(({ lesson }) => {
                  const isLive = lesson.status === 'live';
                  const mastery = isLive ? getLessonMastery(activeLearner, lesson) : null;
                  const isDone = Boolean(mastery?.isComplete);

                  return (
                    <li key={lesson.id} className="relative">
                      {/* Path node dot */}
                      <span
                        aria-hidden="true"
                        className="absolute -left-[25px] sm:-left-[31px] top-6 w-5 h-5 rounded-full border-2 flex items-center justify-center bg-[var(--bg)]"
                        style={{
                          borderColor: isDone
                            ? 'var(--status-pass)'
                            : isLive
                              ? 'var(--course-accent)'
                              : 'var(--border-strong)',
                          backgroundColor: isDone
                            ? 'var(--status-pass)'
                            : isLive
                              ? 'var(--course-accent)'
                              : 'var(--bg)',
                        }}
                      >
                        {isDone ? (
                          <Check className="w-3 h-3 text-[var(--bg)]" strokeWidth={3} />
                        ) : isLive ? (
                          <Play className="w-2.5 h-2.5 text-[var(--bg)] fill-current ml-[1px]" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--muted)]/55" />
                        )}
                      </span>

                      <button
                        type="button"
                        onClick={() => onSelectLesson(lesson.slug)}
                        className={`learn-focus group w-full text-left rounded-xl border p-4 sm:p-5 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                          isLive
                            ? 'border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--course-accent)] shadow-[0_1px_10px_rgba(0,0,0,0.03)]'
                            : 'border-[var(--border)] bg-[var(--surface)]/55 hover:bg-[var(--surface)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-[11.5px] mb-1">
                            <span
                              className="font-semibold"
                              style={{ color: isLive ? 'var(--course-accent)' : 'var(--muted)' }}
                            >
                              {`Lesson ${lesson.number}`}
                            </span>
                            <span className="text-[var(--muted)]">·</span>
                            <span className="inline-flex items-center gap-1 text-[var(--muted)]">
                              <Clock className="w-3 h-3" strokeWidth={1.8} aria-hidden="true" />
                              {`${lesson.estimatedMinutes} min`}
                            </span>
                            {isDone ? (
                              <>
                                <span className="text-[var(--muted)]">·</span>
                                <span className="font-semibold text-[var(--status-pass)]">Completed</span>
                              </>
                            ) : !isLive ? (
                              <>
                                <span className="text-[var(--muted)]">·</span>
                                <span className="text-[var(--muted)]">Coming soon</span>
                              </>
                            ) : null}
                          </div>

                          <div
                            className={`font-serif-editorial text-[1.2rem] sm:text-[1.28rem] font-medium leading-[1.24] transition-colors ${
                              isLive
                                ? 'text-[var(--fg)] group-hover:text-[var(--course-accent)]'
                                : 'text-[var(--fg)]/85 group-hover:text-[var(--fg)]'
                            }`}
                          >
                            {lesson.title}
                          </div>
                          <p className="mt-1 text-[14px] leading-[1.55] text-[var(--muted)] m-0">
                            {lesson.question}
                          </p>
                        </div>

                        {isLive ? (
                          <span
                            className="inline-flex items-center justify-center gap-1.5 shrink-0 min-h-[38px] px-4 rounded-lg text-[13.5px] font-semibold transition-transform group-hover:translate-x-0.5"
                            style={{
                              backgroundColor: 'var(--course-accent)',
                              color: 'var(--bg)',
                            }}
                          >
                            <span>{isDone ? 'Review' : 'Start lesson'}</span>
                            <ArrowRight className="w-4 h-4" strokeWidth={2} />
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 shrink-0 text-[13px] font-medium text-[var(--muted)] group-hover:text-[var(--fg)] transition-colors">
                            <span>Preview</span>
                            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" strokeWidth={1.8} />
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </main>
  );
}
