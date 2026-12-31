import { Suspense } from 'react';
import { getDomainById, getLessonContextBySlug, type LessonContext } from './data/curriculum';
import { AuthProvider } from './lib/authContext';
import { ProgressProvider } from './lib/progressContext';
import { useHashRoute } from './lib/router';
import { TopBar } from './components/layout/TopBar';
import { Footer } from './components/layout/Footer';
import { HomeLabsView } from './components/layout/HomeLabsView';
import { CourseView } from './components/layout/CourseView';
import { AboutView } from './components/layout/AboutView';
import { LegalView } from './components/layout/LegalView';
import { ProfileView } from './components/layout/ProfileView';
import { ResetPasswordView, VerifyEmailView } from './components/layout/AuthActionViews';
import { XpToast } from './components/ui/XpToast';
import { MasterySummarySheet } from './components/layout/MasterySummarySheet';
import { LessonPage, mdxComponents } from './kit';
import { PlaceholderLessonPage } from './kit/PlaceholderLesson';
import { getLessonContent, getLessonModel } from './lessons/registry';
import type { CourseId } from './types/curriculum';

function renderActiveLab(
  ctx: LessonContext,
  onBackToCourse: (courseId: CourseId) => void,
  onSelectLesson: (slug: string) => void
) {
  if (ctx.lesson.status === 'placeholder') {
    return (
      <PlaceholderLessonPage
        key={ctx.lesson.id}
        lesson={ctx.lesson}
        course={ctx.course}
        domain={ctx.domain}
        nextLesson={ctx.nextLesson}
        onBackToCourse={() => onBackToCourse(ctx.lesson.courseId)}
        onSelectLesson={onSelectLesson}
      />
    );
  }

  const model = getLessonModel(ctx.lesson.labId);
  const Content = getLessonContent(ctx.lesson.labId);
  if (!model || !Content) {
    return (
      <PlaceholderLessonPage
        key={ctx.lesson.id}
        lesson={ctx.lesson}
        course={ctx.course}
        domain={ctx.domain}
        nextLesson={ctx.nextLesson}
        onBackToCourse={() => onBackToCourse(ctx.lesson.courseId)}
        onSelectLesson={onSelectLesson}
      />
    );
  }

  return (
    <Suspense fallback={<div className="flex-1 bg-[var(--bg)]" />}>
      <LessonPage
        key={ctx.lesson.id}
        lesson={ctx.lesson}
        domain={ctx.domain}
        nextLesson={ctx.nextLesson}
        labId={ctx.lesson.labId}
        model={model}
        Content={Content}
        components={mdxComponents}
        onBack={() => onBackToCourse(ctx.lesson.courseId)}
        onSelectLesson={onSelectLesson}
      />
    </Suspense>
  );
}

function LearnShell() {
  const {
    route,
    navigateHome,
    navigateToCourse,
    navigateToLesson,
    navigateToAbout,
    navigateToProfile,
  } = useHashRoute();

  const lessonCtx = route.kind === 'lesson' ? getLessonContextBySlug(route.slug) : undefined;
  const activeCourseId: CourseId | undefined = lessonCtx
    ? lessonCtx.lesson.courseId
    : route.kind === 'course'
      ? route.courseId
      : undefined;

  const activeDomain = activeCourseId ? getDomainById(activeCourseId) : null;
  const activeAccentVar = activeDomain ? activeDomain.accentVar : '--accent-physics';
  const activeAccentSoftVar = activeDomain ? activeDomain.accentSoftVar : '--accent-physics-soft';

  return (
    <>
      <div
        className="learn-screen-only min-h-dvh flex flex-col bg-[var(--bg)] text-[var(--fg)]"
        style={{
          ['--accent-active' as string]: `var(${activeAccentVar})`,
          ['--accent-active-soft' as string]: `var(${activeAccentSoftVar})`,
        }}
      >
        <TopBar
          route={route}
          onNavigateHome={navigateHome}
          onSelectCourse={navigateToCourse}
          onNavigateAbout={navigateToAbout}
          onNavigateProfile={navigateToProfile}
          onSelectLesson={navigateToLesson}
        />

        <div className="flex-1 flex flex-col">
          {lessonCtx ? (
            renderActiveLab(lessonCtx, navigateToCourse, navigateToLesson)
          ) : route.kind === 'course' ? (
            <CourseView
              courseId={route.courseId}
              onBackHome={navigateHome}
              onSelectLesson={navigateToLesson}
            />
          ) : route.kind === 'about' ? (
            <AboutView
              onSelectCourse={navigateToCourse}
              onStartLiveLesson={() => navigateToLesson('position-velocity-and-acceleration')}
            />
          ) : route.kind === 'privacy' || route.kind === 'terms' ? (
            <LegalView key={route.kind} kind={route.kind} />
          ) : route.kind === 'profile' ? (
            <ProfileView
              onSelectCourse={navigateToCourse}
              onSelectLesson={navigateToLesson}
            />
          ) : route.kind === 'verify-email' ? (
            <VerifyEmailView
              token={route.token}
              onNavigateProfile={navigateToProfile}
              onNavigateHome={navigateHome}
            />
          ) : route.kind === 'reset-password' ? (
            <ResetPasswordView
              token={route.token}
              onNavigateProfile={navigateToProfile}
              onNavigateHome={navigateHome}
            />
          ) : (
            <HomeLabsView
              onSelectCourse={navigateToCourse}
              onSelectLesson={navigateToLesson}
              onNavigateAbout={navigateToAbout}
            />
          )}
        </div>

        <Footer
          onNavigateAbout={navigateToAbout}
          onNavigateProfile={navigateToProfile}
        />

        <XpToast />
      </div>

      {/* 1-Page Print Summary (`@media print`) */}
      <MasterySummarySheet />
    </>
  );
}

export default function App() {
  return (
    <ProgressProvider>
      <AuthProvider>
        <LearnShell />
      </AuthProvider>
    </ProgressProvider>
  );
}
