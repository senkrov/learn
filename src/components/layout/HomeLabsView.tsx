import { ArrowRight } from 'lucide-react';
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

/** Home: one large headline, a start-here lesson, and the four courses. */
export function HomeLabsView({ onSelectCourse, onSelectLesson, onNavigateAbout }: HomeLabsViewProps) {
  const { activeLearner } = useProgress();
  const allLessons = getAllAvailableLessons();
  const featured = getLiveLessons()[0];
  const featuredMastery = featured ? getLessonMastery(activeLearner, featured.lesson) : null;

  return (
    <main className="w-full max-w-[960px] mx-auto px-5 sm:px-6 pt-14 sm:pt-24 pb-28">
      <header className="pb-14 sm:pb-20 max-w-[820px]">
        <h1 className="font-serif-editorial text-[3rem] sm:text-[4.5rem] font-medium tracking-[-0.032em] leading-[1.02] text-[var(--fg)]">
          Learn what matters for today and the future.
        </h1>
        <p className="mt-6 text-[18px] sm:text-[20px] leading-[1.6] text-[var(--muted)] max-w-[46ch]">
          Structured courses with live simulations you can play with and practice checks that show you how you&apos;re doing.
        </p>
      </header>

      <ReviewDeck />

      {featured ? (
        <section aria-labelledby="start-heading" className="border-t border-[var(--border)] pt-10 sm:pt-12 pb-14 sm:pb-16">
          <h2 id="start-heading" className="font-serif-editorial text-[1.6rem] sm:text-[1.85rem] font-medium text-[var(--fg)] mb-6">
            Start here
          </h2>
          <button
            type="button"
            onClick={() => onSelectLesson(featured.lesson.slug)}
            className="learn-focus group w-full text-left rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--accent-physics)] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 cursor-pointer transition-colors"
          >
            <div className="min-w-0">
              <div className="text-[13.5px] text-[var(--muted)] mb-2">
                {`${featured.course.title} · Lesson ${featured.lesson.number} · ${featured.lesson.estimatedMinutes} min`}
              </div>
              <div className="font-serif-editorial text-[1.7rem] sm:text-[2rem] font-medium tracking-[-0.02em] leading-[1.15] text-[var(--fg)] group-hover:text-[var(--accent-physics)] transition-colors">
                {featured.lesson.title}
              </div>
              <p className="mt-2.5 text-[16px] leading-[1.6] text-[var(--muted)] max-w-[56ch] m-0">
                {featured.lesson.question}
              </p>
            </div>
            <span className="learn-btn-primary shrink-0 px-5 min-h-[46px] w-full md:w-auto">
              <span>{featuredMastery?.isComplete ? 'Review lesson' : 'Start lesson'}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </span>
          </button>
        </section>
      ) : null}

      <section aria-labelledby="courses-heading" className="border-t border-[var(--border)] pt-10 sm:pt-12">
        <div className="flex items-baseline justify-between gap-4 mb-6">
          <h2 id="courses-heading" className="font-serif-editorial text-[1.6rem] sm:text-[1.85rem] font-medium text-[var(--fg)]">
            Courses
          </h2>
          <button
            type="button"
            onClick={onNavigateAbout}
            className="learn-focus text-[14px] font-medium text-[var(--muted)] hover:text-[var(--fg)] underline underline-offset-4 cursor-pointer transition-colors"
          >
            About Learn
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {COURSES.map((course) => {
            const domain = getDomainById(course.id);
            const lessons = allLessons.filter((ctx) => ctx.lesson.courseId === course.id);
            return (
              <button
                key={course.id}
                type="button"
                onClick={() => onSelectCourse(course.id)}
                style={{ ['--card-accent' as string]: `var(${domain.accentVar})` }}
                className="learn-focus group text-left rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--card-accent)] p-6 sm:p-7 transition-colors cursor-pointer flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <h3 className="font-serif-editorial text-[1.8rem] sm:text-[2rem] font-medium tracking-[-0.022em] leading-[1.1] text-[var(--fg)] group-hover:text-[var(--card-accent)] transition-colors">
                    {course.title}
                  </h3>
                  <ArrowRight
                    className="w-5 h-5 mt-2 shrink-0 text-[var(--muted)] group-hover:text-[var(--card-accent)] group-hover:translate-x-0.5 transition-all"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                </div>
                <p className="text-[15.5px] leading-[1.62] text-[var(--muted)] m-0">{course.description}</p>
                <div className="mt-auto pt-1 text-[13px] text-[var(--muted)]">
                  {`${course.units.length} units · ${lessons.length} lessons`}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
