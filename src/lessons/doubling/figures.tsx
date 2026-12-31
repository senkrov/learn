import { Curve, Dot, Figure, Label, Plot, RuleY, fmt, useDerived, useEstimate } from '../../kit';
import { grow } from './doublingMath';
import { BASE, type Doubling } from './model';

const usd = (v: number) => fmt(v, { prefix: '$' });
const k = (v: number) => (v === 0 ? '$0' : v >= 1000 ? `$${fmt(v / 1000, { d: v % 1000 ? 1 : 0 })}k` : `$${v}`);
const yrs = (v: number) => fmt(v, { d: v < 20 ? 1 : 0 });

/** $1,000 over 30 years. Before the guess: the start and the "double" line. After: the curve and each doubling. */
export function DoublingFigure() {
  const d = useDerived<Doubling>();
  const guessed = useEstimate('db-guess') !== undefined;
  const x = { domain: [0, BASE.horizon] as [number, number], label: 'years', ticks: [0, 10, 20, 30] };
  const double = BASE.amount * 2;

  if (!guessed) {
    return (
      <Figure
        label={`${usd(BASE.amount)} today, growing ${d.rate}% a year. When does it reach ${usd(double)}?`}
        title={`${usd(BASE.amount)} growing ${d.rate}% a year`}
        readout={[{ label: 'goal', value: usd(double), tone: 'pass' }]}
      >
        <Plot x={x} y={{ domain: [0, 4000], ticks: [0, 1000, 2000, 3000, 4000], format: k }}>
          <RuleY y={double} tone="pass" label="double" />
          <Dot x={0} y={BASE.amount} tone="pass" r={6} label="today" labelSide="right" />
        </Plot>
      </Figure>
    );
  }

  const yMax = Math.max(2500, Math.ceil((d.end * 1.08) / 1000) * 1000);
  // Y ticks at each doubling ($1k, $2k, $4k, ...), skipping ones too close to read.
  const ticks = [0];
  for (let v = BASE.amount; v <= yMax; v *= 2) if (v - ticks[ticks.length - 1] >= yMax * 0.09) ticks.push(v);
  return (
    <Figure
      label={`At ${d.rate}% a year, money doubles every ${yrs(d.years)} years; ${usd(BASE.amount)} becomes ${usd(d.end)} in ${BASE.horizon} years`}
      title={`${usd(BASE.amount)} growing ${d.rate}% a year`}
      readout={[
        { label: 'doubles every', value: `${yrs(d.years)} years`, tone: 'pass' },
        { label: `after ${BASE.horizon} years`, value: usd(d.end), tone: 'fg' },
      ]}
    >
      <Plot x={x} y={{ domain: [0, yMax], ticks, format: k }}>
        <Curve fn={(t) => grow(BASE.amount, d.rate, t)} tone="pass" width={2.75} />
        <Dot x={0} y={BASE.amount} tone="pass" r={4} />
        {d.doublings.map((t, i) => {
          const v = BASE.amount * 2 ** (i + 1);
          const late = t > BASE.horizon - 3;
          return (
            <g key={i}>
              <Dot x={t} y={v} tone="accent" r={6} />
              <Label x={late ? t - 0.5 : t + 0.5} y={v} dy={late ? -10 : 18} anchor={late ? 'end' : 'start'} text={`×${2 ** (i + 1)}`} tone="accent" />
            </g>
          );
        })}
      </Plot>
    </Figure>
  );
}
