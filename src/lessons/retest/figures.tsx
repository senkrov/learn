import { DotGrid, Figure, useDerived, useEstimate, useParam } from '../../kit';
import type { Retest } from './retestMath';

/** Only the people who tested positive once. Before the guess: who is real. After: who is still positive. */
export function RetestFigure() {
  const k = useDerived<Retest>();
  const separate = useParam<boolean>('separate');
  const guessed = useEstimate('rt-guess') !== undefined;

  return guessed ? (
    <Figure
      label={`After ${separate ? 'a separate' : 'the same'} second test: ${k.real2} real and ${k.false2} false alarms still positive`}
      title={separate ? 'After a separate second test' : 'After the same test again'}
      readout={[
        { label: 'really sick', value: String(k.real2), tone: 'pass' },
        { label: 'false alarms', value: String(k.false2), tone: 'secondary' },
      ]}
    >
      <DotGrid
        total={k.positives1}
        groups={[
          { n: k.real2, tone: 'pass' },
          { n: k.realDropped, tone: 'pass', faint: true },
          { n: k.false2, tone: 'secondary' },
          { n: k.falseDropped, tone: 'secondary', faint: true },
        ]}
      />
    </Figure>
  ) : (
    <Figure
      label={`${k.positives1} people tested positive once: ${k.real1} really sick and ${k.false1} false alarms`}
      title={`The ${k.positives1} people who tested positive once`}
      readout={[
        { label: 'really sick', value: String(k.real1), tone: 'pass' },
        { label: 'false alarms', value: String(k.false1), tone: 'secondary' },
      ]}
    >
      <DotGrid
        total={k.positives1}
        groups={[
          { n: k.real1, tone: 'pass' },
          { n: k.false1, tone: 'secondary' },
        ]}
      />
    </Figure>
  );
}
