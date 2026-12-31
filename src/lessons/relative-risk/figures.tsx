import { DotGrid, Figure, fmt, useDerived, useEstimate } from '../../kit';
import type { RiskCrowd } from './relativeRiskMath';

/** 1,000 people. Before the guess: who gets it anyway. After: the extra cases from doubling. */
export function RiskFigure() {
  const k = useDerived<RiskCrowd>();
  const guessed = useEstimate('rr-guess') !== undefined;

  return guessed ? (
    <Figure
      label={`${fmt(k.population)} people at double the risk: ${k.anyway} would get it anyway, ${k.extra} extra`}
      title="If the risk doubles"
      readout={[
        { label: 'anyway', value: fmt(k.anyway), tone: 'accent' },
        { label: 'extra', value: fmt(k.extra), tone: 'secondary' },
        { label: 'fine either way', value: fmt(k.fine), tone: 'muted' },
      ]}
    >
      <DotGrid
        total={k.population}
        groups={[
          { n: k.anyway, tone: 'accent' },
          { n: k.extra, tone: 'secondary' },
          { n: k.fine, tone: 'muted', faint: true },
        ]}
      />
    </Figure>
  ) : (
    <Figure
      label={`${fmt(k.population)} people, ${k.anyway} would get it anyway`}
      title={`${fmt(k.population)} coffee drinkers`}
      readout={[{ label: 'would get it anyway', value: fmt(k.anyway), tone: 'accent' }]}
    >
      <DotGrid
        total={k.population}
        groups={[
          { n: k.anyway, tone: 'accent' },
          { n: k.population - k.anyway, tone: 'muted', faint: true },
        ]}
      />
    </Figure>
  );
}
