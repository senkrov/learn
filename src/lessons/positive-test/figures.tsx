import { DotGrid, Figure, fmt, useDerived, useEstimate } from '../../kit';
import type { Crowd } from './positiveTestMath';

/** 1,000 people. Before the guess: who has it. After: who tests positive. */
export function CrowdFigure() {
  const k = useDerived<Crowd>();
  const guessed = useEstimate('pt-guess') !== undefined;

  return guessed ? (
    <Figure
      label={`${fmt(k.positives)} positive results, ${k.caught} real and ${k.falseAlarms} false alarms`}
      title="Who tests positive"
      readout={[
        { label: 'really sick', value: fmt(k.caught), tone: 'pass' },
        { label: 'false alarms', value: fmt(k.falseAlarms), tone: 'secondary' },
      ]}
    >
      <DotGrid
        total={k.population}
        groups={[
          { n: k.caught, tone: 'pass' },
          { n: k.falseAlarms, tone: 'secondary' },
          { n: k.missed, tone: 'pass', faint: true },
          { n: k.cleared, tone: 'muted', faint: true },
        ]}
      />
    </Figure>
  ) : (
    <Figure
      label={`${fmt(k.population)} people, ${k.sick} have the condition`}
      title={`${fmt(k.population)} people`}
      readout={[{ label: 'have it', value: fmt(k.sick), tone: 'pass' }]}
    >
      <DotGrid
        total={k.population}
        groups={[
          { n: k.sick, tone: 'pass' },
          { n: k.healthy, tone: 'muted', faint: true },
        ]}
      />
    </Figure>
  );
}
