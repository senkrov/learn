import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Play, Settings2 } from 'lucide-react';
import { COURSES, getAllAvailableLessons, getDomainById } from '../../data/curriculum';
import { useAuth } from '../../lib/authContext';
import { useProgress } from '../../lib/progressContext';
import { getDisplayStreak, getLevelInfo } from '../../lib/xp';
import type { AppRoute } from '../../lib/router';
import type { CourseId } from '../../types/curriculum';
import { EclipseThemeToggle } from '../ui/EclipseThemeToggle';

interface TopBarProps {
  route: AppRoute;
  onNavigateHome: () => void;
  onSelectCourse: (courseId: CourseId) => void;
  onNavigateAbout: () => void;
  onSelectLesson: (slug: string) => void;
  onNavigateProfile: () => void;
}

const FALLBACK_SLUG = 'position-velocity-and-acceleration';

/**
 * Minimal top bar: Learn wordmark on the left, profile menu + theme toggle on the right.
 * Courses, continue, and About live in the profile dropdown so the bar stays quiet.
 */
export function TopBar({
  route,
  onNavigateHome,
  onSelectCourse,
  onNavigateAbout,
  onSelectLesson,
  onNavigateProfile,
}: TopBarProps) {
  const { activeLearner, learnersList, switchLearner } = useProgress();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();
  const isLesson = route.kind === 'lesson';
  const levelInfo = getLevelInfo(activeLearner.xp ?? 0);
  const streakDays = getDisplayStreak(activeLearner.streak).current;

  const all = getAllAvailableLessons();
  const last = activeLearner.lastVisitedLessonId
    ? all.find((ctx) => ctx.lesson.id === activeLearner.lastVisitedLessonId)
    : undefined;
  const continueCtx = last ?? all.find((ctx) => ctx.lesson.slug === FALLBACK_SLUG) ?? all[0];

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    const first = panelRef.current?.querySelector<HTMLElement>('[data-menu-item]');
    first?.focus();
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [route]);

  const onPanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>('[data-menu-item]') ?? []);
    if (items.length === 0) return;
    e.preventDefault();
    const idx = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'ArrowDown' ? (idx + 1) % items.length : (idx - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  const go = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  return (
    <header className="border-b border-[var(--border)] bg-[var(--bg)]/92 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-[1040px] mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onNavigateHome}
          aria-label={isLesson ? 'Back to Learn home' : 'Learn home'}
          className="learn-focus inline-flex items-center min-h-[44px] pr-2 text-[var(--fg)] cursor-pointer shrink-0"
        >
          <span className="font-serif-editorial text-[23px] font-medium tracking-[-0.02em]">Learn</span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <div ref={rootRef} className="relative">
            <button
              ref={buttonRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={open}
              aria-controls={panelId}
              aria-label={`Profile menu for ${activeLearner.name}`}
              className={`learn-focus inline-flex items-center gap-1.5 min-h-[40px] pl-3 pr-2.5 rounded-full border text-[13.5px] font-medium cursor-pointer transition-colors ${
                open
                  ? 'border-[var(--fg)]/30 bg-[var(--surface-subtle)] text-[var(--fg)]'
                  : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)]/85 hover:bg-[var(--surface-subtle)] hover:border-[var(--fg)]/30'
              }`}
            >
              <span className="max-w-[100px] truncate">{activeLearner.name}</span>
              <span className="font-mono-tabular text-[11.5px] px-1.5 py-0.5 rounded-full bg-[var(--accent-active-soft)] text-[var(--accent-active)]">
                {`Lv ${levelInfo.level}`}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[var(--muted)] transition-transform ${open ? 'rotate-180' : ''}`}
                strokeWidth={2}
                aria-hidden="true"
              />
            </button>

            {open ? (
              <div
                ref={panelRef}
                id={panelId}
                role="menu"
                aria-label="Profile and navigation"
                onKeyDown={onPanelKeyDown}
                className="fixed left-4 right-4 top-[68px] sm:absolute sm:left-auto sm:right-0 sm:top-[calc(100%+10px)] sm:w-[340px] rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[0_16px_48px_rgba(0,0,0,0.18)] overflow-hidden"
              >
                <div className="px-4 pt-4 pb-3">
                  <div className="text-[12px] text-[var(--muted)]">{user ? `Signed in · ${user.email}` : 'Guest mode'}</div>
                  <div className="flex items-baseline justify-between gap-2 mt-0.5">
                    <div className="font-serif-editorial text-[1.25rem] font-medium text-[var(--fg)] leading-tight truncate">
                      {activeLearner.name}
                    </div>
                    <div className="font-mono-tabular text-[12px] text-[var(--accent-active)] shrink-0">
                      {`Level ${levelInfo.level} · ${levelInfo.totalXp} XP`}
                    </div>
                  </div>
                  <div className="mt-2.5">
                    <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent-active)] motion-safe:transition-[width] motion-safe:duration-300"
                        style={{ width: `${levelInfo.progressPct}%` }}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11.5px] text-[var(--muted)] font-mono-tabular">
                      <span>{`${levelInfo.xpIntoLevel} / ${levelInfo.xpForNextLevel} XP to Level ${levelInfo.level + 1}`}</span>
                      {streakDays > 0 ? <span>{`${streakDays}d streak`}</span> : null}
                    </div>
                  </div>
                  {learnersList.length > 1 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Switch learner">
                      {learnersList.map((l) => {
                        const active = l.id === activeLearner.id;
                        return (
                          <button
                            key={l.id}
                            type="button"
                            data-menu-item
                            role="menuitemradio"
                            aria-checked={active}
                            onClick={() => switchLearner(l.id)}
                            className={`learn-focus inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-full border text-[12.5px] cursor-pointer transition-colors ${
                              active
                                ? 'border-[var(--accent-active)] bg-[var(--accent-active-soft)] text-[var(--accent-active)] font-medium'
                                : 'border-[var(--border-strong)] text-[var(--fg)]/80 hover:bg-[var(--surface-subtle)]'
                            }`}
                          >
                            {active ? <Check className="w-3 h-3" strokeWidth={2.4} aria-hidden="true" /> : null}
                            {l.name}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>

                {continueCtx ? (
                  <div className="px-3 pb-3">
                    <button
                      type="button"
                      data-menu-item
                      role="menuitem"
                      onClick={go(() => onSelectLesson(continueCtx.lesson.slug))}
                      className="learn-focus group w-full text-left rounded-xl px-3.5 py-3 flex items-center justify-between gap-3 cursor-pointer transition-colors"
                      style={{ backgroundColor: 'var(--accent-active)', color: 'var(--bg)' }}
                    >
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 text-[12px] opacity-85">
                          <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                          {last ? 'Continue where you left off' : 'Start here'}
                        </span>
                        <span className="block mt-0.5 font-serif-editorial text-[1.12rem] font-medium leading-snug truncate">
                          {continueCtx.lesson.title}
                        </span>
                        <span className="block text-[12px] opacity-80">
                          {`${continueCtx.course.title} · Lesson ${continueCtx.lesson.number}`}
                        </span>
                      </span>
                      <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" strokeWidth={2} />
                    </button>
                  </div>
                ) : null}

                <div className="border-t border-[var(--border)] px-2 py-2">
                  <div className="px-2.5 pt-1 pb-1 text-[12px] text-[var(--muted)]">Courses</div>
                  {COURSES.map((course) => {
                    const domain = getDomainById(course.id);
                    return (
                      <button
                        key={course.id}
                        type="button"
                        data-menu-item
                        role="menuitem"
                        onClick={go(() => onSelectCourse(course.id))}
                        className="learn-focus w-full text-left min-h-[40px] px-2.5 rounded-lg flex items-center gap-2.5 text-[14.5px] text-[var(--fg)]/90 hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                      >
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: `var(${domain.accentVar})` }}
                        />
                        <span className="flex-1">{course.title}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--muted)]" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>

                <div className="border-t border-[var(--border)] px-2 py-2">
                  <button
                    type="button"
                    data-menu-item
                    role="menuitem"
                    onClick={go(onNavigateAbout)}
                    className="learn-focus w-full text-left min-h-[40px] px-2.5 rounded-lg flex items-center text-[14.5px] text-[var(--fg)]/90 hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                  >
                    About Learn
                  </button>
                  <button
                    type="button"
                    data-menu-item
                    role="menuitem"
                    onClick={go(onNavigateProfile)}
                    className="learn-focus w-full text-left min-h-[40px] px-2.5 rounded-lg flex items-center gap-2 text-[14px] text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                  >
                    <Settings2 className="w-3.5 h-3.5" strokeWidth={1.9} aria-hidden="true" />
                    {user ? 'Profile & progress' : 'Profile, progress & sign in'}
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <EclipseThemeToggle />
        </div>
      </div>
    </header>
  );
}
