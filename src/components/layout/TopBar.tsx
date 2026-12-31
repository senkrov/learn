import { ArrowLeft } from 'lucide-react';
import { DOMAINS } from '../../data/curriculum';
import { useProgress } from '../../lib/progressContext';
import type { AppRoute } from '../../lib/router';
import type { CourseId } from '../../types/curriculum';
import { EclipseThemeToggle } from '../ui/EclipseThemeToggle';

interface TopBarProps {
  route: AppRoute;
  activeCourseId?: CourseId;
  onNavigateHome: () => void;
  onSelectCourse: (courseId: CourseId) => void;
  onNavigateAbout: () => void;
  onOpenProgress: () => void;
}

export function TopBar({
  route,
  activeCourseId,
  onNavigateHome,
  onSelectCourse,
  onNavigateAbout,
  onOpenProgress,
}: TopBarProps) {
  const { activeLearner } = useProgress();
  const isLesson = route.kind === 'lesson';

  return (
    <header className="border-b border-[var(--border)] bg-[var(--bg)]/92 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center min-w-0">
          <button
            type="button"
            onClick={onNavigateHome}
            aria-label={isLesson ? 'Back to Learn home' : 'Learn home'}
            className="learn-focus group inline-flex items-center gap-1.5 min-h-[42px] pr-2 text-[var(--fg)] cursor-pointer shrink-0"
          >
            {isLesson ? (
              <ArrowLeft
                className="w-3.5 h-3.5 text-[var(--muted)] group-hover:text-[var(--fg)] transition-colors"
                strokeWidth={1.9}
              />
            ) : null}
            <span className="font-serif-editorial text-[21px] font-medium tracking-[-0.02em]">
              Learn
            </span>
          </button>
        </div>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-5">
          <button
            type="button"
            onClick={onNavigateHome}
            aria-current={route.kind === 'home' ? 'page' : undefined}
            className={`learn-focus inline-flex items-center h-14 px-1 text-[13.5px] transition-colors cursor-pointer relative ${
              route.kind === 'home' ? 'text-[var(--fg)] font-medium' : 'text-[var(--muted)] hover:text-[var(--fg)]'
            }`}
          >
            <span>Courses</span>
            {route.kind === 'home' ? (
              <span aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[var(--fg)]" />
            ) : null}
          </button>

          {DOMAINS.map((domain) => {
            const isActive = activeCourseId === domain.id;
            return (
              <button
                key={domain.id}
                type="button"
                onClick={() => onSelectCourse(domain.id)}
                aria-current={route.kind === 'course' && isActive ? 'page' : undefined}
                className={`learn-focus inline-flex items-center h-14 px-1 text-[13.5px] transition-colors cursor-pointer relative whitespace-nowrap ${
                  isActive ? 'text-[var(--fg)] font-medium' : 'text-[var(--muted)] hover:text-[var(--fg)]'
                }`}
              >
                <span>{domain.shortTitle}</span>
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-[1.5px]"
                    style={{ backgroundColor: `var(${domain.accentVar})` }}
                  />
                ) : null}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onNavigateAbout}
            aria-current={route.kind === 'about' ? 'page' : undefined}
            className={`learn-focus inline-flex items-center h-14 px-1 text-[13.5px] transition-colors cursor-pointer relative ${
              route.kind === 'about' ? 'text-[var(--fg)] font-medium' : 'text-[var(--muted)] hover:text-[var(--fg)]'
            }`}
          >
            <span>About</span>
            {route.kind === 'about' ? (
              <span aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[var(--fg)]" />
            ) : null}
          </button>
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenProgress}
            aria-label={`Profiles and progress for ${activeLearner.name}`}
            className="learn-focus inline-flex items-center min-h-[36px] px-2.5 py-1 rounded-md text-xs text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer max-w-[130px] truncate"
          >
            {activeLearner.name}
          </button>

          <EclipseThemeToggle />
        </div>
      </div>

      {/* Responsive mobile nav bar */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-1 px-4 pb-2 overflow-x-auto border-t border-[var(--border)]/60"
      >
        <button
          type="button"
          onClick={onNavigateHome}
          aria-current={route.kind === 'home' ? 'page' : undefined}
          className={`learn-focus shrink-0 min-h-[34px] px-2.5 rounded-md text-[12.5px] cursor-pointer transition-colors ${
            route.kind === 'home'
              ? 'bg-[var(--surface-subtle)] text-[var(--fg)] font-medium'
              : 'text-[var(--muted)] hover:text-[var(--fg)]'
          }`}
        >
          Courses
        </button>

        {DOMAINS.map((domain) => {
          const isActive = activeCourseId === domain.id;
          return (
            <button
              key={domain.id}
              type="button"
              onClick={() => onSelectCourse(domain.id)}
              aria-current={route.kind === 'course' && isActive ? 'page' : undefined}
              className={`learn-focus shrink-0 min-h-[34px] px-2.5 rounded-md text-[12.5px] cursor-pointer transition-colors ${
                isActive
                  ? 'bg-[var(--surface-subtle)] text-[var(--fg)] font-medium'
                  : 'text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              {domain.shortTitle}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onNavigateAbout}
          aria-current={route.kind === 'about' ? 'page' : undefined}
          className={`learn-focus shrink-0 min-h-[34px] px-2.5 rounded-md text-[12.5px] cursor-pointer transition-colors ${
            route.kind === 'about'
              ? 'bg-[var(--surface-subtle)] text-[var(--fg)] font-medium'
              : 'text-[var(--muted)] hover:text-[var(--fg)]'
          }`}
        >
          About
        </button>
      </nav>
    </header>
  );
}
