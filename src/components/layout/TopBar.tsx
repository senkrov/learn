import { Moon, Sun } from 'lucide-react';
import { DOMAINS } from '../../data/curriculum';
import { useProgress } from '../../lib/progressContext';
import type { PillarId } from '../../types/curriculum';

interface TopBarProps {
  activePillarId: PillarId;
  onSelectPillar: (pillarId: PillarId) => void;
  onOpenProgress: () => void;
}

const NAV_ITEMS: Array<{ id: PillarId; label: string; mobileLabel: string }> = [
  { id: 'all', label: 'All', mobileLabel: 'All' },
  ...DOMAINS.map((d) => ({
    id: d.id as PillarId,
    label: d.shortTitle,
    mobileLabel: d.mobileTitle,
  })),
];

export function TopBar({
  activePillarId,
  onSelectPillar,
  onOpenProgress,
}: TopBarProps) {
  const { activeLearner, resolvedTheme, toggleTheme } = useProgress();

  return (
    <header className="border-b border-[var(--border)] bg-[var(--bg)]/92 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-[920px] mx-auto px-5 sm:px-6">
        <div className="h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectPillar('all')}
            className="learn-focus inline-flex items-center min-h-[44px] pr-2 font-serif-editorial text-[20px] font-medium tracking-[-0.018em] text-[var(--fg)] cursor-pointer shrink-0"
          >
            Learn
          </button>

          <nav
            aria-label="Domains"
            className="hidden md:flex items-center gap-5"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = item.id === activePillarId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectPillar(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`learn-focus inline-flex items-center min-h-[44px] px-1 text-[13.5px] transition-colors cursor-pointer relative ${
                    isActive
                      ? 'text-[var(--fg)] font-medium'
                      : 'text-[var(--muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[var(--fg)]"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenProgress}
              aria-label={`Profiles and progress for ${activeLearner.name}`}
              className="learn-focus inline-flex items-center min-h-[38px] px-2.5 py-1 text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer max-w-[144px] truncate"
            >
              {activeLearner.name}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === 'dark'
                  ? 'Switch to light mode'
                  : 'Switch to dark mode'
              }
              title={
                resolvedTheme === 'dark'
                  ? 'Switch to light mode'
                  : 'Switch to dark mode'
              }
              className="learn-focus inline-flex items-center justify-center w-10 h-10 rounded-md text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4" strokeWidth={1.6} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.6} />
              )}
            </button>
          </div>
        </div>

        <nav
          aria-label="Domains"
          className="flex md:hidden items-center justify-between gap-1 border-t border-[var(--border)]/60"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activePillarId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPillar(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`learn-focus inline-flex items-center justify-center min-h-[44px] px-2 text-[12.5px] whitespace-nowrap transition-colors cursor-pointer relative ${
                  isActive
                    ? 'text-[var(--fg)] font-medium'
                    : 'text-[var(--muted)] hover:text-[var(--fg)]'
                }`}
              >
                <span>{item.mobileLabel}</span>
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-1.5 right-1.5 bottom-0 h-[1.5px] bg-[var(--fg)]"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
