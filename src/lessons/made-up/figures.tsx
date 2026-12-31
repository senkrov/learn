import { Bars, Figure, fmt, useDerived, useEstimate } from '../../kit';
import type { Chances } from './madeUpMath';

const pct = (v: number) => fmt(v, { suffix: '%' });

/** Five plausible return rules. Before the guess: just the options. After: chances from memory vs with receipt. */
export function PolicyFigure() {
  const k = useDerived<Chances>();
  const guessed = useEstimate('mu-guess') !== undefined;

  if (!guessed) {
    return (
      <Figure label={`${k.names.length} common return policies that all sound believable`} title="Policies that sound normal">
        <Bars max={100} items={k.names.map((n) => ({ id: n.name, label: n.name, value: 0, display: '?', tone: 'muted' }))} />
      </Figure>
    );
  }

  return (
    <Figure
      label={`${k.withSource ? 'With the receipt pasted in' : 'From memory'}: true policy ${pct(k.rightPct)}, wrong guess ${pct(k.madeUpPct)}`}
      title={k.withSource ? 'Chances, with your receipt pasted in' : 'Chances, guessing from memory'}
      readout={[
        { label: 'your real policy', value: pct(k.rightPct), tone: 'pass' },
        { label: 'confident wrong guess', value: pct(k.madeUpPct), tone: 'secondary' },
      ]}
    >
      <Bars
        max={100}
        items={k.names.map((n) => ({
          id: n.name,
          label: n.right ? `✓ ${n.name}` : n.name,
          value: n.pct,
          display: pct(n.pct),
          tone: n.right ? 'pass' : 'secondary',
        }))}
      />
    </Figure>
  );
}
