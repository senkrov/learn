import React from 'react';
import { Animated, useAnimatedFrame, type AnimatedBeat } from '../../kit/animated';
import { easeInOut, lerp, phase } from '../../kit/animatedTimeline';

const ACCENT = 'var(--accent-active)';
const ORANGE = 'var(--diagram-secondary)';
const FG = 'var(--fg)';
const MUTED = 'var(--muted)';
const BORDER = 'var(--border-strong)';
const SUBTLE = 'var(--surface-subtle)';

function useScene() {
  const { compact } = useAnimatedFrame();
  const width = compact ? 380 : 640;
  return { compact, width, cx: width / 2 };
}

function Label({
  x,
  y,
  children,
  color = FG,
  size,
  anchor = 'middle',
  weight = 600,
}: {
  x: number;
  y: number;
  children: React.ReactNode;
  color?: string;
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
}) {
  const { compact } = useAnimatedFrame();
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size ?? (compact ? 14 : 14)} fontWeight={weight} fill={color}>
      {children}
    </text>
  );
}

function VArrow({ x, y, dir, len, color }: { x: number; y: number; dir: 1 | -1; len: number; color: string }) {
  const l = Math.max(0, len);
  if (l < 3) return null;
  const tip = y + dir * l;
  const head = Math.min(8, l);
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={tip - dir * head * 0.7} stroke={color} strokeWidth={3} strokeLinecap="round" />
      <path
        d={`M${x} ${tip} L${x - 5} ${tip - dir * head} L${x + 5} ${tip - dir * head} Z`}
        fill={color}
      />
    </g>
  );
}

function FeatherShape({ x, y, sway = 0 }: { x: number; y: number; sway?: number }) {
  return (
    <g transform={`translate(${x + sway} ${y}) rotate(${sway * 1.4})`}>
      <path
        d="M-16 2 Q-2 -10 16 -2 Q2 10 -16 2 Z"
        fill={ACCENT}
        fillOpacity={0.28}
        stroke={ACCENT}
        strokeWidth={2}
      />
      <line x1={-15} y1={2} x2={15} y2={-2} stroke={ACCENT} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
}

function AnvilShape({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d="M-18 -10 L18 -10 L14 -2 L8 -2 L10 8 L-10 8 L-8 -2 L-14 -2 Z"
        fill={ORANGE}
        stroke={FG}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <text x={0} y={-2} textAnchor="middle" fontSize={8} fontWeight={700} fill="var(--bg)">
        50 kg
      </text>
    </g>
  );
}

function PhoneShape({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-9} y={-15} width={18} height={30} rx={3} fill={FG} stroke={ACCENT} strokeWidth={1.8} />
      <rect x={-6.5} y={-11} width={13} height={21} rx={1.5} fill={ACCENT} fillOpacity={0.35} />
      <circle cx={0} cy={12.2} r={1.2} fill="var(--bg)" />
    </g>
  );
}

function HeroDiver({ x, y, chuteOpen = false }: { x: number; y: number; chuteOpen?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {chuteOpen && (
        <g>
          <path
            d="M-36 -38 Q0 -68 36 -38 Z"
            fill={ACCENT}
            fillOpacity={0.32}
            stroke={ACCENT}
            strokeWidth={2.4}
          />
          <line x1={-32} y1={-38} x2={-6} y2={-12} stroke={MUTED} strokeWidth={1.4} />
          <line x1={32} y1={-38} x2={6} y2={-12} stroke={MUTED} strokeWidth={1.4} />
          <line x1={0} y1={-38} x2={0} y2={-12} stroke={MUTED} strokeWidth={1.4} />
        </g>
      )}
      <circle cx={0} cy={-16} r={6} fill={ACCENT} />
      <rect x={-5} y={-10} width={10} height={15} rx={3.5} fill={ACCENT} />
      <line x1={-5} y1={-6} x2={-14} y2={-11} stroke={ACCENT} strokeWidth={3} strokeLinecap="round" />
      <line x1={5} y1={-6} x2={14} y2={-11} stroke={ACCENT} strokeWidth={3} strokeLinecap="round" />
      <line x1={-3} y1={5} x2={-8} y2={15} stroke={ACCENT} strokeWidth={3} strokeLinecap="round" />
      <line x1={3} y1={5} x2={8} y2={15} stroke={ACCENT} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/* ================================================================== */
/* Section 1: Everything falls together when air gets out of the way  */
/* ================================================================== */

const S1_STD_BEATS: AnimatedBeat[] = [
  { caption: 'In normal air, the bowling ball drops fast while air slows the feather', durationMs: 2800 },
  { caption: 'Pump the air out (vacuum): both drop together and land at the exact same instant', durationMs: 3000 },
  { caption: 'Heavier = stronger gravity pull AND harder to budge — the two cancel out', durationMs: 3000 },
];

const S1_SIMPLE_BEATS: AnimatedBeat[] = [
  { caption: 'With air around them, a rock drops straight while a leaf drifts slowly', durationMs: 2800 },
  { caption: 'Take the air away: the rock and the leaf fall side by side and tie!', durationMs: 3000 },
];

const S1_GAME_BEATS: AnimatedBeat[] = [
  { caption: 'Air Drag ON: the heavy anvil slams down while the feather floats', durationMs: 2800 },
  { caption: 'Air Drag OFF: the game engine drops every item at the exact same speed', durationMs: 3000 },
];

function S1Scene({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const { beat, progress } = useAnimatedFrame();
  const { width, compact } = useScene();
  const H = 232;
  const topY = 58;
  const floorY = 176;
  const span = floorY - topY;
  const leftX = width * 0.34;
  const rightX = width * 0.66;

  const isVacuum = beat >= 1;
  const dropP = beat === 2 ? 1 : phase(progress, 0.1, 0.85);
  // Heavy object drops quadratically (0.5 g t^2)
  const heavyY = topY + span * Math.min(1, dropP * dropP);
  // Light object: slow linear flutter in air, identical quadratic drop in vacuum!
  const lightY = isVacuum ? heavyY : topY + span * Math.min(0.45, dropP * 0.48);
  const sway = isVacuum ? 0 : Math.sin(dropP * Math.PI * 5) * 12;

  const badgeText =
    variant === 'game'
      ? isVacuum
        ? 'Air Drag: OFF'
        : 'Air Drag: ON'
      : isVacuum
        ? 'Vacuum (No Air)'
        : 'Normal Air';

  const leftName = variant === 'game' ? 'Iron anvil' : variant === 'simpler' ? 'Rock' : 'Bowling ball';
  const rightName = variant === 'simpler' ? 'Leaf' : 'Feather';

  return (
    <svg viewBox={`0 0 ${width} ${H}`} className="block h-auto w-full select-none" role="img">
      {/* Chamber background */}
      <rect
        x={18}
        y={14}
        width={width - 36}
        height={H - 18}
        rx={12}
        fill={isVacuum ? 'transparent' : SUBTLE}
        stroke={BORDER}
        strokeWidth={1.5}
        strokeDasharray={isVacuum ? '6 4' : undefined}
      />
      {/* Status pill */}
      <rect
        x={width / 2 - 78}
        y={22}
        width={156}
        height={24}
        rx={12}
        fill={isVacuum ? ACCENT : SUBTLE}
        fillOpacity={isVacuum ? 0.18 : 1}
        stroke={isVacuum ? ACCENT : BORDER}
        strokeWidth={1.2}
      />
      <Label x={width / 2} y={38} size={12} color={isVacuum ? ACCENT : MUTED} weight={700}>
        {badgeText}
      </Label>

      {/* Air particles when air is present */}
      {!isVacuum && (
        <g fill={MUTED} opacity={0.28}>
          {[0.2, 0.45, 0.55, 0.8, 0.3, 0.72].map((fx, i) => (
            <circle key={i} cx={width * fx} cy={76 + i * 18} r={2.2} />
          ))}
        </g>
      )}

      {/* Floor */}
      <line x1={32} y1={floorY + 14} x2={width - 32} y2={floorY + 14} stroke={BORDER} strokeWidth={2.5} />

      {/* Left heavy object */}
      {variant === 'game' ? (
        <AnvilShape x={leftX} y={heavyY} />
      ) : (
        <circle cx={leftX} cy={heavyY} r={14} fill={ORANGE} stroke={FG} strokeWidth={1.6} />
      )}
      <Label x={leftX} y={floorY + 34} size={12} color={MUTED}>
        {leftName}
      </Label>

      {/* Right light object */}
      <FeatherShape x={rightX} y={lightY} sway={sway} />
      <Label x={rightX} y={floorY + 34} size={12} color={MUTED}>
        {rightName}
      </Label>

      {/* Beat 2 (Standard only): show why they tie */}
      {beat === 2 && variant === 'standard' && (
        <g>
          <VArrow x={leftX - 28} y={topY + 20} dir={1} len={44} color={ORANGE} />
          <Label x={leftX - 34} y={topY + 46} size={compact ? 11 : 12} color={ORANGE} anchor="end">
            Big pull
          </Label>
          <VArrow x={rightX + 28} y={topY + 20} dir={1} len={16} color={ACCENT} />
          <Label x={rightX + 34} y={topY + 34} size={compact ? 11 : 12} color={ACCENT} anchor="start">
            Tiny pull
          </Label>
          <Label x={width / 2} y={118} size={compact ? 13 : 14} color={FG} weight={700}>
            Same acceleration: 10 m/s each second
          </Label>
        </g>
      )}

      {/* Tie callout on vacuum landing */}
      {beat === 1 && dropP >= 0.95 && (
        <g>
          <rect x={width / 2 - 58} y={112} width={116} height={28} rx={8} fill={ACCENT} />
          <Label x={width / 2} y={131} size={13} color="var(--bg)" weight={700}>
            Exact tie!
          </Label>
        </g>
      )}
    </svg>
  );
}

export function Section1Visual({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const beats = variant === 'game' ? S1_GAME_BEATS : variant === 'simpler' ? S1_SIMPLE_BEATS : S1_STD_BEATS;
  return (
    <Animated beats={beats} label="Heavy and light objects falling in air vs vacuum">
      <S1Scene variant={variant} />
    </Animated>
  );
}

/* ================================================================== */
/* Section 2: Speed grows by about 10 m/s each second                 */
/* ================================================================== */

const S2_STD_BEATS: AnimatedBeat[] = [
  { caption: '0 seconds: released from rest at 0 m/s', durationMs: 1800 },
  { caption: 'After 1 second: speed is 10 m/s, fallen 5 meters', durationMs: 2200 },
  { caption: 'After 2 seconds: speed is 20 m/s, fallen 20 meters', durationMs: 2400 },
  { caption: 'After 3 seconds: speed is 30 m/s, fallen 45 meters — wider gap each second!', durationMs: 2800 },
];

const S2_SIMPLE_BEATS: AnimatedBeat[] = [
  { caption: 'Start (0 s): holding the ball still at 0 m/s', durationMs: 1800 },
  { caption: 'After 1 second: 10 m/s, dropped 5 meters', durationMs: 2300 },
  { caption: 'After 2 seconds: 20 m/s, dropped 20 meters — 4× farther in 2× the time!', durationMs: 2800 },
];

const S2_GAME_BEATS: AnimatedBeat[] = [
  { caption: '0 s: stepping off the ledge at 0 m/s (safe)', durationMs: 1800 },
  { caption: '1 s: falling at 10 m/s after 5 m (tiny bump)', durationMs: 2200 },
  { caption: '2 s: falling at 20 m/s after 20 m (heavy fall damage!)', durationMs: 2400 },
  { caption: '3 s: falling at 30 m/s after 45 m (critical impact!)', durationMs: 2800 },
];

function S2Scene({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const { beat, progress } = useAnimatedFrame();
  const { width, compact } = useScene();
  const H = 232;
  const maxDist = variant === 'simpler' ? 20 : 45;
  const topY = 34;
  const botY = 204;
  const yOf = (m: number) => topY + (m / maxDist) * (botY - topY);

  // Compute current time t smoothly from beat + progress
  const tStart = beat === 0 ? 0 : beat - 1;
  const tEnd = beat;
  const t = beat === 0 ? 0 : lerp(tStart, tEnd, easeInOut(phase(progress, 0.05, 0.85)));
  const dist = 0.5 * 10 * t * t;
  const speed = 10 * t;

  const dropX = compact ? 110 : 180;
  const marks = variant === 'simpler' ? [0, 5, 20] : [0, 5, 20, 45];
  const cardX = compact ? 175 : 310;
  const cardW = width - cardX - 20;

  return (
    <svg viewBox={`0 0 ${width} ${H}`} className="block h-auto w-full select-none" role="img">
      {/* Vertical ruler */}
      <line x1={dropX - 42} y1={topY} x2={dropX - 42} y2={botY} stroke={BORDER} strokeWidth={2} />
      {marks.map((m) => {
        const y = yOf(m);
        const reached = dist >= m - 0.3;
        return (
          <g key={m}>
            <line x1={dropX - 48} y1={y} x2={dropX - 34} y2={y} stroke={reached ? ACCENT : BORDER} strokeWidth={2} />
            <Label x={dropX - 54} y={y + 4} size={12} color={reached ? FG : MUTED} anchor="end" weight={reached ? 700 : 500}>
              {m} m
            </Label>
            <line
              x1={dropX - 26}
              y1={y}
              x2={dropX + 26}
              y2={y}
              stroke={reached ? ACCENT : BORDER}
              strokeWidth={1}
              strokeDasharray="3 3"
              opacity={0.5}
            />
          </g>
        );
      })}

      {/* Ghost snapshots at previous seconds */}
      {[1, 2].map((sec) => {
        if (sec >= t || (variant === 'simpler' && sec > 1)) return null;
        const gy = yOf(0.5 * 10 * sec * sec);
        return <circle key={sec} cx={dropX} cy={gy} r={7} fill={ACCENT} opacity={0.22} />;
      })}

      {/* Falling object */}
      {variant === 'standard' ? (
        <PhoneShape x={dropX} y={yOf(dist)} />
      ) : variant === 'game' ? (
        <HeroDiver x={dropX} y={yOf(dist)} />
      ) : (
        <circle cx={dropX} cy={yOf(dist)} r={11} fill={ACCENT} />
      )}

      {/* Downward speed arrow */}
      <VArrow x={dropX + 24} y={yOf(dist)} dir={1} len={Math.min(46, speed * 1.4)} color={ORANGE} />

      {/* Live readout card on right */}
      <rect x={cardX} y={36} width={cardW} height={154} rx={12} fill={SUBTLE} stroke={BORDER} strokeWidth={1.4} />
      <Label x={cardX + 16} y={64} size={12} color={MUTED} anchor="start" weight={600}>
        TIME FALLING
      </Label>
      <Label x={cardX + 16} y={88} size={20} color={FG} anchor="start" weight={700}>
        {t.toFixed(1)} s
      </Label>
      <Label x={cardX + 16} y={118} size={12} color={MUTED} anchor="start" weight={600}>
        SPEED (+10 EACH SEC)
      </Label>
      <Label x={cardX + 16} y={142} size={20} color={ORANGE} anchor="start" weight={700}>
        {Math.round(speed)} m/s
      </Label>
      <Label x={cardX + 16} y={172} size={13} color={ACCENT} anchor="start" weight={700}>
        {variant === 'game'
          ? speed < 12
            ? 'Fall risk: Safe'
            : speed < 22
              ? 'Fall risk: Heavy'
              : 'Fall risk: Critical!'
          : `Distance: ${Math.round(dist)} m`}
      </Label>
    </svg>
  );
}

export function Section2Visual({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const beats = variant === 'game' ? S2_GAME_BEATS : variant === 'simpler' ? S2_SIMPLE_BEATS : S2_STD_BEATS;
  return (
    <Animated beats={beats} label="Falling speed gaining 10 meters per second each second">
      <S2Scene variant={variant} />
    </Animated>
  );
}

/* ================================================================== */
/* Section 3: Air pushes back — drag and terminal speed               */
/* ================================================================== */

const S3_STD_BEATS: AnimatedBeat[] = [
  { caption: 'Just jumped: gravity pulls hard while upward air drag is tiny — speeding up!', durationMs: 2600 },
  { caption: 'Faster fall: upward air drag grows to match gravity — steady 55 m/s terminal speed', durationMs: 2800 },
  { caption: 'Parachute opens: huge air drag slows the diver to a gentle 5 m/s landing', durationMs: 2800 },
];

const S3_SIMPLE_BEATS: AnimatedBeat[] = [
  { caption: 'Starts falling: gravity pulls harder than the air pushes back', durationMs: 2500 },
  { caption: 'Balance point: air pushes up just as hard as gravity pulls down — steady speed', durationMs: 2800 },
  { caption: 'Open a wide canopy: catches much more air and drops to a slow, safe speed', durationMs: 2800 },
];

const S3_GAME_BEATS: AnimatedBeat[] = [
  { caption: 'Drop ship jump: freefall speed climbs fast while air drag is small', durationMs: 2600 },
  { caption: 'Max dive speed cap (55 m/s): air drag matches gravity, so speed stops climbing', durationMs: 2800 },
  { caption: 'Deploy glider: massive drag slows your descent to 5 m/s for touchdown', durationMs: 2800 },
];

function S3Scene({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const { beat, progress } = useAnimatedFrame();
  const { width, compact } = useScene();
  const H = 224;
  const p = easeInOut(phase(progress, 0.08, 0.88));

  const gravityLen = 46;
  let dragLen = 8;
  let speed = 12;
  let chuteOpen = false;
  let statusText = 'Speeding up';

  if (beat === 0) {
    dragLen = lerp(4, 16, p);
    speed = lerp(5, 28, p);
    statusText = 'Speeding up';
  } else if (beat === 1) {
    dragLen = lerp(22, gravityLen, p);
    speed = lerp(35, 55, p);
    statusText = p > 0.75 ? 'Terminal speed (balanced!)' : 'Approaching top speed';
  } else {
    chuteOpen = true;
    dragLen = lerp(74, gravityLen, p);
    speed = lerp(55, 5, p);
    statusText = p > 0.75 ? 'Slow steady landing (5 m/s)' : 'Braking with air!';
  }

  const diverX = compact ? 115 : 190;
  const diverY = 126;
  const cardX = compact ? 190 : 320;
  const cardW = width - cardX - 20;

  // Scrolling wind streaks to convey falling speed
  const streakOffset = ((progress * (beat === 2 ? 40 : 140)) % 44);

  return (
    <svg viewBox={`0 0 ${width} ${H}`} className="block h-auto w-full select-none" role="img">
      {/* Upward-moving wind lines */}
      <g stroke={MUTED} strokeWidth={1.5} strokeLinecap="round" opacity={0.3}>
        {[diverX - 58, diverX - 36, diverX + 44, diverX + 62].map((wx, i) => {
          const wy = 190 - ((streakOffset + i * 33) % 150);
          return <line key={i} x1={wx} y1={wy} x2={wx} y2={wy - 18} />;
        })}
      </g>

      {/* Diver or raindrop/canopy */}
      <HeroDiver x={diverX} y={diverY} chuteOpen={chuteOpen} />

      {/* Downward gravity arrow */}
      <VArrow x={diverX - 28} y={diverY + 4} dir={1} len={gravityLen} color={ORANGE} />
      <Label x={diverX - 34} y={diverY + 34} size={11} color={ORANGE} anchor="end" weight={700}>
        Gravity
      </Label>

      {/* Upward air drag arrow */}
      <VArrow x={diverX + 28} y={diverY - 4} dir={-1} len={dragLen} color={ACCENT} />
      <Label x={diverX + 34} y={diverY - 22} size={11} color={ACCENT} anchor="start" weight={700}>
        Air drag
      </Label>

      {/* Readout panel */}
      <rect x={cardX} y={36} width={cardW} height={152} rx={12} fill={SUBTLE} stroke={BORDER} strokeWidth={1.4} />
      <Label x={cardX + 16} y={64} size={12} color={MUTED} anchor="start" weight={600}>
        {variant === 'game' ? 'DIVE SPEED' : 'FALL SPEED'}
      </Label>
      <Label x={cardX + 16} y={92} size={22} color={FG} anchor="start" weight={700}>
        {Math.round(speed)} m/s
      </Label>
      <Label x={cardX + 16} y={120} size={12} color={MUTED} anchor="start" weight={600}>
        FORCES
      </Label>
      <Label x={cardX + 16} y={142} size={13} color={beat === 1 ? ACCENT : ORANGE} anchor="start" weight={700}>
        {beat === 0 ? 'Gravity > Air drag' : beat === 1 ? 'Gravity = Air drag' : 'Air drag brakes fall'}
      </Label>
      <Label x={cardX + 16} y={170} size={12} color={FG} anchor="start" weight={600}>
        {statusText}
      </Label>
    </svg>
  );
}

export function Section3Visual({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const beats = variant === 'game' ? S3_GAME_BEATS : variant === 'simpler' ? S3_SIMPLE_BEATS : S3_STD_BEATS;
  return (
    <Animated beats={beats} label="Air drag growing until it balances gravity at terminal speed">
      <S3Scene variant={variant} />
    </Animated>
  );
}

