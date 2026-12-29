import { useState } from 'react';
import { getDomainById, getLessonContextBySlug, type LessonContext } from './data/curriculum';
import { ProgressProvider } from './lib/progressContext';
import { useHashRoute } from './lib/router';
import { TopBar } from './components/layout/TopBar';
import { HomeLabsView } from './components/layout/HomeLabsView';
import { ProgressModal } from './components/layout/ProgressModal';
import { MasterySummarySheet } from './components/layout/MasterySummarySheet';
import { FalsePositiveLesson } from './lessons/false-positive-trap/FalsePositiveLesson';
import { QueueJamLesson } from './lessons/queue-jam/QueueJamLesson';
import { CompoundingLesson } from './lessons/compounding-cliff/CompoundingLesson';
import { LlmNextWordLesson } from './lessons/llm-next-word/LlmNextWordLesson';
import type { PillarId } from './types/curriculum';

function renderActiveLab(
  ctx: LessonContext,
  onBack: () => void,
  onSelectLesson: (slug: string) => void
) {
  const commonProps = {
    lesson: ctx.lesson,
    domain: ctx.domain,
    nextLesson: ctx.nextLesson,
    onBack,
    onSelectLesson,
  };

  switch (ctx.lesson.labId) {
    case 'false-positive-trap':
      return <FalsePositiveLesson key={ctx.lesson.id} {...commonProps} />;
    case 'queue-jam':
      return <QueueJamLesson key={ctx.lesson.id} {...commonProps} />;
    case 'compounding-cliff':
      return <CompoundingLesson key={ctx.lesson.id} {...commonProps} />;
    case 'llm-next-word':
      return <LlmNextWordLesson key={ctx.lesson.id} {...commonProps} />;
  }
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

  const activeAccentVar =
    activeFilter === 'all' ? '--accent-decisions' : getDomainById(activeFilter).accentVar;

  return (
    <>
      <div
        className="learn-screen-only min-h-dvh flex flex-col bg-[var(--bg)] text-[var(--fg)]"
        style={{ ['--accent-active' as string]: `var(${activeAccentVar})` }}
      >
        {!isLessonRoute ? (
          <TopBar
            activePillarId={activeFilter}
            onSelectPillar={navigateToPillar}
            onOpenProgress={() => setProgressModalOpen(true)}
          />
        ) : null}

        <div className="flex-1 flex flex-col">
          {lessonCtx ? (
            renderActiveLab(lessonCtx, () => navigateToPillar('all'), navigateToLesson)
          ) : (
            <HomeLabsView
              activeFilter={activeFilter}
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
