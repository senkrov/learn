import { useCallback, useEffect, useState } from 'react';
import type { PillarId } from '../types/curriculum';

export type AppRoute =
  | { kind: 'pillar'; pillarId: PillarId }
  | { kind: 'lesson'; slug: string };

const VALID_FILTERS: readonly PillarId[] = ['all', 'physics', 'health', 'money', 'time', 'ai'];

export function parseHashRoute(hash: string): AppRoute {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) {
    return { kind: 'pillar', pillarId: 'all' };
  }

  const segments = cleaned.split('/').filter(Boolean);
  if (segments[0] === 'lesson' && segments[1]) {
    return { kind: 'lesson', slug: decodeURIComponent(segments[1]) };
  }

  if (VALID_FILTERS.includes(segments[0] as PillarId)) {
    return { kind: 'pillar', pillarId: segments[0] as PillarId };
  }

  return { kind: 'pillar', pillarId: 'all' };
}

export function buildPillarHash(pillarId: PillarId): string {
  return pillarId === 'all' ? '#/' : `#/${pillarId}`;
}

export function buildLessonHash(slug: string): string {
  return `#/lesson/${encodeURIComponent(slug)}`;
}

export function useHashRoute() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined'
      ? parseHashRoute(window.location.hash)
      : { kind: 'pillar', pillarId: 'all' }
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateToPillar = useCallback((pillarId: PillarId) => {
    const nextHash = buildPillarHash(pillarId);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute({ kind: 'pillar', pillarId });
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const navigateToLesson = useCallback((slug: string) => {
    const nextHash = buildLessonHash(slug);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute({ kind: 'lesson', slug });
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  return { route, navigateToPillar, navigateToLesson };
}
