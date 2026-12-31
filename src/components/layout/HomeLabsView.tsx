import { ArrowRight, Check, Clock, Play } from 'lucide-react';
import { COURSES, getAllAvailableLessons, getDomainById, getLiveLessons } from '../../data/curriculum';
import { getLessonMastery } from '../../lib/progressStore';
import { useProgress } from '../../lib/progressContext';
import type { CourseId } from '../../types/curriculum';
import { ReviewDeck } from './ReviewDeck';

interface HomeLabsViewProps {
  onSelectCourse: (courseId: CourseId) => void;
  onSelectLesson: (slug: string) => void;
  onNavigateAbout: () => void;
}

/**
 * Clean home page presenting the four modern courses (Physics, Basic Math, Biology, AI)
 * plus a direct spotlight to the live interactive Physics Lesson 1.1.
 */
export function HomeLabsView({ onSelectCourse, onSelectLesson, onNavigateAbout }: HomeLabsViewProps) {
  const { activeLearner } = useProgress();
  const allLessons = getAllAvailableLessons();
  const liveLessons = getLiveLessons();
  const featured = liveLessons[0];
  const featuredMastery = featured ? getLessonMastery(activeLearner, featured.lesson) : null;

  return (
    <main className="w-full max-w-[920px] mx-auto px-5 sm:px-6 pt-10 sm:pt-16 pb-24">
      <header className="mb-10 sm:mb-12 max-w-[660px]">
        <h1 className="font-serif-editorial text-[2.2rem] sm:text-[2.85rem] font-medium tracking-[-0.026em] leading-[1.09] text-[var(--fg)]">
          Learn what matters for today and the future.
        </h1>
        <p className="mt-3.5 text-[16.5px] sm:text-[17.5px] leading-[1.68] text-[var(--muted)]">
          Structured courses with live simulations you can play with and practice checks that show you how you&apos;re doing.
        </p>
      </header>

      <ReviewDeck />

      {/* Live Lesson Spotlight */}
      {featured ? (
        <section
          aria-label="Start learning"
          className="mb-12 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-[12px] mb-2">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold"
                style={{
                  color: 'var(--accent-physics)',
                  backgroundColor: 'var(--accent-physics-soft)',
                }}
              >
                <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                Live lesson
              </span>
              <span className="text-[var(--muted)]">
                {`${featured.course.title} · Lesson ${featured.lesson.number}`}
              </span>
              <span className="text-[var(--muted)]">·</span>
              <span className="inline-flex items-center gap-1 text-[var(--muted)]">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
                {`${featured.lesson.estimatedMinutes} min`}
              </span>
              {featuredMastery?.isComplete ? (
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--status-pass)]">
                  <Check className="w-3.5 h-3.5" strokeWidth={2.3} />
                  Completed
                </span>
              ) : null}
            </div>

            <h2 className="font-serif-editorial text-[1.5rem] sm:text-[1.75rem] font-medium tracking-[-0.018em] leading-[1.18] text-[var(--fg)]">
              {featured.lesson.title}
            </h2>
            <p className="mt-1.5 text-[15px] leading-[1.6] text-[var(--muted)] max-w-[56ch] m-0">
              {featured.lesson.question}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelectLesson(featured.lesson.slug)}
            className="learn-focus learn-btn-primary shrink-0 px-5 min-h-[44px]"
          >
            <span>{featuredMastery?.isComplete ? 'Review Lesson 1.1' : 'Start Lesson 1.1'}</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
          </button>
        </section>
      ) : null}

      {/* Four Modern Courses Grid */}
      <section aria-labelledby="courses-heading">
        <div className="flex items-baseline justify-between gap-4 mb-5">
          <h2 id="courses-heading" className="font-serif-editorial text-[1.55rem] font-medium text-[var(--fg)]">
            Four core subjects
          </h2>
          <button
            type="button"
            onClick={onNavigateAbout}
            className="learn-focus text-[13.5px] font-medium text-[var(--muted)] hover:text-[var(--fg)] underline underline-offset-4 cursor-pointer transition-colors"
          >
            Why these four?
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {COURSES.map((course) => {
            const domain = getDomainById(course.id);
            const lessons = allLessons.filter((ctx) => ctx.lesson.courseId === course.id);
            const liveCount = lessons.filter((ctx) => ctx.lesson.status === 'live').length;

            return (
              <button
                key={course.id}
                type="button"
                onClick={() => onSelectCourse(course.id)}
                style={{
                  ['--card-accent' as string]: `var(${domain.accentVar})`,
                  ['--card-accent-soft' as string]: `var(${domain.accentSoftVar})`,
                }}
                className="learn-focus group text-left rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--card-accent)] p-6 transition-all cursor-pointer flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full font-mono-tabular text-[11.5px] font-semibold"
                      style={{
                        color: 'var(--card-accent)',
                        backgroundColor: 'var(--card-accent-soft)',
                      }}
                    >
                      {`${course.units.length} units · ${lessons.length} lessons`}
                    </span>
                    <span className="font-mono-tabular text-[11.5px] text-[var(--muted)]">
                      {liveCount > 0 ? `${liveCount} live` : 'Outline ready'}
                    </span>
                  </div>

                  <h3 className="font-serif-editorial text-[1.55rem] font-medium tracking-[-0.018em] text-[var(--fg)] group-hover:text-[var(--card-accent)] transition-colors">
                    {course.title}
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.62] text-[var(--muted)] m-0">
                    {course.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium text-[var(--fg)]/80 truncate">
                    {course.tagline}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-[var(--card-accent)] shrink-0">
                    <span>Explore</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" strokeWidth={2} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
