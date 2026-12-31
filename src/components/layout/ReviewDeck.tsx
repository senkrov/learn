import { useMemo, useState } from 'react';
import { getAllAvailableLessons } from '../../data/curriculum';
import { makeRecallItem, RecallCard } from '../../kit';
import { useProgress } from '../../lib/progressContext';
import { dueCardKeys, nextDueDate } from '../../lib/review';
import { getLessonModel } from '../../lessons/registry';

function relativeDay(iso: string): string {
  const days = Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}

/**
 * Spaced-retrieval deck on the home page. Each card regenerates its numbers from
 * the lesson model, so learners recall the mechanism rather than a memorized answer.
 */
export function ReviewDeck() {
  const { activeLearner } = useProgress();
  const cards = activeLearner.review;
  // Snapshot the due queue once per mount so answering a card doesn't reorder the session.
  const [queue] = useState(() =>
    dueCardKeys(cards).filter((k) => {
      const [lab, pid] = k.split(':');
      return Boolean(getLessonModel(lab)?.recall.some((p) => p.id === pid));
    })
  );
  const [pos, setPos] = useState(0);

  const titles = useMemo(() => {
    const map: Record<string, string> = {};
    for (const { lesson } of getAllAvailableLessons()) map[lesson.labId] = lesson.title;
    return map;
  }, []);

  if (!cards || Object.keys(cards).length === 0) return null;

  const key = queue[pos];
  if (!key) {
    const next = nextDueDate(cards);
    return (
      <p className="mb-10 text-[13px] text-[var(--muted)] font-mono-tabular">
        {queue.length > 0 ? 'Review done for now' : 'Nothing to review'}
        {next ? ` · next ${relativeDay(next)}` : ''}
      </p>
    );
  }

  const [labId, promptId] = key.split(':');
  const prompt = getLessonModel(labId)?.recall.find((p) => p.id === promptId);
  if (!prompt) {
    return null;
  }

  return (
    <section aria-label="Spaced review" className="mb-12 max-w-[60ch]">
      <div className="flex items-baseline justify-between gap-4 mb-1">
        <h2 className="font-serif-editorial text-[1.3rem] font-medium text-[var(--fg)]">Review</h2>
        <span className="font-mono-tabular text-[12px] text-[var(--muted)]">
          {`${pos + 1} of ${queue.length} · ${titles[labId] ?? labId}`}
        </span>
      </div>
      <ReviewItem key={key} cardKey={key} seen={cards[key]?.seen ?? 0} prompt={prompt} onNext={() => setPos((p) => p + 1)} />
    </section>
  );
}

function ReviewItem({
  cardKey,
  seen,
  prompt,
  onNext,
}: {
  cardKey: string;
  seen: number;
  prompt: Parameters<typeof makeRecallItem>[0];
  onNext: () => void;
}) {
  const [item] = useState(() => makeRecallItem(prompt, cardKey, seen));
  return <RecallCard cardKey={cardKey} item={item} onNext={onNext} />;
}
