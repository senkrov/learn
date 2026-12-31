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
  const r = Math.round(v * 10) / 10;
  return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toFixed(Number.isInteger(r) ? 0 : 1);
};
const fmtPos = (x: number) => {
  const r = Math.round(x);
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

function ActorShape({ kind, x, y, face, stride, sprint }: { kind: Actor; x: number; y: number; face?: number; stride?: number; sprint?: boolean }) {
  if (kind === 'car') return <Car x={x} y={y} face={face} />;
  if (kind === 'walker') return <Walker x={x} y={y} face={face} stride={stride} />;
  return <Hero x={x} y={y} face={face} stride={stride} sprint={sprint} />;
}

/** Horizontal arrow with a label. dir = 1 right, -1 left. */
function Arrow({ x, y, dir, length, color, label, dashed }: { x: number; y: number; dir: 1 | -1; length: number; color: string; label?: string; dashed?: boolean }) {
  const len = Math.max(0, length);
  if (len < 2) return null;
  const tip = x + dir * len;
  return (
    <g>
      <line x1={x} y1={y} x2={tip - dir * 7} y2={y} stroke={color} strokeWidth={3} strokeLinecap="round" strokeDasharray={dashed ? '5 4' : undefined} />
      <path d={'M' + tip + ' ' + y + ' L' + (tip - dir * 9) + ' ' + (y - 5.5) + ' L' + (tip - dir * 9) + ' ' + (y + 5.5) + ' Z'} fill={color} />
      {label ? (
        <text x={x + dir * len * 0.5} y={y - 9} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={color}>
          {label}
        </text>
      ) : null}
    </g>
  );
}

function Readout({ x, y, text, color = FG }: { x: number; y: number; text: string; color?: string }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={13.5} fontWeight={600} fill={color} className="font-mono-tabular">
      {text}
    </text>
  );
}

/** Ground line for a setting, with meter ticks from min to max. */
function Ground({ setting, xOf, min, max, y }: { setting: Setting; xOf: (m: number) => number; min: number; max: number; y: number }) {
  const ticks = [];
  for (let m = min; m <= max; m += 5) ticks.push(m);
  return (
    <g>
      {setting === 'level' ? (
        <>
          <rect x={xOf(min) - 20} y={y} width={xOf(max) - xOf(min) + 40} height={26} fill={ACCENT} opacity={0.1} />
          <line x1={xOf(min) - 20} y1={y} x2={xOf(max) + 20} y2={y} stroke={ACCENT} strokeWidth={3} />
        </>
      ) : setting === 'sidewalk' ? (
        <>
          <rect x={xOf(min) - 20} y={y} width={xOf(max) - xOf(min) + 40} height={22} fill={FG} opacity={0.05} />
          <line x1={xOf(min) - 20} y1={y} x2={xOf(max) + 20} y2={y} stroke={BORDER} strokeWidth={2.5} />
        </>
      ) : (
        <>
          <rect x={xOf(min) - 20} y={y} width={xOf(max) - xOf(min) + 40} height={34} fill={FG} opacity={0.06} />
          <line x1={xOf(min) - 20} y1={y} x2={xOf(max) + 20} y2={y} stroke={BORDER} strokeWidth={2} />
          <line x1={xOf(min) - 20} y1={y + 30} x2={xOf(max) + 20} y2={y + 30} stroke={MUTED} strokeWidth={1.5} strokeDasharray="14 12" opacity={0.5} />
        </>
      )}
      {ticks.map((m) => (
        <g key={m}>
          <line x1={xOf(m)} y1={y} x2={xOf(m)} y2={y + 7} stroke={m === 0 ? FG : MUTED} strokeWidth={m === 0 ? 2 : 1.2} />
          <text x={xOf(m)} y={y + 21} textAnchor="middle" fontSize={11.5} fill={m === 0 ? FG : MUTED} fontWeight={m === 0 ? 700 : 400} className="font-mono-tabular">
            {m === 0 ? '0 m start' : fmtPos(m) + ' m'}
          </text>
        </g>
      ))}
      {setting === 'level' ? (
        <g>
          <line x1={xOf(0)} y1={y} x2={xOf(0)} y2={y - 58} stroke={FG} strokeWidth={2} />
          <path d={'M' + xOf(0) + ' ' + (y - 58) + ' L' + (xOf(0) + 20) + ' ' + (y - 52) + ' L' + xOf(0) + ' ' + (y - 46) + ' Z'} fill={ORANGE} />
        </g>
      ) : null}
    </g>
  );
}

const SVG_W = 640;

function Frame({ children, h = 250 }: { children: React.ReactNode; h?: number }) {
  return (
    <svg viewBox={'0 0 ' + SVG_W + ' ' + h} className="block h-auto w-full" role="img" aria-hidden="true" style={{ fontFamily: 'inherit' }}>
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
  sprintTag?: string;
}

function Section1Scene({ copy }: { copy: S1Copy }) {
  const { beat, progress } = useAnimatedFrame();
  const groundY = 170;
  const xOf = (m: number) => 320 + m * 17;
  let x = 0;
  let face: 1 | -1 = 1;
  let moving = false;
  let stride = 0;
  let sprint = false;
  let velArrow: { dir: 1 | -1; label: string } | null = null;
  let accelArrow = false;
  let readout = 'Position: 0 m';

  if (beat === 0) {
    // 0 -> +10 (story: walk right), then +10 -> -10 (walk the other way)
    if (progress < 0.5) {
      x = lerp(0, 10, easeInOut(phase(progress, 0.08, 0.46)));
      face = 1;
    } else {
      x = lerp(10, -10, easeInOut(phase(progress, 0.54, 0.96)));
      face = -1;
    }
    moving = progress > 0.08 && progress < 0.96;
    stride = progress * 30;
    readout = 'Position: ' + fmtPos(x) + ' m';
  } else if (beat === 1) {
    // Constant 5 m/s: 2 story seconds each way = 10 m. Beat lasts 4 s, 1:1 with story time.
    const t = progress * 4;
    if (t < 2) {
      x = -5 + 5 * t;
      face = 1;
      velArrow = { dir: 1, label: copy.velRight };
    } else {
      x = 5 - 5 * (t - 2);
      face = -1;
      velArrow = { dir: -1, label: copy.velLeft };
    }
    moving = true;
    stride = t * 8;
    readout = 'Velocity: ' + (face === 1 ? '+5' : '−5') + ' m/s';
  } else {
    // Stands still, then speed grows by 2 m/s every story second for 3 s: 0,2,4,6.
    const t = progress * 4; // first second: standing still
    const ts = Math.max(0, t - 1);
    const v = 2 * ts;
    x = Math.min(16, -12 + ts * ts); // from rest, a = 2: distance = t²
    face = 1;
    sprint = t >= 1;
    moving = t >= 1;
    stride = ts * 9;
    accelArrow = t >= 1;
    readout = 'Speed: ' + Math.round(v) + ' m/s';
  }

  const px = xOf(x);
  return (
    <Frame>
      <Ground setting={copy.setting} xOf={xOf} min={-15} max={15} y={groundY} />
      {copy.setting === 'street' ? (
        <g opacity={0.8}>
          <rect x={40} y={62} width={54} height={groundY - 62} fill={FG} opacity={0.06} />
          <rect x={548} y={44} width={54} height={groundY - 44} fill={FG} opacity={0.06} />
        </g>
      ) : null}
      {beat === 0 ? (
        <g>
          <Readout x={320} y={40} text={readout} color={ACCENT} />
          {progress >= 0.46 && progress < 0.54 ? <Readout x={xOf(10)} y={groundY - 70} text={copy.posRight} /> : null}
          {progress >= 0.96 ? <Readout x={xOf(-10)} y={groundY - 70} text={copy.posLeft} /> : null}
        </g>
      ) : (
        <Readout x={320} y={40} text={readout} color={beat === 2 ? ORANGE : ACCENT} />
      )}
      {velArrow ? (
        <Arrow x={px + velArrow.dir * 26} y={groundY - 62} dir={velArrow.dir} length={56} color={ACCENT} label={velArrow.label} />
      ) : null}
      {accelArrow ? (
        <g>
          <Arrow x={px + 30} y={groundY - 66} dir={1} length={30 + 2 * Math.max(0, progress * 4 - 1) * 9} color={ORANGE} label="+2 m/s each second" />
          {copy.sprintTag ? (
            <g>
              <rect x={px - 76} y={groundY - 80} width={52} height={20} rx={10} fill={ACCENT} opacity={0.16} />
              <text x={px - 50} y={groundY - 66} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={ACCENT}>
                {copy.sprintTag}
              </text>
            </g>
          ) : null}
        </g>
      ) : null}
      <ActorShape kind={copy.actor} x={px} y={groundY} face={face} stride={moving ? stride : 0} sprint={sprint} />
    </Frame>
  );
}

const S1_BEATS = (c: S1Copy): AnimatedBeat[] => [
  { caption: c.posRight + ' · ' + c.posLeft, durationMs: 5200 },
  { caption: c.velRight + ' · ' + c.velLeft, durationMs: 4400 },
  { caption: c.accel, durationMs: 4600 },
];

const S1: Record<'standard' | 'simpler' | 'game', S1Copy> = {
  standard: {
    actor: 'car',
    setting: 'street',
    posRight: 'Forward is +10 meters',
    posLeft: 'Backward is −10 meters',
    velRight: '+5 meters per second forward',
    velLeft: '−5 meters per second backward',
    accel: 'A car starts stopped and gains +2 meters per second every second: 0 → 2 → 4 → 6',
  },
  simpler: {
    actor: 'walker',
    setting: 'sidewalk',
    posRight: 'Walk 10 meters forward: +10 meters',
    posLeft: 'Walk 10 meters the other way: −10 meters',
    velRight: 'Walk forward 5 meters every second: +5',
    velLeft: 'Walk backward 5 meters every second: −5 (minus means backward)',
    accel: 'Start standing still, then speed up: 0, then 2, then 4, then 6 meters per second',
  },
  game: {
    actor: 'hero',
    setting: 'level',
    posRight: 'Walking right takes the character to +10 meters',
    posLeft: 'Walking left takes it to −10 meters',
    velRight: 'Moving right at 5 meters per second: +5',
    velLeft: 'Moving left at 5 meters per second: −5',
    accel: 'Holds sprint: speed grows by 2 meters per second every second, 0 → 2 → 4 → 6',
    sprintTag: 'SPRINT',
  },
};

export function Section1Visual({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const copy = S1[variant];
  return (
    <Animated beats={S1_BEATS(copy)} label="Animation of position, velocity, and acceleration">
      <Section1Scene copy={copy} />
    </Animated>
  );
}

/* ------------------------------------------------------------------ */
/* Section 2 — the live Motion Lab: cruise, speed up, toss             */
/* ------------------------------------------------------------------ */

interface S2Copy {
  actor: Actor;
  setting: Setting;
  intro: string;
  cruise: string;
  speedup: string;
  toss: string;
}

function TrackDots({ xOf, y, times, x }: { xOf: (m: number) => number; y: number; times: number[]; x: (t: number) => number }) {
  return (
    <g>
      {times.map((t) => (
        <g key={t}>
          <circle cx={xOf(x(t))} cy={y} r={4} fill={ACCENT} opacity={0.8} />
          <text x={xOf(x(t))} y={y + 34} textAnchor="middle" fontSize={10.5} fill={MUTED} className="font-mono-tabular">
            {t.toFixed(0)} s
          </text>
        </g>
      ))}
    </g>
  );
}

function MiniGraph({ x, y, w, h, tMax, yMax, points, tNow, label }: { x: number; y: number; w: number; h: number; tMax: number; yMax: number; points: { t: number; v: number }[]; tNow: number; label: string }) {
  const px = (t: number) => x + (t / tMax) * w;
  const py = (v: number) => y + h - (v / yMax) * h;
  const shown = points.filter((p) => p.t <= tNow + 1e-6);
  const d = shown.map((p, i) => (i === 0 ? 'M' : 'L') + px(p.t).toFixed(1) + ' ' + py(p.v).toFixed(1)).join(' ');
  return (
    <g>
      <line x1={x} y1={y + h} x2={x + w} y2={y + h} stroke={BORDER} strokeWidth={1.5} />
      <line x1={x} y1={y} x2={x} y2={y + h} stroke={BORDER} strokeWidth={1.5} />
      <text x={x} y={y - 6} fontSize={11.5} fill={MUTED}>{label}</text>
      {d ? <path d={d} fill="none" stroke={ACCENT} strokeWidth={2.5} strokeLinecap="round" /> : null}
    </g>
  );
}

function Section2Scene({ copy }: { copy: S2Copy }) {
  const { beat, progress } = useAnimatedFrame();
  const groundY = 150;
  const xOf = (m: number) => 60 + (m + 4) * 14;
  const scenario = beat; // 0 intro, 1 cruise, 2 speed up, 3 toss
  const storyT = scenario === 3 ? progress * 3 : progress * 5;
  const state = (t: number) => {
    if (scenario === 1) return motionAt(0, 4, 0, t);
    if (scenario === 2) return motionAt(0, 0, 1.5, t);
    if (scenario === 3) return motionAt(0, 6, -2, t);
    return motionAt(0, 4, 0, t);
  };
  const now = state(storyT);
  const samples = Array.from({ length: 61 }, (_, i) => ({ t: (i / 60) * (scenario === 3 ? 3 : 5), v: state((i / 60) * (scenario === 3 ? 3 : 5)).x }));
  const dotTimes = [];
  for (let t = 0; t <= Math.floor(storyT + 1e-6); t++) dotTimes.push(t);
  const face: 1 | -1 = now.v < -0.05 ? -1 : 1;
  const paused = scenario === 3 && progress > 0.97;

  return (
    <Frame h={270}>
      <Ground setting={copy.setting} xOf={xOf} min={-4} max={36} y={groundY} />
      {scenario >= 1 ? <TrackDots xOf={xOf} y={groundY + 1} times={dotTimes} x={(t) => state(t).x} /> : null}
      <ActorShape kind={copy.actor} x={xOf(now.x)} y={groundY} face={face} stride={storyT * 8} sprint={scenario === 2 && copy.actor === 'hero'} />
      {Math.abs(now.v) > 0.05 ? (
        <Arrow x={xOf(now.x) + face * 24} y={groundY - 58} dir={face} length={Math.min(70, Math.abs(now.v) * 9)} color={ACCENT} label={'speed ' + fmtSpeed(now.v) + ' m/s'} />
      ) : (
        <Readout x={xOf(now.x)} y={groundY - 64} text="speed 0" color={ACCENT} />
      )}
      {scenario === 3 ? (
        <Arrow x={xOf(now.x) - 10} y={groundY - 92} dir={-1} length={46} color={ORANGE} label="acceleration pulls backward" />
      ) : null}
      {paused ? <Readout x={xOf(now.x)} y={groundY - 112} text="Paused at 3.0 s" /> : null}
      <MiniGraph
        x={400}
        y={196}
        w={210}
        h={58}
        tMax={scenario === 3 ? 3 : 5}
        yMax={scenario === 2 ? 20 : 14}
        points={samples}
        tNow={storyT}
        label={copy.actor === 'hero' ? 'Position over time (stats)' : 'Position over time'}
      />
      <Readout x={150} y={236} text={'Time: ' + storyT.toFixed(1) + ' s'} color={MUTED} />
    </Frame>
  );
}

export function Section2Visual({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const copy: Record<'standard' | 'simpler' | 'game', S2Copy> = {
    standard: {
      actor: 'car',
      setting: 'street',
      intro: 'The puck on the track and the graphs stay locked together',
      cruise: 'Steady cruise (acceleration = 0): dots evenly spaced, position graph a straight line',
      speedup: 'Speed up from rest: dots stretch farther apart, position graph curves upward',
      toss: 'Toss & turn around, paused at 3.0 s: speed = 0, yet acceleration still pulls backward',
    },
    simpler: {
      actor: 'walker',
      setting: 'sidewalk',
      intro: 'The puck and the graphs always move together',
      cruise: 'Steady cruise: same speed, dots evenly spaced, straight position graph',
      speedup: 'Speed up from rest: faster every second, dots spread apart, graph curves upward',
      toss: 'Toss & turn around at 3.0 s: stops for a tiny moment, orange arrow still pushing backward',
    },
    game: {
      actor: 'hero',
      setting: 'level',
      intro: 'The character on the practice level and its stats graphs move together',
      cruise: 'Steady cruise: one steady speed, dots evenly spaced, straight line',
      speedup: 'Speed up from rest holding sprint: dots spread farther apart, graph curves upward',
      toss: 'Like the top of a jump at 3.0 s: speed = 0, yet acceleration still pulls back down',
    },
  };
  const c = copy[variant];
  return (
    <Animated
      beats={[
        { caption: c.intro, durationMs: 3000 },
        { caption: c.cruise, durationMs: 5000 },
        { caption: c.speedup, durationMs: 5000 },
        { caption: c.toss, durationMs: 4200 },
      ]}
      label="Animation of the three Motion Lab experiments"
    >
      <Section2Scene copy={c} />
    </Animated>
  );
}

/* ------------------------------------------------------------------ */
/* Section 3 — two traps: peak of a toss, speeding up backward         */
/* ------------------------------------------------------------------ */

interface S3Copy {
  actor: Actor;
  trap1Up: string;
  trap1Top: string;
  trap1Down: string;
  trap2: string;
}

function Ball({ x, y, kind }: { x: number; y: number; kind: 'ball' | 'hero' }) {
  if (kind === 'hero') return <Hero x={x} y={y + 22} face={1} />;
  return (
    <g>
      <circle cx={x} cy={y} r={13} fill="var(--status-pass)" opacity={0.9} />
      <path d={'M' + (x - 12) + ' ' + y + ' Q' + x + ' ' + (y - 8) + ' ' + (x + 12) + ' ' + y} stroke="var(--bg)" strokeWidth={1.5} fill="none" />
    </g>
  );
}

function Section3Scene({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const { beat, progress } = useAnimatedFrame();
  const groundY = 215;

  if (beat < 3) {
    // Vertical toss: v0 = 6 m/s up, a = -2 m/s². Peak at 3 s, back down at 6 s.
    const t = beat === 0 ? progress * 3 : beat === 1 ? 3 : 3 + progress * 3;
    const h = Math.max(0, 6 * t - t * t);
    const v = 6 - 2 * t;
    const yOf = (m: number) => groundY - m * 17;
    const kind = variant === 'game' ? 'hero' : 'ball';
    const x = 250;
    return (
      <Frame h={250}>
        <line x1={60} y1={groundY} x2={580} y2={groundY} stroke={BORDER} strokeWidth={2.5} />
        {variant === 'game' ? <rect x={60} y={groundY} width={520} height={20} fill={ACCENT} opacity={0.1} /> : null}
        <Ball x={x} y={yOf(h) - (kind === 'hero' ? 0 : 13)} kind={kind} />
        {Math.abs(v) > 0.05 ? (
          <g>
            <Arrow x={x + 40} y={yOf(h) - 14} dir={1} length={0} color={ACCENT} />
            <g transform={'rotate(' + (v > 0 ? -90 : 90) + ' ' + (x + 44) + ' ' + (yOf(h) - 12) + ')'}>
              <Arrow x={x + 44} y={yOf(h) - 12} dir={1} length={Math.abs(v) * 9} color={ACCENT} label="" />
            </g>
            <text x={x + 62} y={yOf(h) - 8} fontSize={12.5} fontWeight={600} fill={ACCENT} className="font-mono-tabular">
              {'speed ' + Math.abs(v).toFixed(1) + (v > 0 ? ' up' : ' down')}
            </text>
          </g>
        ) : (
          <text x={x + 62} y={yOf(h) - 8} fontSize={12.5} fontWeight={600} fill={ACCENT}>speed 0 at the top</text>
        )}
        <g transform={'rotate(90 ' + (x - 44) + ' ' + (yOf(h) - 12) + ')'}>
          <Arrow x={x - 44} y={yOf(h) - 12} dir={1} length={40} color={ORANGE} />
        </g>
        <text x={x - 150} y={yOf(h) - 6} fontSize={12.5} fontWeight={600} fill={ORANGE}>gravity pulls down</text>
      </Frame>
    );
  }

  // Trap 2: Toss & turn around continued to 5.0 s. v = 6 - 2t, at 5 s v = -4.
  const t = 3 + progress * 2;
  const st = motionAt(0, 6, -2, t);
  const xOf = (m: number) => 80 + (m + 1) * 40;
  const racing = variant === 'game';
  return (
    <Frame h={250}>
      <Ground setting={racing ? 'street' : 'sidewalk'} xOf={xOf} min={0} max={12} y={175} />
      {racing ? <Car x={xOf(st.x)} y={175} face={-1} /> : <ActorShape kind={variant === 'simpler' ? 'walker' : 'car'} x={xOf(st.x)} y={175} face={-1} stride={t * 8} />}
      <Arrow x={xOf(st.x) - 34} y={112} dir={-1} length={Math.abs(st.v) * 14} color={ACCENT} label={'velocity ' + fmtSpeed(st.v) + ' m/s'} />
      <Arrow x={xOf(st.x) - 34} y={70} dir={-1} length={40} color={ORANGE} label="acceleration −2 m/s each second" />
      <Readout x={320} y={232} text={'Time: ' + t.toFixed(1) + ' s · moving backward and speeding up'} />
    </Frame>
  );
}

export function Section3Visual({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const copy: Record<'standard' | 'simpler' | 'game', S3Copy> = {
    standard: {
      actor: 'car',
      trap1Up: 'A tennis ball tossed straight up slows as it rises',
      trap1Top: 'At the peak, speed is zero for one instant — gravity still pulls down',
      trap1Down: 'Gravity keeps changing its velocity from upward, through zero, into downward',
      trap2: 'At 5.0 s the puck moves backward and acceleration pulls backward: speeding up in reverse',
    },
    simpler: {
      actor: 'walker',
      trap1Up: 'A ball thrown straight up slows down on the way up',
      trap1Top: 'At the very top, speed is 0 for a tiny moment — gravity has not switched off',
      trap1Down: 'Gravity keeps pulling down, so the ball speeds up on the way down',
      trap2: 'At 5.0 s the puck moves backward and acceleration pushes backward: faster backward',
    },
    game: {
      actor: 'hero',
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
  const { beat, progress } = useAnimatedFrame();
  // Lab demo: starting speed 4 m/s, gaining 2 m/s each second. Grow time 0 -> 4 s.
  const v0 = 4;
  const a = 2;
  const T = 4 * (beat === 0 ? easeInOut(progress) : 1);
  const rectArea = v0 * T;
  const triArea = 0.5 * a * T * T;
  const gx = 250;
  const gy = 40;
  const gw = 350;
  const gh = 170;
  const tMax = 4;
  const vMax = 14;
  const px = (t: number) => gx + (t / tMax) * gw;
  const py = (v: number) => gy + gh - (v / vMax) * gh;
  const showRect = beat >= 0;
  const showTri = beat >= 1;
  const showTotal = beat >= 2;
  const rectOpacity = beat === 0 ? progress : 1;
  const triOpacity = beat === 1 ? progress : beat > 1 ? 1 : 0;
  const carX = 40 + ((v0 * T + 0.5 * a * T * T) / 32) * 170;

  return (
    <Frame h={280}>
      <line x1={30} y1={250} x2={225} y2={250} stroke={BORDER} strokeWidth={2} />
      <ActorShape kind={copy.actor} x={carX} y={250} face={1} stride={T * 8} sprint={copy.actor === 'hero'} />

      <line x1={gx} y1={gy + gh} x2={gx + gw} y2={gy + gh} stroke={BORDER} strokeWidth={1.5} />
      <line x1={gx} y1={gy} x2={gx} y2={gy + gh} stroke={BORDER} strokeWidth={1.5} />
      <text x={gx + gw} y={gy + gh + 18} textAnchor="end" fontSize={11.5} fill={MUTED}>time (seconds)</text>
      <text x={gx - 6} y={gy - 8} textAnchor="start" fontSize={11.5} fill={MUTED}>speed</text>

      {showRect && T > 0.02 ? (
        <rect x={px(0)} y={py(v0)} width={px(T) - px(0)} height={py(0) - py(v0)} fill={ACCENT} opacity={0.22 * rectOpacity} stroke={ACCENT} strokeWidth={1.5} />
      ) : null}
      {showTri && T > 0.02 ? (
        <path d={'M' + px(0) + ' ' + py(v0) + ' L' + px(T) + ' ' + py(v0) + ' L' + px(T) + ' ' + py(v0 + a * T) + ' Z'} fill={ORANGE} opacity={0.28 * triOpacity} stroke={ORANGE} strokeWidth={1.5} />
      ) : null}
      {T > 0.02 ? <line x1={px(0)} y1={py(v0)} x2={px(T)} y2={py(v0 + a * T)} stroke={FG} strokeWidth={2.5} /> : null}

      {beat >= 0 && T > 0.6 ? (
        <text x={(px(0) + px(T)) / 2} y={py(v0 / 2) + 4} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={ACCENT}>
          {'rectangle ' + rectArea.toFixed(0) + ' m'}
        </text>
      ) : null}
      {showTri && T > 1.2 ? (
        <text x={px(T) - 8} y={py(v0 + (a * T) / 3) + 4} textAnchor="end" fontSize={12.5} fontWeight={600} fill={ORANGE}>
          {'triangle ' + triArea.toFixed(0) + ' m'}
        </text>
      ) : null}
      {showTotal ? (
        <Readout x={425} y={26} text={'Total distance: ' + rectArea.toFixed(0) + ' m + ' + triArea.toFixed(0) + ' m = ' + (rectArea + triArea).toFixed(0) + ' m'} />
      ) : null}
      <Readout x={120} y={274} text={'Time: ' + T.toFixed(1) + ' s'} color={MUTED} />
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
