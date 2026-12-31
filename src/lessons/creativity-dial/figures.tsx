import { Bars, Figure, fmt, useDerived, useEstimate } from '../../kit';
import type { Dial } from './creativityDialMath';
import { BASE } from './model';

const pct = (v: number) =>
  v > 0 && v < 0.1 ? '<0.1%' : fmt(v, { d: v > 0 && v < 1 ? 1 : 0, suffix: '%' });

/** Chances for each next dinner pick. After the guess: how often "pasta" wins all 5 asks. */
export function NextWordFigure() {
  const k = useDerived<Dial>();
  const guessed = useEstimate('cd-guess') !== undefined;

  const readout = [{ label: 'pasta', value: pct(k.topPct), tone: 'accent' as const }];
  if (guessed) readout.push({ label: `pasta all ${BASE.asks} times`, value: pct(k.allSamePct), tone: 'accent' as const });

  return (
    <Figure
      label={`Chances after "Tonight let's cook": ${k.words.map((w) => `${w.word} ${pct(w.pct)}`).join(', ')}`}
      title="Tonight let’s cook …"
      readout={readout}
    >
      <Bars
        max={100}
        items={k.words.map((w, i) => ({
          id: w.word,
          label: w.word,
          value: w.pct,
          display: pct(w.pct),
          tone: i === 0 ? 'accent' : 'secondary',
        }))}
      />
    </Figure>
  );
}
