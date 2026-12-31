import { ArrowRight } from 'lucide-react';
import { COURSES, getDomainById } from '../../data/curriculum';
import type { CourseId } from '../../types/curriculum';

interface AboutViewProps {
  onSelectCourse: (courseId: CourseId) => void;
  onStartLiveLesson: () => void;
}

export function AboutView({ onSelectCourse, onStartLiveLesson }: AboutViewProps) {
  return (
    <main className="w-full max-w-[740px] mx-auto px-5 sm:px-6 pt-10 sm:pt-16 pb-24">
      <header className="mb-10">
        <div className="font-mono-tabular text-[12px] font-semibold text-[var(--accent-active)] mb-2">
          About Learn
        </div>
        <h1 className="font-serif-editorial text-[2.15rem] sm:text-[2.65rem] font-medium tracking-[-0.025em] leading-[1.12] text-[var(--fg)]">
          Education built for today’s world and what comes next.
        </h1>
        <p className="mt-4 text-[17px] leading-[1.7] text-[var(--muted)]">
          Most learning sites copy old textbooks onto a webpage — walls of symbols, passive videos, and topics organized for another century. Learn starts from scratch.
        </p>
      </header>

      <div className="space-y-10 text-[16px] leading-[1.74] text-[var(--fg)]/90">
        <section>
          <h2 className="font-serif-editorial text-[1.45rem] font-medium text-[var(--fg)] mb-3">
            How every lesson works
          </h2>
          <p className="mb-4">
            Every lesson is written in plain everyday English for curious adults and sharp young learners. We never throw unexplained math notation or jargon at you — if a symbol or formula earns its keep, we build the intuition first with real-world examples and live simulations you can push, pause, and test yourself.
          </p>
          <p>
            Instead of passive reading, each lesson pairs clear explanation with hands-on interactive models and quick mastery checks that show you right away whether an idea actually clicked.
          </p>
        </section>

        <section>
          <h2 className="font-serif-editorial text-[1.45rem] font-medium text-[var(--fg)] mb-4">
            Why these four subjects
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {COURSES.map((course) => {
              const domain = getDomainById(course.id);
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => onSelectCourse(course.id)}
                  style={{ ['--card-accent' as string]: `var(${domain.accentVar})` }}
                  className="learn-focus group text-left rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--card-accent)] p-5 transition-all cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="font-serif-editorial text-[1.22rem] font-medium text-[var(--card-accent)]">
                      {course.title}
                    </div>
                    <p className="mt-1.5 text-[14.5px] leading-[1.58] text-[var(--muted)] m-0">
                      {course.whyItMatters}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--fg)]/80 group-hover:text-[var(--card-accent)] transition-colors">
                    <span>Open course</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" strokeWidth={1.9} />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-serif-editorial text-[1.25rem] font-medium text-[var(--fg)]">
              Ready to try the first live lesson?
            </div>
            <p className="text-[14.5px] text-[var(--muted)] mt-0.5 m-0">
              Start with Physics Lesson 1.1: Position, Speed, and Acceleration.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartLiveLesson}
            className="learn-focus learn-btn-primary"
          >
            <span>Start Lesson 1.1</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
          </button>
        </section>
      </div>
    </main>
  );
}
