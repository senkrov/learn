import { ArrowLeft } from 'lucide-react';
import { useProgress } from '../../lib/progressContext';
import type { PillarId } from '../../types/curriculum';
import { EclipseThemeToggle } from '../ui/EclipseThemeToggle';

interface TopBarProps {
  activePillarId: PillarId;
  isLesson?: boolean;
  onSelectPillar: (pillarId: PillarId) => void;
  onOpenProgress: () => void;
}

export const NAV_ITEMS: Array<{ id: PillarId; label: string }> = [
  { id: 'all', label: 'Courses' },
  { id: 'physics', label: 'Physics' },
];

/**
 * Single persistent top bar across Home, course views, and Lessons.
 * Uses a fixed 56px (`h-14`) 3-column grid so the center nav and right-hand
 * theme toggle stay at the exact same pixel coordinates on every screen.
 */
export function TopBar({
  activePillarId,
  isLesson = false,
  onSelectPillar,
  onOpenProgress,
}: TopBarProps) {
  const { activeLearner } = useProgress();

  return (
    <header className="border-b border-[var(--border)] bg-[var(--bg)]/92 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-[920px] mx-auto px-5 sm:px-6 h-14 grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div className="justify-self-start flex items-center min-w-0">
          <button
            type="button"
            onClick={() => onSelectPillar('all')}
            aria-label={isLesson ? 'Back to courses' : 'Learn home'}
            className="learn-focus group inline-flex items-center gap-1.5 min-h-[44px] pr-2 text-[var(--fg)] cursor-pointer shrink-0"
          >
            {isLesson ? (
              <ArrowLeft
                className="w-3.5 h-3.5 text-[var(--muted)] group-hover:text-[var(--fg)] transition-colors"
                strokeWidth={1.8}
              />
            ) : null}
            <span className="font-serif-editorial text-[20px] font-medium tracking-[-0.018em]">
              Learn
            </span>
          </button>
        </div>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 justify-self-center"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = !isLesson && item.id === activePillarId;
            const isLessonDomain = isLesson && item.id === activePillarId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPillar(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`learn-focus inline-flex items-center h-14 px-1 text-[13.5px] transition-colors cursor-pointer relative ${
                  isActive || isLessonDomain
                    ? 'text-[var(--fg)] font-medium'
                    : 'text-[var(--muted)] hover:text-[var(--fg)]'
                }`}
              >
                <span>{item.label}</span>
                {isActive || isLessonDomain ? (
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 bottom-0 h-[1.5px] ${
                      isLessonDomain ? 'bg-[var(--accent-active)]' : 'bg-[var(--fg)]'
                    }`}
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="justify-self-end flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenProgress}
            aria-label={`Profiles and progress for ${activeLearner.name}`}
            className="learn-focus inline-flex items-center min-h-[38px] px-2.5 py-1 rounded-md text-xs text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer max-w-[144px] truncate"
          >
            {activeLearner.name}
          </button>

          <EclipseThemeToggle />
        </div>
      </div>
    </header>
  );
}
