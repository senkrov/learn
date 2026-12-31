import { ArrowRight } from 'lucide-react';
import { followHash } from './LegalView';
import { COURSES, getDomainById } from '../../data/curriculum';
import type { CourseId } from '../../types/curriculum';

interface AboutViewProps {
  onSelectCourse: (courseId: CourseId) => void;
  onStartLiveLesson: () => void;
}

export function AboutView({ onSelectCourse, onStartLiveLesson }: AboutViewProps) {
  return (
    <main className="w-full max-w-[820px] mx-auto px-5 sm:px-6 pt-14 sm:pt-24 pb-28">
      <header className="pb-12 sm:pb-16">
        <h1 className="font-serif-editorial text-[2.9rem] sm:text-[4.25rem] font-medium tracking-[-0.032em] leading-[1.02] text-[var(--fg)]">
          Education built for today’s world and what comes next.
        </h1>
        <p className="mt-6 text-[18px] sm:text-[20px] leading-[1.6] text-[var(--muted)] max-w-[46ch]">
          Plain-language lessons with live simulations, built from scratch instead of copied from old textbooks.
        </p>
      </header>

      <div className="text-[16px] leading-[1.74] text-[var(--fg)]/90">
        <section className="border-t border-[var(--border)] pt-10 sm:pt-12 pb-12 sm:pb-14">
          <h2 className="font-serif-editorial text-[1.7rem] sm:text-[1.95rem] font-medium text-[var(--fg)] mb-4">
            How every lesson works
          </h2>
          <p className="mb-4">
            Every lesson is written in plain everyday English for curious adults and sharp young learners. We never throw unexplained math notation or jargon at you — if a symbol or formula earns its keep, we build the intuition first with real-world examples and live simulations you can push, pause, and test yourself.
          </p>
          <p>
            Instead of passive reading, each lesson pairs clear explanation with hands-on interactive models and quick mastery checks that show you right away whether an idea actually clicked.
          </p>
        </section>

        <section className="border-t border-[var(--border)] pt-10 sm:pt-12 pb-12 sm:pb-14">
          <h2 className="font-serif-editorial text-[1.7rem] sm:text-[1.95rem] font-medium text-[var(--fg)] mb-6">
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

        <section className="border-t border-[var(--border)] pt-10 sm:pt-12 pb-12 sm:pb-14">
          <h2 className="font-serif-editorial text-[1.7rem] sm:text-[1.95rem] font-medium text-[var(--fg)] mb-6">
            Your information and site rules
          </h2>
          <div className="flex flex-wrap gap-3">
            <a
              href="/privacy"
              onClick={(event) => followHash(event, '#/privacy')}
              className="learn-focus learn-btn-secondary"
            >
              Privacy Policy
              <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </a>
            <a
              href="/terms"
              onClick={(event) => followHash(event, '#/terms')}
              className="learn-focus learn-btn-secondary"
            >
              Terms of Service
              <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </a>
          </div>
        </section>

        <section className="border-t border-[var(--border)] pt-10 sm:pt-12 pb-12 sm:pb-14">
          <h2 className="font-serif-editorial text-[1.7rem] sm:text-[1.95rem] font-medium text-[var(--fg)] mb-4">
            Contact
          </h2>
          <p className="m-0">
            Questions, feedback, or help with your account? Email{' '}
            <a
              href="mailto:support@senkrov.com"
              className="learn-focus underline underline-offset-2 hover:text-[var(--accent)]"
            >
              support@senkrov.com
            </a>
            .
          </p>
        </section>

        <section className="border-t border-[var(--border)] pt-10 sm:pt-12 flex flex-wrap items-center justify-between gap-4">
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
