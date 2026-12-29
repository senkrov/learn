import { useEffect, useRef, type RefObject } from 'react';
import { clamp } from './spring';

export interface ScrollChoreographyState {
  /** Global 0..1 progress down the lesson scroll container. */
  progress: number;
  /** Continuous act coordinate (`0.0` at Act I anchor .. `N-1` at Act N anchor). */
  sceneFloat: number;
  /** Nearest discrete chapter index for subtle CSS active typography styling. */
  activeAct: number;
}

/**
 * Continuously maps `[data-waypoint]` editorial section positions against the viewport
 * reading focal line so scrolling forward/backward morphs the 60fps canvas smoothly.
 */
export function useScrollChoreography(
  containerRef: RefObject<HTMLElement | null>,
  waypointCount: number,
  onChange?: (state: ScrollChoreographyState) => void
): RefObject<ScrollChoreographyState> {
  const stateRef = useRef<ScrollChoreographyState>({
    progress: 0,
    sceneFloat: 0,
    activeAct: 0,
  });
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    let rafId = 0;

    const measure = () => {
      rafId = 0;
      const container = containerRef.current;
      if (!container) return;

      const isDesktop = window.innerWidth >= 1024;
      const focalY = isDesktop ? window.innerHeight * 0.42 : window.innerHeight * 0.72;
      const waypoints = Array.from(
        container.querySelectorAll<HTMLElement>('[data-waypoint]')
      );

      let sceneFloat = 0;
      if (waypoints.length >= 2) {
        const centers = waypoints.map((el) => {
          const r = el.getBoundingClientRect();
          return r.top + r.height * 0.34;
        });

        if (focalY <= centers[0]) {
          sceneFloat = 0;
        } else if (focalY >= centers[centers.length - 1]) {
          sceneFloat = centers.length - 1;
        } else {
          for (let i = 0; i < centers.length - 1; i += 1) {
            const c0 = centers[i];
            const c1 = centers[i + 1];
            if (focalY >= c0 && focalY <= c1) {
              const span = Math.max(1, c1 - c0);
              sceneFloat = i + clamp((focalY - c0) / span, 0, 1);
              break;
            }
          }
        }
      }

      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = clamp(window.scrollY / maxScroll, 0, 1);
      const activeAct = clamp(Math.round(sceneFloat), 0, Math.max(0, waypointCount - 1));

      const prev = stateRef.current;
      stateRef.current = { progress, sceneFloat, activeAct };

      if (
        prev.activeAct !== activeAct ||
        Math.abs(prev.progress - progress) > 0.002 ||
        Math.abs(prev.sceneFloat - sceneFloat) > 0.002
      ) {
        onChangeRef.current?.(stateRef.current);
      }
    };

    const schedule = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(measure);
      }
    };

    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [containerRef, waypointCount]);

  return stateRef;
}
