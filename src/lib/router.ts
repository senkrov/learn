import { useCallback, useEffect, useState } from 'react';
import type { CourseId } from '../types/curriculum';

export type AppRoute =
  | { kind: 'home' }
  | { kind: 'course'; courseId: CourseId }
  | { kind: 'lesson'; slug: string }
  | { kind: 'about' }
  | { kind: 'profile' }
  | { kind: 'verify-email'; token: string }
  | { kind: 'reset-password'; token: string };

const VALID_COURSES: readonly CourseId[] = ['physics', 'math', 'biology', 'ai'];

export function parseHashRoute(hash: string): AppRoute {
  const raw = hash.replace(/^#\/?/, '').trim();
  if (!raw) {
    return { kind: 'home' };
  }

  const qIdx = raw.indexOf('?');
  const pathPart = qIdx === -1 ? raw : raw.slice(0, qIdx);
  const queryPart = qIdx === -1 ? '' : raw.slice(qIdx + 1);
  const params = new URLSearchParams(queryPart);

  const segments = pathPart.split('/').filter(Boolean);
  if (segments[0] === 'about') {
    return { kind: 'about' };
  }

  if (segments[0] === 'profile') {
    return { kind: 'profile' };
  }

  if (segments[0] === 'verify-email') {
    return { kind: 'verify-email', token: params.get('token') ?? '' };
  }

  if (segments[0] === 'reset-password') {
    return { kind: 'reset-password', token: params.get('token') ?? '' };
  }

  if (segments[0] === 'lesson' && segments[1]) {
    return { kind: 'lesson', slug: decodeURIComponent(segments[1]) };
  }

  if (segments[0] === 'course' && segments[1] && VALID_COURSES.includes(segments[1] as CourseId)) {
    return { kind: 'course', courseId: segments[1] as CourseId };
  }

  if (VALID_COURSES.includes(segments[0] as CourseId)) {
    return { kind: 'course', courseId: segments[0] as CourseId };
  }

  return { kind: 'home' };
}

export function buildHomeHash(): string {
  return '#/';
}

export function buildCourseHash(courseId: CourseId): string {
  return `#/course/${courseId}`;
}

export function buildLessonHash(slug: string): string {
  return `#/lesson/${encodeURIComponent(slug)}`;
}

export function buildAboutHash(): string {
  return '#/about';
}

export function buildProfileHash(): string {
  return '#/profile';
}

export function useHashRoute() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { kind: 'home' }
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextHash: string, fallbackRoute: AppRoute) => {
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute(fallbackRoute);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const navigateHome = useCallback(() => navigate(buildHomeHash(), { kind: 'home' }), [navigate]);
  const navigateToCourse = useCallback(
    (courseId: CourseId) => navigate(buildCourseHash(courseId), { kind: 'course', courseId }),
    [navigate]
  );
  const navigateToLesson = useCallback(
    (slug: string) => navigate(buildLessonHash(slug), { kind: 'lesson', slug }),
    [navigate]
  );
  const navigateToAbout = useCallback(() => navigate(buildAboutHash(), { kind: 'about' }), [navigate]);
  const navigateToProfile = useCallback(() => navigate(buildProfileHash(), { kind: 'profile' }), [navigate]);

  return {
    route,
    navigateHome,
    navigateToCourse,
    navigateToLesson,
    navigateToAbout,
    navigateToProfile,
  };
}
