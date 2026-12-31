import { Curve, Dot, Figure, Plot, fmt, useDerived, useEstimate } from '../../kit';
import { balanceCurve, putInBy } from './startEarlyMath';
import { BASE, type StartEarly } from './model';

const usd = (v: number) => fmt(v, { prefix: '$' });
const k = (v: number) => (v === 0 ? '$0' : `$${fmt(v / 1000)}k`);

/** Ana (early) vs Ben (late). Before the guess: what each puts in. After: what each has at 65. */
export function SaversFigure() {
  const s = useDerived<StartEarly>();
  const guessed = useEstimate('se-guess') !== undefined;
  const lateYears = BASE.endAge - BASE.lateStart;
  const x = { domain: [BASE.earlyStart, BASE.endAge] as [number, number], label: 'age', ticks: [25, 35, 45, 55, 65] };
  const anaIn = (a: number) => putInBy(BASE.yearly, BASE.earlyStart, s.years, a);
  const benIn = (a: number) => putInBy(BASE.yearly, BASE.lateStart, lateYears, a);

  if (!guessed) {
    const yMax = Math.max(160000, Math.ceil((Math.max(s.earlyIn, s.lateIn) * 1.1) / 20000) * 20000);
    return (
      <Figure
        label={`Money put in: Ana ${usd(s.earlyIn)}, Ben ${usd(s.lateIn)}`}
        title="Money each one puts in"
        readout={[
          { label: 'Ana', value: usd(s.earlyIn), tone: 'pass' },
          { label: 'Ben', value: usd(s.lateIn), tone: 'secondary' },
        ]}
      >
        <Plot x={x} y={{ domain: [0, yMax], tickCount: 4, format: k }}>
          <Curve fn={anaIn} tone="pass" width={2.25} dashed samples={40} />
          <Curve fn={benIn} tone="secondary" width={2.25} dashed samples={40} />
          <Dot x={BASE.endAge} y={s.earlyIn} tone="pass" label="Ana" labelSide="above" />
          <Dot x={BASE.endAge} y={s.lateIn} tone="secondary" label="Ben" labelSide="above" />
        </Plot>
      </Figure>
    );
  }

  const top = Math.max(s.earlyEnd, s.lateEnd);
  const yMax = Math.ceil((top * 1.12) / 100000) * 100000;
  return (
    <Figure
      label={`At ${BASE.endAge}, Ana has ${usd(s.earlyEnd)} from ${usd(s.earlyIn)} put in; Ben has ${usd(s.lateEnd)} from ${usd(s.lateIn)}`}
      title={`What each one has at ${BASE.endAge}`}
      readout={[
        { label: 'Ana', value: usd(s.earlyEnd), tone: 'pass' },
        { label: 'Ben', value: usd(s.lateEnd), tone: 'secondary' },
      ]}
    >
      <Plot x={x} y={{ domain: [0, yMax], tickCount: 4, format: k }}>
        <Curve fn={anaIn} tone="pass" width={1.5} dashed samples={40} />
        <Curve fn={benIn} tone="secondary" width={1.5} dashed samples={40} />
        <Curve fn={(a) => balanceCurve(BASE.yearly, BASE.earlyStart, s.years, a, BASE.ratePct)} tone="pass" width={2.75} samples={40} />
        <Curve fn={(a) => balanceCurve(BASE.yearly, BASE.lateStart, lateYears, a, BASE.ratePct)} tone="secondary" width={2.75} samples={40} />
        <Dot x={BASE.endAge} y={s.earlyEnd} tone="pass" label="Ana" labelSide={s.earlyEnd >= s.lateEnd ? 'above' : 'below'} />
        <Dot x={BASE.endAge} y={s.lateEnd} tone="secondary" label="Ben" labelSide={s.earlyEnd >= s.lateEnd ? 'below' : 'above'} />
      </Plot>
    </Figure>
  );
}
