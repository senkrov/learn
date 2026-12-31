import { DotGrid, Figure, useDerived, useEstimate } from '../../kit';
import type { Trips } from './otherLineMath';

/** 100 shopping trips. Before the guess: just the trips. After: how often your line wins. */
export function TripsFigure() {
  const k = useDerived<Trips>();
  const guessed = useEstimate('ol-guess') !== undefined;

  return guessed ? (
    <Figure
      label={`Out of ${k.trips} trips with ${k.lines} lines, your line is fastest ${k.wins} times and another line wins ${k.losses} times`}
      title={`${k.trips} shopping trips, ${k.lines} lines each time`}
      readout={[
        { label: 'yours is fastest', value: `${k.wins}`, tone: 'pass' },
        { label: 'another line wins', value: `${k.losses}`, tone: 'secondary' },
      ]}
    >
      <DotGrid
        total={k.trips}
        groups={[
          { n: k.wins, tone: 'pass' },
          { n: k.losses, tone: 'secondary' },
        ]}
      />
    </Figure>
  ) : (
    <Figure
      label={`${k.trips} shopping trips, ${k.lines} lines to choose from each time`}
      title={`${k.trips} shopping trips, ${k.lines} lines each time`}
      readout={[{ label: 'lines to pick from', value: `${k.lines}` }]}
    >
      <DotGrid total={k.trips} groups={[{ n: k.trips, tone: 'muted', faint: true }]} />
    </Figure>
  );
}
