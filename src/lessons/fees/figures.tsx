import { Area, Curve, Dot, Figure, Label, Plot, fmt, useDerived, useEstimate } from '../../kit';
import { balance, type FeeCost } from './feesMath';
import { BASE } from './model';

const usd = (v: number) => fmt(v, { prefix: '$' });
const k = (v: number) => (v === 0 ? '$0' : `$${v / 1000}k`);
/** Year at which the curve labels sit. */
const LABEL_AT = 21;

/** $10,000 growing for 30 years. Before the guess: no fee. After: the fee's gap, shaded. */
export function FeeFigure() {
  const c = useDerived<FeeCost & { fee: number }>();
  const guessed = useEstimate('fe-guess') !== undefined;
  const grow = (t: number) => balance(BASE.amount, t, BASE.growthPct);
  const withFee = (t: number) => balance(BASE.amount, t, BASE.growthPct, c.fee);
  const axes = {
    x: { domain: [0, BASE.years] as [number, number], label: 'years', ticks: [0, 10, 20, 30] },
    y: { domain: [0, 80000] as [number, number], ticks: [0, 20000, 40000, 60000, 80000], format: k },
  };

  return guessed ? (
    <Figure
      label={`With a ${c.fee}% fee, ${usd(BASE.amount)} grows to ${usd(c.withFee)} instead of ${usd(c.noFee)}; the fee takes ${usd(c.lost)}`}
      title={`${usd(BASE.amount)} after ${BASE.years} years`}
      readout={[
        { label: 'lost to fees', value: usd(c.lost), tone: 'secondary' },
        { label: 'share', value: `${Math.round(c.sharePct)}%`, tone: 'secondary' },
      ]}
    >
      <Plot {...axes}>
        <Area fn={grow} base={withFee} tone="secondary" opacity={0.28} />
        <Curve fn={grow} tone="pass" width={2.5} />
        <Curve fn={withFee} tone="fg" width={2.5} />
        <Dot x={BASE.years} y={c.noFee} tone="pass" />
        <Dot x={BASE.years} y={c.withFee} tone="fg" />
        <Label x={LABEL_AT} y={grow(LABEL_AT)} text="no fee" tone="pass" anchor="end" dy={-10} />
        <Label x={LABEL_AT} y={withFee(LABEL_AT)} text="with fee" tone="fg" anchor="start" dy={20} />
      </Plot>
    </Figure>
  ) : (
    <Figure
      label={`${usd(BASE.amount)} growing ${BASE.growthPct}% a year becomes ${usd(c.noFee)} after ${BASE.years} years`}
      title={`${usd(BASE.amount)} growing ${BASE.growthPct}% a year`}
      readout={[{ label: `after ${BASE.years} years`, value: usd(c.noFee), tone: 'pass' }]}
    >
      <Plot {...axes}>
        <Curve fn={grow} tone="pass" width={2.5} />
        <Dot x={BASE.years} y={c.noFee} tone="pass" />
        <Label x={LABEL_AT} y={grow(LABEL_AT)} text="no fee" tone="pass" anchor="end" dy={-10} />
      </Plot>
    </Figure>
  );
}
