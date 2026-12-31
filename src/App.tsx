import { Suspense, useState } from 'react';
import { getDomainById, getLessonContextBySlug, type LessonContext } from './data/curriculum';
import { ProgressProvider } from './lib/progressContext';
import { useHashRoute } from './lib/router';
import { TopBar } from './components/layout/TopBar';
import { HomeLabsView } from './components/layout/HomeLabsView';
import { ProgressModal } from './components/layout/ProgressModal';
import { MasterySummarySheet } from './components/layout/MasterySummarySheet';
import { LessonPage, mdxComponents } from './kit';
import { getLessonContent, getLessonModel } from './lessons/registry';
import type { PillarId } from './types/curriculum';

function renderActiveLab(
  ctx: LessonContext,
  onBack: () => void,
  onSelectLesson: (slug: string) => void
) {
  const model = getLessonModel(ctx.lesson.labId);
  const Content = getLessonContent(ctx.lesson.labId);
  if (!model || !Content) {
    throw new Error(`Lesson "${ctx.lesson.labId}" is missing model.ts or lesson.mdx.`);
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
        onBack={onBack}
        onSelectLesson={onSelectLesson}
      />
    </Suspense>
  );
}

function LearnShell() {
  const { route, navigateToPillar, navigateToLesson } = useHashRoute();
  const [progressModalOpen, setProgressModalOpen] = useState(false);

  const lessonCtx = route.kind === 'lesson' ? getLessonContextBySlug(route.slug) : undefined;
  const isLessonRoute = Boolean(lessonCtx);

  const activeFilter: PillarId = lessonCtx
    ? lessonCtx.domain.id
    : route.kind === 'pillar'
      ? route.pillarId
      : 'all';

  const activeDomain = activeFilter === 'all' ? null : getDomainById(activeFilter);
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
          activePillarId={activeFilter}
          isLesson={isLessonRoute}
          onSelectPillar={navigateToPillar}
          onOpenProgress={() => setProgressModalOpen(true)}
        />

        <div className="flex-1 flex flex-col">
          {lessonCtx ? (
            renderActiveLab(lessonCtx, () => navigateToPillar('all'), navigateToLesson)
          ) : (
            <HomeLabsView
              activeFilter={activeFilter}
              onSelectPillar={navigateToPillar}
              onSelectLesson={navigateToLesson}
            />
          )}
        </div>

        <ProgressModal
          open={progressModalOpen}
          onClose={() => setProgressModalOpen(false)}
          onNavigateLesson={navigateToLesson}
        />
      </div>

      {/* 1-Page Print Summary (`@media print`) */}
      <MasterySummarySheet />
    </>
  );
}

export default function App() {
  return (
    <ProgressProvider>
      <LearnShell />
    </ProgressProvider>
  );
}
