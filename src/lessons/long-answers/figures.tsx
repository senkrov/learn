import { DotGrid, Figure, fmt, useDerived, useEstimate } from '../../kit';
import type { Answers } from './longAnswersMath';
import { BASE } from './model';

/** 100 answers. Before the guess: just the answers. After: which have no mistakes. */
export function AnswersFigure() {
  const k = useDerived<Answers>();
  const guessed = useEstimate('la-guess') !== undefined;

  return guessed ? (
    <Figure
      label={`Of ${k.total} answers with ${k.facts} facts each, ${k.fullyRight} are fully right and ${k.withMistake} have a mistake`}
      title={`${k.total} answers, ${fmt(k.facts)} facts each`}
      readout={[
        { label: 'fully right', value: fmt(k.fullyRight), tone: 'pass' },
        { label: 'have a mistake', value: fmt(k.withMistake), tone: 'secondary' },
      ]}
    >
      <DotGrid
        total={k.total}
        groups={[
          { n: k.fullyRight, tone: 'pass' },
          { n: k.withMistake, tone: 'secondary' },
        ]}
      />
    </Figure>
  ) : (
    <Figure
      label={`${k.total} AI answers with ${k.facts} facts each`}
      title={`${k.total} answers, ${fmt(k.facts)} facts each`}
      readout={[{ label: 'each fact right', value: `${BASE.perFactPct}%`, tone: 'pass' }]}
    >
      <DotGrid total={k.total} groups={[{ n: k.total, tone: 'muted', faint: true }]} />
    </Figure>
  );
}
