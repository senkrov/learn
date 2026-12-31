import { Dot, Figure, Ghost, Plot, fmt, useDerived, useEstimate } from '../../kit';
import type { Line } from './lineWaitMath';

/**
 * Each dot is one person, on the row of the counter that will serve them.
 * Before the guess: just the people and you, front of the line on the left.
 * After: a minutes axis, you at the end, and the guess as a ghost.
 */
export function TimelineFigure() {
  const k = useDerived<Line>();
  const guess = useEstimate('lw-guess');
  const guessed = guess !== undefined;
  const xMax = k.totalMin + k.minutesEach;
  // Counter 1 on the top row.
  const rowY = (i: number) => k.counters - i;
  const ticks = Array.from({ length: Math.floor(xMax / k.minutesEach) + 1 }, (_, i) => i * k.minutesEach);
  const r = k.counters > 2 ? 8 : 10;

  return (
    <Figure
      label={
        guessed
          ? `${k.ahead} people at ${k.counters} counters; your turn comes after about ${k.waitMin} minutes`
          : `${k.ahead} people ahead of you, ${k.counters} counters open`
      }
      title={`${k.ahead} people ahead, ${k.counters} ${k.counters === 1 ? 'counter' : 'counters'} open`}
      readout={
        guessed
          ? [
              { label: 'each person', value: `${k.minutesEach} min` },
              { label: 'your turn in', value: `${fmt(k.waitMin)} min`, tone: 'accent' },
            ]
          : [{ label: 'each person', value: `${k.minutesEach} min` }]
      }
    >
      <Plot
        x={{
          domain: [-k.minutesEach * 0.6, xMax + k.minutesEach * 0.4],
          ticks: guessed ? ticks : [],
          label: guessed ? 'minutes from now' : 'later →',
        }}
        y={{ domain: [0.4, k.counters + 0.6], ticks: k.rows.map((_, i) => rowY(i)), format: (v) => `#${k.counters - v + 1}`, label: 'counter' }}
      >
        {k.rows.map((times, i) =>
          times.map((t, j) => <Dot key={`${i}-${j}`} x={t} y={rowY(i)} r={r} tone="muted" />)
        )}
        {guessed ? <Ghost x={Math.min(guess, xMax)} y={rowY(k.yourCounter)} label="guess" labelSide="below" /> : null}
        <Dot x={k.yourStart} y={rowY(k.yourCounter)} r={r} tone="accent" label="you" labelSide="above" />
      </Plot>
    </Figure>
  );
}
