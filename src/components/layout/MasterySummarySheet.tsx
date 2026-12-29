import { getAllAvailableLessons } from '../../data/curriculum';
import { getLessonMastery } from '../../lib/progressStore';
import { useProgress } from '../../lib/progressContext';

/**
 * Clean 1-page editorial Learn Mastery Summary rendered exclusively for `@media print`.
 */
export function MasterySummarySheet() {
  const { activeLearner } = useProgress();
  const contexts = getAllAvailableLessons();
  const masteries = contexts.map(({ domain, lesson }) => ({
    domain,
    lesson,
    mastery: getLessonMastery(activeLearner, lesson),
  }));
  const completedCount = masteries.filter((m) => m.mastery.isComplete).length;
  const dateLabel = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="learn-print-only text-[#141312] bg-white">
      <header className="pb-3 mb-4 border-b-2 border-[#141312] flex items-end justify-between gap-4">
        <div>
          <div className="font-serif-editorial text-[21pt] font-semibold leading-tight">
            Learn
          </div>
          <div className="text-[9.5pt] text-[#4A4742] mt-0.5">
            Mastery &amp; Mental-Model Summary
          </div>
        </div>
        <div className="text-right font-mono-tabular text-[9pt]">
          <div className="font-semibold text-[10.5pt]">{activeLearner.name}</div>
          <div className="text-[#4A4742]">{dateLabel}</div>
          <div className="mt-0.5">{`${completedCount}/${contexts.length} Completed`}</div>
        </div>
      </header>

      <table className="w-full border-collapse text-[9.5pt]">
        <thead>
          <tr className="border-y border-[#9C9588] text-left font-mono-tabular text-[8.5pt] text-[#4A4742]">
            <th className="py-1.5 pr-2">#</th>
            <th className="py-1.5 pr-3">Lesson &amp; Takeaway</th>
            <th className="py-1.5 pr-3">Domain</th>
            <th className="py-1.5 text-right">Status</th>
          </tr>
        </thead>
        <tbody>
          {masteries.map(({ domain, lesson, mastery }) => (
            <tr key={lesson.id} className="border-b border-[#D5CFC4]">
              <td className="py-2 pr-2 font-mono-tabular text-[#4A4742] align-top">
                {lesson.number}
              </td>
              <td className="py-2 pr-3 align-top">
                <div className="font-medium">{lesson.title}</div>
                <div className="text-[8.2pt] leading-snug text-[#4A4742] mt-0.5">
                  {lesson.pocketRule}
                </div>
              </td>
              <td className="py-2 pr-3 text-[#4A4742] align-top whitespace-nowrap">
                {domain.shortTitle}
              </td>
              <td className="py-2 text-right font-mono-tabular font-semibold whitespace-nowrap align-top">
                {mastery.isComplete
                  ? '[x] Mastered (2/2)'
                  : `[ ] ${mastery.passed}/${mastery.total}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer className="mt-6 pt-2 border-t border-[#D5CFC4] flex items-center justify-between font-mono-tabular text-[8pt] text-[#4A4742]">
        <span>learn.senkrov.com</span>
        <span>Learn</span>
      </footer>
    </div>
  );
}
