import { Animated, useAnimatedFrame, type AnimatedBeat } from '../../kit/animated';
import { easeInOut, lerp, motionAt, phase } from '../../kit/animatedTimeline';

/* ------------------------------------------------------------------ */
/* Shared drawing pieces                                               */
/* ------------------------------------------------------------------ */

const ACCENT = 'var(--accent-active)';
const ORANGE = 'var(--diagram-secondary)';
const FG = 'var(--fg)';
const MUTED = 'var(--muted)';
const BORDER = 'var(--border-strong)';

type Actor = 'car' | 'walker' | 'hero';
type Setting = 'street' | 'sidewalk' | 'level';

const fmtSpeed = (v: number) => {
  const r = Number.isFinite(v) ? Math.round(v * 10) / 10 : 0;
  return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toFixed(Number.isInteger(r) ? 0 : 1);
};
const fmtPos = (x: number) => {
  const r = Number.isFinite(x) ? Math.round(x) : 0;
  return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r);
};

function Car({ x, y, face = 1 }: { x: number; y: number; face?: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + face + ' 1)'}>
      <path d="M-30 0 L-30 -11 Q-30 -15 -25 -15 L-16 -15 L-9 -25 L12 -25 L20 -15 L26 -15 Q30 -15 30 -10 L30 0 Z" fill={ACCENT} />
      <path d="M-13 -16 L-7 -22 L2 -22 L2 -16 Z M5 -22 L11 -22 L17 -16 L5 -16 Z" fill="var(--bg)" opacity={0.85} />
      <circle cx={-17} cy={0} r={6} fill={FG} />
      <circle cx={17} cy={0} r={6} fill={FG} />
      <circle cx={-17} cy={0} r={2.5} fill="var(--bg)" />
      <circle cx={17} cy={0} r={2.5} fill="var(--bg)" />
    </g>
  );
}

function Walker({ x, y, face = 1, stride = 0 }: { x: number; y: number; face?: number; stride?: number }) {
  const swing = Math.sin(stride) * 7;
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + face + ' 1)'} stroke={ACCENT} strokeWidth={3.2} strokeLinecap="round" fill="none">
      <circle cx={0} cy={-46} r={6.5} fill={ACCENT} stroke="none" />
      <line x1={0} y1={-39} x2={0} y2={-20} />
      <line x1={0} y1={-34} x2={9} y2={-26} />
      <line x1={0} y1={-34} x2={-8} y2={-27} />
      <line x1={0} y1={-20} x2={swing} y2={0} />
      <line x1={0} y1={-20} x2={-swing} y2={0} />
    </g>
  );
}

function Hero({ x, y, face = 1, stride = 0, sprint = false }: { x: number; y: number; face?: number; stride?: number; sprint?: boolean }) {
  const swing = Math.sin(stride) * (sprint ? 10 : 7);
  const lean = sprint ? 8 : 0;
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + face + ' 1)'}>
      <g transform={'rotate(' + lean + ')'} stroke={ACCENT} strokeWidth={3.4} strokeLinecap="round" fill="none">
        <circle cx={0} cy={-44} r={7} fill={ACCENT} stroke="none" />
        <rect x={-6} y={-37} width={12} height={17} rx={4} fill={ACCENT} stroke="none" />
        <line x1={3} y1={-33} x2={10 + swing * 0.4} y2={-24} />
        <line x1={-3} y1={-33} x2={-9 - swing * 0.4} y2={-25} />
        <line x1={0} y1={-20} x2={swing} y2={0} />
        <line x1={0} y1={-20} x2={-swing} y2={0} />
      </g>
      {sprint ? (
        <g stroke={ACCENT} strokeWidth={2} strokeLinecap="round" opacity={0.55}>
          <line x1={-16} y1={-34} x2={-28} y2={-34} />
          <line x1={-14} y1={-26} x2={-24} y2={-26} />
        </g>
      ) : null}
    </g>
  );
}

function ActorShape({ kind, x, y, face = 1, stride = 0, sprint = false, scale = 1 }: { kind: Actor; x: number; y: number; face?: number; stride?: number; sprint?: boolean; scale?: number }) {
  let actor;
  if (kind === 'car') actor = <Car x={0} y={0} face={face} />;
  else if (kind === 'walker') actor = <Walker x={0} y={0} face={face} stride={stride} />;
  else actor = <Hero x={0} y={0} face={face} stride={stride} sprint={sprint} />;
  return <g transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}>{actor}</g>;
}

/** Horizontal arrow. Labels live in fixed rows above each scene. */
function Arrow({ x, y, dir, length, color }: { x: number; y: number; dir: 1 | -1; length: number; color: string }) {
  const len = Math.max(0, length);
  if (len < 2) return null;
  const tip = x + dir * len;
  const head = Math.min(9, len);
  return (
    <g>
      <line x1={x} y1={y} x2={tip - dir * Math.min(7, len)} y2={y} stroke={color} strokeWidth={3} strokeLinecap="round" />
      <path d={'M' + tip + ' ' + y + ' L' + (tip - dir * head) + ' ' + (y - 5.5) + ' L' + (tip - dir * head) + ' ' + (y + 5.5) + ' Z'} fill={color} />
    </g>
  );
}

function VerticalArrow({ x, y, dir, length, color }: { x: number; y: number; dir: -1 | 1; length: number; color: string }) {
  if (length < 2) return null;
  const tip = y + dir * length;
  const head = Math.min(9, length);
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={tip - dir * head * 0.7} stroke={color} strokeWidth={3} strokeLinecap="round" />
      <path d={'M' + x + ' ' + tip + ' L' + (x - 5.5) + ' ' + (tip - dir * head) + ' L' + (x + 5.5) + ' ' + (tip - dir * head) + ' Z'} fill={color} />
    </g>
  );
}

function Label({ x, y, children, color = FG, size, anchor = 'middle', weight = 600 }: {
  x: number; y: number; children: React.ReactNode; color?: string; size?: number;
  anchor?: 'start' | 'middle' | 'end'; weight?: number;
}) {
  const { compact } = useAnimatedFrame();
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size ?? (compact ? 16 : 15)} fontWeight={weight} fill={color}>
      {children}
    </text>
  );
}

function useSceneSize() {
  const { compact } = useAnimatedFrame();
  const width = compact ? 380 : 640;
  return { compact, width, center: width / 2 };
}

/** Ground line with meter labels placed below the surface. */
function Ground({ setting, xOf, min, max, y, step = 5 }: {
  setting: Setting; xOf: (m: number) => number; min: number; max: number; y: number; step?: number;
}) {
  const { compact, width } = useSceneSize();
  const ticks: number[] = [];
  for (let m = min; m <= max; m += 5) ticks.push(m);
  const left = Math.max(4, xOf(min) - 16);
  const right = Math.min(width - 4, xOf(max) + 16);
  return (
    <g>
      <rect x={left} y={y} width={right - left} height={setting === 'street' ? 14 : 10}
        fill={setting === 'level' ? ACCENT : FG} opacity={setting === 'level' ? 0.14 : 0.08} />
      <line x1={left} y1={y} x2={right} y2={y}
        stroke={setting === 'level' ? ACCENT : BORDER} strokeWidth={setting === 'level' ? 3 : 2.5} />
      {ticks.map((m) => {
        const show = m % step === 0;
        return (
          <g key={m}>
            <line x1={xOf(m)} y1={y} x2={xOf(m)} y2={y + 7} stroke={m === 0 ? FG : MUTED} strokeWidth={m === 0 ? 2 : 1.2} />
            {show ? (
              <Label x={xOf(m)} y={y + (compact ? 34 : 32)} size={compact ? 14.5 : 14}
                color={m === 0 ? FG : MUTED} weight={m === 0 ? 700 : 400}>
                {fmtPos(m) + ' m'}
              </Label>
            ) : null}
          </g>
        );
      })}
      {setting === 'level' && min <= 0 && max >= 0 ? (
        <g>
          <line x1={xOf(0)} y1={y} x2={xOf(0)} y2={y - 66} stroke={MUTED} strokeWidth={2} />
          <path d={'M' + xOf(0) + ' ' + (y - 66) + ' L' + (xOf(0) + 20) + ' ' + (y - 60) + ' L' + xOf(0) + ' ' + (y - 54) + ' Z'} fill={ORANGE} />
        </g>
      ) : null}
    </g>
  );
}

function Frame({ children, h = 250 }: { children: React.ReactNode; h?: number }) {
  const { width } = useSceneSize();
  return (
    <svg viewBox={'0 0 ' + width + ' ' + h} className="block h-auto w-full" aria-hidden="true" style={{ fontFamily: 'inherit' }}>
      {children}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Section 1 — position, velocity, acceleration                        */
/* ------------------------------------------------------------------ */

interface S1Copy {
  actor: Actor;
  setting: Setting;
  posRight: string;
  posLeft: string;
  velRight: string;
  velLeft: string;
  accel: string;
}

function Section1Scene({ copy }: { copy: S1Copy }) {
  const { beat, progress } = useAnimatedFrame();
  const { compact, width, center } = useSceneSize();
  const groundY = compact ? 184 : 174;
  const xOf = (m: number) => center + m * ((width - 76) / 30);
  let x = 0;
  let face: 1 | -1 = 1;
  let moving = false;
  let stride = 0;
  let sprint = false;
  let readout = 'Position: 0 m';
  let detail = copy.actor === 'hero' ? 'Starting at the 0 m flag' : 'Starting at 0 m';

  if (beat === 0) {
    // Hold at the start, move to +10, pause, then move to -10.
    if (progress < 0.16) {
      x = 0;
    } else if (progress < 0.5) {
      x = lerp(0, 10, easeInOut(phase(progress, 0.16, 0.4)));
      detail = copy.actor === 'hero' ? 'Walking right to +10 m' : copy.actor === 'car' ? 'Forward to +10 m' : 'Walking forward to +10 m';
      moving = progress < 0.4;
    } else {
      x = lerp(10, -10, easeInOut(phase(progress, 0.5, 0.88)));
      face = -1;
      detail = copy.actor === 'hero' ? 'Walking left to −10 m' : copy.actor === 'car' ? 'Backward to −10 m' : 'Walking the other way to −10 m';
      moving = progress < 0.88;
    }
    stride = progress * 30;
    readout = 'Position: ' + fmtPos(x) + ' m';
  } else if (beat === 1) {
    // From −10 m: two seconds forward to 0 m, then two seconds back to −10 m.
    const t = progress * 4;
    if (t < 2) {
      x = motionAt(-10, 5, 0, t).x;
      face = 1;
      detail = copy.actor === 'hero' ? 'Moving right, 5 m each second' : 'Moving forward, 5 m each second';
    } else {
      x = motionAt(0, -5, 0, t - 2).x;
      face = -1;
      detail = copy.actor === 'hero' ? 'Moving left, 5 m each second' : 'Moving backward, 5 m each second';
    }
    moving = progress < 1;
    stride = t * 8;
    readout = 'Velocity: ' + (face === 1 ? '+5' : '−5') + ' m/s';
  } else {
    const t = progress * 4; // first second: standing still
    const ts = Math.max(0, t - 1);
    const st = motionAt(-10, 0, 2, ts);
    x = st.x;
    sprint = ts > 0;
    moving = ts > 0 && progress < 1;
    stride = ts * 9;
    readout = 'Speed: ' + Math.round(st.v) + ' m/s';
    detail = ts === 0 ? 'Standing still' : (copy.actor === 'hero' ? 'Holding sprint: ' : 'Acceleration: ') + '+2 m/s each second';
  }

  const px = xOf(x);
  const scale = compact ? 1 : 1.1;
  return (
    <Frame h={groundY + 48}>
      <Label x={center} y={30} size={compact ? 21 : 20} color={ACCENT}>{readout}</Label>
      <Label x={center} y={57} size={compact ? 15.5 : 15} color={beat === 2 && sprint ? ORANGE : FG} weight={500}>{detail}</Label>
      {copy.setting === 'street' ? (
        <g opacity={0.8}>
          <rect x={12} y={groundY - 78} width={42} height={78} fill={FG} opacity={0.05} />
          <rect x={width - 54} y={groundY - 96} width={42} height={96} fill={FG} opacity={0.05} />
        </g>
      ) : null}
      <Ground setting={copy.setting} xOf={xOf} min={-15} max={15} y={groundY} step={compact ? 10 : 5} />
      {beat === 1 ? (
        <Arrow x={center + (face === 1 ? -55 : 55)} y={88} dir={face} length={110} color={ACCENT} />
      ) : null}
      {beat === 2 && sprint ? (
        <Arrow x={center - 80} y={88} dir={1} length={70 + 30 * Math.max(0, progress * 4 - 1)} color={ORANGE} />
      ) : null}
      <ActorShape kind={copy.actor} x={px} y={groundY - (copy.actor === 'car' ? 6 : 0)} face={face}
        stride={moving ? stride : 0} sprint={sprint} scale={scale} />
    </Frame>
  );
}

const S1_BEATS = (c: S1Copy): AnimatedBeat[] => [
  { caption: c.posRight + ' · ' + c.posLeft, durationMs: 6000 },
  { caption: c.velRight + ' · ' + c.velLeft, durationMs: 4400 },
  { caption: c.accel, durationMs: 4600 },
];

const S1: Record<'standard' | 'simpler' | 'game', S1Copy> = {
  standard: {
    actor: 'car',
    setting: 'street',
    posRight: 'Start at 0, then move forward to +10 meters',
    posLeft: 'then backward to −10 meters',
    velRight: '+5 meters per second forward',
    velLeft: '−5 meters per second backward',
    accel: 'A car starts stopped and gains +2 meters per second every second: 0 → 2 → 4 → 6',
  },
  simpler: {
    actor: 'walker',
    setting: 'sidewalk',
    posRight: 'Start at 0, then walk 10 meters forward to +10 meters',
    posLeft: 'then walk to −10 meters',
    velRight: 'Walk forward 5 meters every second: +5',
    velLeft: 'Walk backward 5 meters every second: −5 (minus means backward)',
    accel: 'Start standing still, then speed up: 0, then 2, then 4, then 6 meters per second',
  },
  game: {
    actor: 'hero',
    setting: 'level',
    posRight: 'Start at 0 meters, then walk right to +10 meters',
    posLeft: 'then walk left to −10 meters',
    velRight: 'Moving right at 5 meters per second: +5',
    velLeft: 'Moving left at 5 meters per second: −5',
    accel: 'Holds sprint: speed grows by 2 meters per second every second, 0 → 2 → 4 → 6',
  },
};

type Variant = 'standard' | 'simpler' | 'game';

export function Section1Visual({ variant }: { variant: Variant }) {
  const copy = S1[variant];
  return (
    <Animated beats={S1_BEATS(copy)} label="Animation of position, velocity, and acceleration">
      <Section1Scene copy={copy} />
    </Animated>
  );
}

/* ------------------------------------------------------------------ */
/* Section 3 — two traps: peak of a toss, speeding up backward         */
/* ------------------------------------------------------------------ */

function Ball({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={13} fill="var(--status-pass)" />
      <path d={'M' + (x - 10) + ' ' + (y - 5) + ' Q' + x + ' ' + (y - 11) + ' ' + (x + 10) + ' ' + (y - 5)} stroke="var(--bg)" strokeWidth={1.5} fill="none" />
    </g>
  );
}

function Puck({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y - 13} r={12} fill={ACCENT} />
      <circle cx={x} cy={y - 13} r={4} fill="var(--bg)" />
    </g>
  );
}

function Section3Scene({ variant }: { variant: Variant }) {
  const { beat, progress } = useAnimatedFrame();
  const { compact, width, center } = useSceneSize();
  const groundY = 290;

  if (beat < 3) {
    // Vertical toss: starts at 6 m/s upward, changes by −2 m/s each second.
    const t = beat === 0 ? progress * 3 : beat === 1 ? 3 : 3 + progress * 3;
    const h = Math.max(0, 6 * t - t * t);
    const v = 6 - 2 * t;
    const base = groundY - h * 15;
    const isHero = variant === 'game';
    const middle = base - (isHero ? 30 : 13);
    const speedText = Math.abs(v) < 0.05
      ? 'Speed: 0 m/s'
      : 'Speed: ' + Math.abs(v).toFixed(1).replace(/\.0$/, '') + ' m/s ' + (v > 0 ? 'up' : 'down');

    return (
      <Frame h={314}>
        <Label x={center} y={29} color={ACCENT} size={compact ? 18 : 18}>{speedText}</Label>
        <Label x={center} y={55} color={ORANGE}>Gravity keeps pulling down</Label>
        <line x1={24} y1={groundY - 135 - (isHero ? 52 : 26)} x2={width - 24} y2={groundY - 135 - (isHero ? 52 : 26)}
          stroke={BORDER} strokeWidth={1.5} strokeDasharray="5 5" />
        <Label x={width - 26} y={groundY - 135 - (isHero ? 52 : 26) + 19} anchor="end" color={MUTED} size={14} weight={400}>
          Top
        </Label>
        <rect x={24} y={groundY} width={width - 48} height={10} fill={isHero ? ACCENT : FG} opacity={0.1} />
        <line x1={24} y1={groundY} x2={width - 24} y2={groundY} stroke={isHero ? ACCENT : BORDER} strokeWidth={2.5} />
        {isHero ? <Hero x={center} y={base} face={1} /> : <Ball x={center} y={base - 13} />}
        <VerticalArrow x={center - 62} y={middle - 18} dir={1} length={40} color={ORANGE} />
        {Math.abs(v) >= 0.05 ? (
          <VerticalArrow x={center + 48} y={middle - (v > 0 ? -1 : 1) * Math.min(24, Math.abs(v) * 4)}
            dir={v > 0 ? -1 : 1} length={Math.abs(v) * 8} color={ACCENT} />
        ) : null}
      </Frame>
    );
  }

  // Trap 2: Toss & turn around continued from 3 to 5 seconds.
  const t = 3 + progress * 2;
  const st = motionAt(0, 6, -2, t);
  const xOf = (m: number) => 38 + (m / 10) * (width - 76);
  const racing = variant === 'game';
  const y = 192;
  const px = xOf(st.x);
  const status = t === 3
    ? 'Stopped for an instant'
    : 'Moving backward, speeding up';

  return (
    <Frame h={240}>
      <Label x={center} y={28} size={compact ? 18 : 18}>{'Time: ' + t.toFixed(1) + ' s'}</Label>
      <Label x={center} y={53}>{status}</Label>
      {Math.abs(st.v) >= 0.05 ? (
        <Arrow x={compact ? 104 : 190} y={81} dir={-1} length={Math.max(12, Math.abs(st.v) * 12)} color={ACCENT} />
      ) : null}
      <Label x={compact ? 122 : 214} y={86} anchor="start" color={ACCENT}>{'Velocity: ' + fmtSpeed(st.v) + ' m/s'}</Label>
      <Arrow x={compact ? 104 : 190} y={111} dir={-1} length={48} color={ORANGE} />
      <Label x={compact ? 122 : 214} y={116} anchor="start" color={ORANGE} size={compact ? 14.5 : 15}>Acceleration: −2 m/s each second</Label>
      <Ground setting={racing ? 'street' : 'sidewalk'} xOf={xOf} min={0} max={10} y={y} step={5} />
      {racing ? <ActorShape kind="car" x={px} y={y - 6} face={1} /> : <Puck x={px} y={y} />}
    </Frame>
  );
}

interface S3Copy {
  trap1Up: string;
  trap1Top: string;
  trap1Down: string;
  trap2: string;
}

export function Section3Visual({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const copy: Record<'standard' | 'simpler' | 'game', S3Copy> = {
    standard: {
      trap1Up: 'A tennis ball tossed straight up slows as it rises',
      trap1Top: 'At the peak, speed is zero for one instant — gravity still pulls down',
      trap1Down: 'Gravity keeps changing its velocity from upward, through zero, into downward',
      trap2: 'At 5.0 s the puck moves backward and acceleration pulls backward: speeding up in reverse',
    },
    simpler: {
      trap1Up: 'A ball thrown straight up slows down on the way up',
      trap1Top: 'At the very top, speed is 0 for a tiny moment — gravity has not switched off',
      trap1Down: 'Gravity keeps pulling down, so the ball speeds up on the way down',
      trap2: 'At 5.0 s the puck moves backward and acceleration pushes backward: faster backward',
    },
    game: {
      trap1Up: 'A platformer character jumps and slows on the way up',
      trap1Top: 'At the top of the jump, up-and-down speed is 0 — the game gravity is still on',
      trap1Down: 'Gravity keeps pulling down, so the character speeds up on the way down',
      trap2: 'Racing in reverse at 5.0 s: velocity and acceleration both point backward, speeding up',
    },
  };
  const c = copy[variant];
  return (
    <Animated
      beats={[
        { caption: c.trap1Up, durationMs: 3000 },
        { caption: c.trap1Top, durationMs: 2600 },
        { caption: c.trap1Down, durationMs: 3000 },
        { caption: c.trap2, durationMs: 3600 },
      ]}
      label="Animation of the two motion traps"
    >
      <Section3Scene variant={variant} />
    </Animated>
  );
}


/* ------------------------------------------------------------------ */
/* Section 4 — distance as a rectangle plus a triangle                 */
/* ------------------------------------------------------------------ */

interface S4Copy {
  actor: Actor;
  setting: Setting;
  rect: string;
  tri: string;
  total: string;
}


function Section4Scene({ copy }: { copy: S4Copy }) {
  const { beat, progress, compact } = useAnimatedFrame();
  const { width, center } = useSceneSize();
  // Same motion as the lab: starting speed 4 m/s, gaining 2 m/s each second.
  const v0 = 4;
  const a = 2;
  const T = 4 * (beat === 0 ? easeInOut(progress) : 1);
  const rectArea = v0 * T;
  const triArea = 0.5 * a * T * T;
  const total = rectArea + triArea;

  const gx = compact ? 44 : 250;
  const gy = compact ? 66 : 70;
  const gw = compact ? 314 : 362;
  const gh = compact ? 190 : 174;
  const tMax = 4;
  const vMax = 14;
  const px = (t: number) => gx + (t / tMax) * gw;
  const py = (v: number) => gy + gh - (v / vMax) * gh;
  const showTri = beat >= 1;
  const showTotal = beat >= 2;
  const triOpacity = beat === 1 ? Math.max(0.35, progress) : beat > 1 ? 1 : 0;

  const actorStart = compact ? 36 : 38;
  const actorEnd = compact ? width - 68 : 192;
  const actorX = actorStart + (total / 32) * (actorEnd - actorStart);
  const actorY = compact ? 424 : 222;

  return (
    <Frame h={compact ? 444 : 372}>
      <Label x={center} y={29} size={compact ? 17 : 18}>
        {showTotal
          ? 'Total distance: ' + Math.round(total) + ' m'
          : 'Time: ' + T.toFixed(1) + ' s'}
      </Label>

      <Label x={gx} y={gy - 13} anchor="start" color={MUTED} size={14.5} weight={400}>speed (m/s)</Label>
      <line x1={gx} y1={gy + gh} x2={gx + gw} y2={gy + gh} stroke="var(--diagram-axis)" strokeWidth={1.5} />
      <line x1={gx} y1={gy} x2={gx} y2={gy + gh} stroke="var(--diagram-axis)" strokeWidth={1.5} />
      {[0, 4, 8, 12].map((v) => (
        <Label key={v} x={gx - 8} y={py(v) + 5} anchor="end" color={MUTED} size={14} weight={400}>{v}</Label>
      ))}
      <Label x={gx} y={gy + gh + 23} anchor="start" color={MUTED} size={14} weight={400}>0 s</Label>
      <Label x={gx + gw} y={gy + gh + 23} anchor="end" color={MUTED} size={14} weight={400}>4 s</Label>

      {T > 0.02 ? (
        <rect x={px(0)} y={py(v0)} width={px(T) - px(0)} height={py(0) - py(v0)} fill={ACCENT} fillOpacity={0.18}
          stroke={ACCENT} strokeWidth={1.5} />
      ) : null}
      {showTri ? (
        <path d={'M' + px(0) + ' ' + py(v0) + ' L' + px(4) + ' ' + py(v0) + ' L' + px(4) + ' ' + py(v0 + a * 4) + ' Z'}
          fill={ORANGE} fillOpacity={0.22 * triOpacity} stroke={ORANGE} strokeWidth={1.5} />
      ) : null}
      {T > 0.02 ? <line x1={px(0)} y1={py(v0)} x2={px(T)} y2={py(v0 + a * T)} stroke={FG} strokeWidth={2.5} /> : null}

      {compact ? (
        <>
          <Label x={24} y={309} anchor="start" color={ACCENT}>{'Rectangle: ' + Math.round(rectArea) + ' m'}</Label>
          {showTri ? <Label x={width - 24} y={309} anchor="end" color={ORANGE}>{'Triangle: ' + Math.round(triArea) + ' m'}</Label> : null}
          {showTotal ? (
            <Label x={center} y={336} color={FG} weight={500}>
              {Math.round(rectArea) + ' m + ' + Math.round(triArea) + ' m = ' + Math.round(total) + ' m'}
            </Label>
          ) : null}
        </>
      ) : (
        <>
          <Label x={24} y={286} anchor="start" color={ACCENT}>{'Rectangle: starting speed × time = ' + Math.round(rectArea) + ' m'}</Label>
          {showTri ? <Label x={24} y={312} anchor="start" color={ORANGE}>{'Triangle: extra distance from speeding up = ' + Math.round(triArea) + ' m'}</Label> : null}
          {showTotal ? (
            <Label x={24} y={338} color={FG} weight={500}>
              {Math.round(rectArea) + ' m + ' + Math.round(triArea) + ' m = ' + Math.round(total) + ' m'}
            </Label>
          ) : null}
        </>
      )}

      <rect x={compact ? 12 : 16} y={actorY} width={compact ? width - 24 : 216} height={10}
        fill={FG} opacity={0.1} />
      <line x1={compact ? 12 : 16} y1={actorY} x2={compact ? width - 12 : 232} y2={actorY}
        stroke={copy.setting === 'level' ? ACCENT : BORDER} strokeWidth={2} />
      <ActorShape kind={copy.actor} x={actorX} y={actorY - (copy.actor === 'car' ? 6 : 0)} face={1}
        stride={T * 8} sprint={false} />
    </Frame>
  );
}

export function Section4Visual({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const copy: Record<'standard' | 'simpler' | 'game', S4Copy> = {
    standard: {
      actor: 'car',
      setting: 'street',
      rect: 'The bottom rectangle: starting speed × time, the distance from just cruising',
      tri: 'The triangle on top: half of the added speed × time, the extra distance from speeding up',
      total: 'Both shapes grow and add up to the total distance',
    },
    simpler: {
      actor: 'walker',
      setting: 'sidewalk',
      rect: 'The bottom rectangle: how far you would go if you kept your starting speed',
      tri: 'The triangle on top: the extra distance because you are speeding up',
      total: 'Add the two shapes together to get the total distance',
    },
    game: {
      actor: 'car',
      setting: 'street',
      rect: 'Racing car out of a corner: the rectangle is the distance at its starting speed, like cruise control',
      tri: 'The triangle on top is the extra distance from speeding up',
      total: 'Add them together to get the total distance',
    },
  };
  const c = copy[variant];
  return (
    <Animated
      beats={[
        { caption: c.rect, durationMs: 3600 },
        { caption: c.tri, durationMs: 3200 },
        { caption: c.total, durationMs: 2600 },
      ]}
      label="Animation of distance as a rectangle plus a triangle"
    >
      <Section4Scene copy={c} />
    </Animated>
  );
}
