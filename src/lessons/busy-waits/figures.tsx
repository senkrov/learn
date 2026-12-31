import { Band, Curve, Dot, Figure, Ghost, Handle, Plot, RuleX, fmt, useDerived, useEstimate } from '../../kit';
import { averageWait, type Clinic } from './busyWaitsMath';
import { BASE, CALM_PCT } from './model';

const Y_MAX = 120;

/** Average wait vs how busy. Before the guess: only the calm half. After: the full climb. */
export function WaitCurveFigure() {
  const k = useDerived<Clinic>();
  const guess = useEstimate('bw-guess');
  const wait = (x: number) => averageWait(x, k.visitMin);
  // Busy level where the curve leaves the top of the chart.
  const edge = (100 * Y_MAX) / (Y_MAX + k.visitMin);
  const guessed = guess !== undefined;

  return (
    <Figure
      label={
        guessed
          ? `At ${k.busyPct}% busy the average wait is ${k.waitMin} minutes`
          : `At half busy the average wait is ${fmt(wait(50))} minutes; the clinic is ${BASE.busyPct}% busy`
      }
      title="Average wait at each level of busy"
      readout={
        guessed
          ? [
              { label: 'average wait', value: `${fmt(k.waitMin)} min`, tone: 'accent' },
              { label: 'same as', value: `${fmt(k.visits, { d: Number.isInteger(k.visits) || k.visits >= 10 ? 0 : 1 })} visits`, tone: 'secondary' },
            ]
          : [{ label: 'each visit', value: `${k.visitMin} min` }]
      }
    >
      <Plot
        x={{ domain: [0, 100], ticks: [0, 20, 40, 60, 80, 100], format: (v) => `${v}%`, label: 'how busy' }}
        y={{ domain: [0, Y_MAX], ticks: [0, 30, 60, 90, 120], label: 'wait (min)' }}
      >
        {guessed ? (
          <>
            <Band x0={CALM_PCT} x1={100} tone="warn" opacity={0.08} />
            <Curve fn={wait} to={edge} width={3} />
            <Ghost x={BASE.busyPct} y={guess} label="your guess" />
            <Handle p="busyPct" axis="x" at={wait(k.busyPct)} />
          </>
        ) : (
          <>
            <Curve fn={wait} to={50} width={3} />
            <Dot x={50} y={wait(50)} label={`${fmt(wait(50))} min`} labelSide="above" />
            <RuleX x={BASE.busyPct} label="your clinic" />
          </>
        )}
      </Plot>
    </Figure>
  );
}
