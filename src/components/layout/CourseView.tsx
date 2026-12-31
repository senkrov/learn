import { ArrowLeft, ArrowRight, Award, Check, Clock, Eye, Play } from 'lucide-react';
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


  return (
    <main
      className="w-full max-w-[860px] mx-auto px-5 sm:px-6 pt-6 sm:pt-10 pb-24"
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

      {/* Course headline */}
      <header className="pt-4 sm:pt-8 pb-12 sm:pb-16">
        <h1 className="font-serif-editorial text-[3.2rem] sm:text-[4.75rem] font-medium tracking-[-0.034em] leading-[1.0] text-[var(--fg)]">
          {course.title}
        </h1>
        <p className="mt-6 text-[18px] sm:text-[20px] leading-[1.6] text-[var(--muted)] max-w-[48ch]">
          {course.tagline}
        </p>
      </header>

      {/* Why learn this now — its own separated block */}
      <section
        aria-labelledby="why-heading"
        className="border-t border-[var(--border)] pt-10 sm:pt-12 pb-12 sm:pb-16 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-3 sm:gap-8"
      >
        <h2 id="why-heading" className="font-serif-editorial text-[1.35rem] font-medium text-[var(--course-accent)]">
          Why learn this now
        </h2>
        <p className="text-[17px] sm:text-[18px] leading-[1.65] text-[var(--fg)]/88 m-0 max-w-[56ch]">
          {course.whyItMatters}
        </p>
      </section>

      {/* Visual Unit Map / Path */}
      <div>
        {course.units.map((unit) => {
          const unitLessons = unit.lessonIds
            .map((id) => allById.get(id))
            .filter((x): x is NonNullable<typeof x> => Boolean(x));
          const completedInUnit = unitLessons.filter(({ lesson }) =>
            lesson.status === 'live' && getLessonMastery(activeLearner, lesson).isComplete
          ).length;
          const unitDone = unitLessons.length > 0 && completedInUnit === unitLessons.length;

          return (
            <section
              key={unit.id}
              aria-labelledby={`unit-${unit.id}`}
              className="border-t border-[var(--border)] pt-10 sm:pt-12 pb-14 sm:pb-16"
            >
              <div className="mb-7">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="text-[14px] font-semibold text-[var(--course-accent)]">
                    {`Unit ${unit.number}`}
                  </div>
                  <div className="flex items-center gap-2 font-mono-tabular text-[12px] text-[var(--muted)]">
                    <span>{`${completedInUnit} of ${unitLessons.length} completed`}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${
                        unitDone
                          ? 'border-[var(--status-pass)]/40 bg-[var(--status-pass-soft)] text-[var(--status-pass)]'
                          : 'border-[var(--border)] text-[var(--muted)]'
                      }`}
                    >
                      <Award className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                      {unitDone ? 'Mastery badge earned' : 'Unit mastery badge'}
                    </span>
                  </div>
                </div>
                <h2
                  id={`unit-${unit.id}`}
                  className="font-serif-editorial text-[2rem] sm:text-[2.35rem] font-medium tracking-[-0.024em] leading-[1.1] text-[var(--fg)]"
                >
                  {unit.title}
                </h2>
                <p className="text-[16px] leading-[1.6] text-[var(--muted)] mt-2.5 max-w-[56ch]">{unit.summary}</p>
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
                  const isPreviewed = !isLive && Boolean(activeLearner.previewedLessons?.[lesson.id]);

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
                            ) : isLive && mastery && mastery.passed > 0 ? (
                              <>
                                <span className="text-[var(--muted)]">·</span>
                                <span className="font-medium text-[var(--course-accent)]">
                                  {`${mastery.passed}/${mastery.total} checks`}
                                </span>
                              </>
                            ) : isPreviewed ? (
                              <>
                                <span className="text-[var(--muted)]">·</span>
                                <span className="inline-flex items-center gap-1 text-[var(--muted)]">
                                  <Eye className="w-3 h-3" strokeWidth={1.8} aria-hidden="true" />
                                  Previewed
                                </span>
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
