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
    <text x={x} y={y} textAnchor={anchor} fontSize={size ?? (compact ? 13.5 : 14)} fontWeight={weight} fill={color}>
      {children}
    </text>
  );
}

function TruckShape({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-36} y={-28} width={48} height={24} rx={3} fill={ORANGE} />
      <path d="M12 -22 L28 -22 L34 -12 L34 -4 L12 -4 Z" fill={ORANGE} opacity={0.85} />
      <rect x={16} y={-19} width={11} height={8} rx={1.5} fill="var(--bg)" opacity={0.85} />
      <circle cx={-22} cy={-2} r={6} fill={FG} />
      <circle cx={0} cy={-2} r={6} fill={FG} />
      <circle cx={24} cy={-2} r={6} fill={FG} />
    </g>
  );
}

function BikeShape({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={ACCENT} strokeWidth={2.2} fill="none">
      <circle cx={-12} cy={-6} r={6} />
      <circle cx={12} cy={-6} r={6} />
      <path d="M-12 -6 L0 -16 L12 -6 M0 -16 L-4 -22 M8 -16 L12 -6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={-2} cy={-27} r={4} fill={ACCENT} stroke="none" />
    </g>
  );
}

function CartShape({ x, y, full = false }: { x: number; y: number; full?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {full && (
        <g fill={ORANGE} opacity={0.85}>
          <rect x={-14} y={-30} width={10} height={11} rx={2} />
          <rect x={-2} y={-33} width={11} height={14} rx={2} />
          <circle cx={13} cy={-25} r={5} />
        </g>
      )}
      <path
        d="M-24 -26 L-18 -26 L-14 -8 L16 -8 L20 -22 L-16 -22"
        fill="none"
        stroke={full ? ORANGE : ACCENT}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={-10} cy={-3} r={3.5} fill={FG} />
      <circle cx={12} cy={-3} r={3.5} fill={FG} />
    </g>
  );
}

function CarShape({ x, y, crumple = 0 }: { x: number; y: number; crumple?: number }) {
  const nose = 30 - crumple * 12;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d={`M-30 0 L-30 -11 Q-30 -15 -25 -15 L-15 -15 L-8 -25 L10 -25 L18 -15 L${nose - 3} -15 Q${nose} -15 ${nose} -10 L${nose} 0 Z`}
        fill={ACCENT}
      />
      <path d="M-12 -16 L-6 -22 L2 -22 L2 -16 Z M5 -22 L10 -22 L15 -16 L5 -16 Z" fill="var(--bg)" opacity={0.85} />
      <circle cx={-17} cy={0} r={5.5} fill={FG} />
      <circle cx={14 - crumple * 4} cy={0} r={5.5} fill={FG} />
    </g>
  );
}

/* ================================================================== */
/* Section 1: Momentum — how hard something is to stop                */
/* ================================================================== */

const S1_STD_BEATS: AnimatedBeat[] = [
  { caption: 'A light bicycle (80 kg) at 10 m/s carries 800 units of momentum', durationMs: 2600 },
  { caption: 'A heavy truck (10,000 kg) crawling at 2 m/s carries 20,000 units — 25× harder to stop!', durationMs: 3000 },
  { caption: 'Momentum = Heaviness × Speed: both mass and speed decide how hard it is to stop', durationMs: 2800 },
];

const S1_SIMPLE_BEATS: AnimatedBeat[] = [
  { caption: 'An empty shopping cart rolls easily — one hand stops it right away', durationMs: 2500 },
  { caption: 'Fill the cart with heavy groceries at the same speed — way harder to stop!', durationMs: 2800 },
  { caption: 'Push the full cart twice as fast — twice as hard to stop again!', durationMs: 2800 },
];

const S1_GAME_BEATS: AnimatedBeat[] = [
  { caption: 'Fast scout (weight 1 × speed 10) = knockback 10', durationMs: 2500 },
  { caption: 'Slow tank boss (weight 10 × speed 3) = knockback 30 — 3× harder to block!', durationMs: 2900 },
  { caption: 'Knockback power = Weight × Speed', durationMs: 2600 },
];

function S1Scene({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const { beat, progress } = useAnimatedFrame();
  const { width, compact } = useScene();
  const H = 220;
  const p = easeInOut(phase(progress, 0.08, 0.85));

  const lane1Y = 82;
  const lane2Y = 158;
  const startX = 64;
  const endX = compact ? 230 : 370;

  const topX = beat === 0 ? lerp(startX, endX, p) : endX;
  const botX = beat === 0 ? startX : beat === 1 ? lerp(startX, endX - 50, p) : endX - 50;

  const barX = compact ? 255 : 420;
  const maxBarW = width - barX - 24;
  const topBarFrac = variant === 'game' ? 0.33 : variant === 'simpler' ? 0.25 : 0.12;
  const botBarFrac = beat === 0 ? 0 : beat === 1 ? lerp(0.1, variant === 'simpler' ? 0.55 : 1, p) : 1;

  return (
    <svg viewBox={`0 0 ${width} ${H}`} className="block h-auto w-full select-none" role="img">
      {/* Top lane */}
      <line x1={26} y1={lane1Y + 4} x2={barX - 16} y2={lane1Y + 4} stroke={BORDER} strokeWidth={1.8} />
      {variant === 'standard' ? (
        <BikeShape x={topX} y={lane1Y + 4} />
      ) : variant === 'simpler' ? (
        <CartShape x={topX} y={lane1Y + 4} full={false} />
      ) : (
        <g transform={`translate(${topX} ${lane1Y - 12})`}>
          <circle cx={0} cy={0} r={11} fill={ACCENT} />
          <text x={0} y={4} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--bg)">
            1×
          </text>
        </g>
      )}
      <Label x={30} y={36} size={12} color={ACCENT} anchor="start" weight={700}>
        {variant === 'standard'
          ? 'Bike: 80 kg × 10 m/s'
          : variant === 'simpler'
            ? 'Empty cart (walking speed)'
            : 'Scout: weight 1 × speed 10'}
      </Label>

      {/* Top momentum bar */}
      <Label x={barX} y={58} size={11} color={MUTED} anchor="start">
        {variant === 'game' ? 'KNOCKBACK' : 'MOMENTUM'}
      </Label>
      <rect x={barX} y={66} width={maxBarW} height={16} rx={4} fill={SUBTLE} stroke={BORDER} strokeWidth={1} />
      <rect x={barX} y={66} width={Math.max(10, maxBarW * topBarFrac)} height={16} rx={4} fill={ACCENT} />
      <Label x={barX} y={98} size={11.5} color={ACCENT} anchor="start" weight={700}>
        {variant === 'standard' ? '800' : variant === 'simpler' ? 'Easy to stop' : '10'}
      </Label>

      {/* Bottom lane */}
      <line x1={26} y1={lane2Y + 4} x2={barX - 16} y2={lane2Y + 4} stroke={BORDER} strokeWidth={1.8} />
      {variant === 'standard' ? (
        <TruckShape x={botX} y={lane2Y + 4} />
      ) : variant === 'simpler' ? (
        <CartShape x={botX} y={lane2Y + 4} full={true} />
      ) : (
        <g transform={`translate(${botX} ${lane2Y - 16})`}>
          <rect x={-18} y={-16} width={36} height={32} rx={6} fill={ORANGE} />
          <text x={0} y={5} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--bg)">
            10×
          </text>
        </g>
      )}
      <Label x={30} y={118} size={12} color={ORANGE} anchor="start" weight={700}>
        {variant === 'standard'
          ? 'Truck: 10,000 kg × 2 m/s'
          : variant === 'simpler'
            ? beat === 2
              ? 'Full cart (2× faster!)'
              : 'Full cart (walking speed)'
            : 'Tank: weight 10 × speed 3'}
      </Label>

      {/* Bottom momentum bar */}
      <rect x={barX} y={142} width={maxBarW} height={16} rx={4} fill={SUBTLE} stroke={BORDER} strokeWidth={1} />
      <rect x={barX} y={142} width={maxBarW * botBarFrac} height={16} rx={4} fill={ORANGE} />
      <Label x={barX} y={174} size={11.5} color={ORANGE} anchor="start" weight={700}>
        {beat === 0
          ? 'Waiting…'
          : variant === 'standard'
            ? '20,000 (25× more!)'
            : variant === 'simpler'
              ? beat === 2
                ? 'Much harder!'
                : 'Harder to stop'
              : '30 (3× more!)'}
      </Label>

      {/* Summary banner on beat 2 */}
      {beat === 2 && (
        <Label x={width / 2} y={206} size={13} color={FG} weight={700}>
          Momentum = Heaviness × Speed
        </Label>
      )}
    </svg>
  );
}

export function Section1Visual({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const beats = variant === 'game' ? S1_GAME_BEATS : variant === 'simpler' ? S1_SIMPLE_BEATS : S1_STD_BEATS;
  return (
    <Animated beats={beats} label="Comparing momentum of light fast objects vs heavy slow objects">
      <S1Scene variant={variant} />
    </Animated>
  );
}

/* ================================================================== */
/* Section 2: Why stopping slowly hurts way less                      */
/* ================================================================== */

const S2_STD_BEATS: AnimatedBeat[] = [
  { caption: 'Rigid bumper stops in 0.02 s — massive force spike!', durationMs: 2800 },
  { caption: 'Crumple zone + airbag stretches the stop to 0.20 s — 1/10th the peak force!', durationMs: 3200 },
];

const S2_SIMPLE_BEATS: AnimatedBeat[] = [
  { caption: 'Egg hits hard floor: stops in a tiny instant — big force cracks the shell!', durationMs: 2800 },
  { caption: 'Egg hits thick pillow: sinks in over 10× more time — gentle force, shell survives!', durationMs: 3200 },
];

const S2_GAME_BEATS: AnimatedBeat[] = [
  { caption: 'Stiff-leg landing: instant stop — giant red HP damage spike!', durationMs: 2800 },
  { caption: 'Parkour roll: stretches the stop out — tiny force, zero HP lost!', durationMs: 3200 },
];

function S2Scene({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const { beat, progress } = useAnimatedFrame();
  const { width, compact } = useScene();
  const H = 224;
  const p = easeInOut(phase(progress, 0.08, 0.85));
  const soft = beat === 1;

  // Left half: physical scene. Right half: Force vs Time pulse!
  const splitX = compact ? 185 : 320;
  const chartX = splitX + 26;
  const chartW = width - chartX - 20;
  const baseY = 176;

  // Car/Egg/Hero animation on left
  const wallX = splitX - 24;
  const objX = lerp(52, soft ? wallX - 22 : wallX - 30, Math.min(1, p * 1.1));
  const crumple = soft && p > 0.55 ? (p - 0.55) / 0.45 : 0;

  // Force pulse curve on right
  const spikePath = `M${chartX + 12} ${baseY} L${chartX + 20} ${baseY - 122} L${chartX + 28} ${baseY} Z`;
  const widePath = `M${chartX + 12} ${baseY} Q${chartX + 12 + chartW * 0.45} ${baseY - 30} ${chartX + 12 + chartW * 0.85} ${baseY} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${H}`} className="block h-auto w-full select-none" role="img">
      {/* Left physical scene */}
      <Label x={splitX / 2} y={28} size={12.5} color={soft ? ACCENT : ORANGE} weight={700}>
        {variant === 'standard'
          ? soft
            ? 'Crumple zone (0.20 s)'
            : 'Rigid wall (0.02 s)'
          : variant === 'simpler'
            ? soft
              ? 'Thick pillow (slow stop)'
              : 'Hard floor (instant stop)'
            : soft
              ? 'Parkour roll (slow stop)'
              : 'Stiff landing (instant stop)'}
      </Label>

      {/* Surface / wall / pillow */}
      <line x1={22} y1={146} x2={wallX + 10} y2={146} stroke={BORDER} strokeWidth={2} />
      {soft ? (
        <rect
          x={wallX - 18 + crumple * 10}
          y={104}
          width={24 - crumple * 10}
          height={42}
          rx={6}
          fill={ACCENT}
          fillOpacity={0.32}
          stroke={ACCENT}
          strokeWidth={2}
        />
      ) : (
        <rect x={wallX} y={96} width={10} height={50} rx={2} fill={ORANGE} />
      )}

      {/* Actor */}
      {variant === 'standard' ? (
        <CarShape x={objX} y={142} crumple={crumple} />
      ) : variant === 'simpler' ? (
        <g transform={`translate(${objX} 128)`}>
          <ellipse cx={0} cy={0} rx={12} ry={16} fill={soft ? ACCENT : ORANGE} fillOpacity={0.25} stroke={soft ? ACCENT : ORANGE} strokeWidth={2.2} />
          {!soft && p > 0.75 && (
            <path d="M-4 -6 L2 0 L-3 5 L4 8" stroke={ORANGE} strokeWidth={2} fill="none" />
          )}
        </g>
      ) : (
        <g transform={`translate(${objX} 130) rotate(${soft ? crumple * 320 : 0})`}>
          <circle cx={0} cy={-10} r={7} fill={soft ? ACCENT : ORANGE} />
          <rect x={-6} y={-2} width={12} height={15} rx={4} fill={soft ? ACCENT : ORANGE} />
        </g>
      )}

      <Label x={splitX / 2} y={182} size={12} color={soft ? ACCENT : ORANGE} weight={700}>
        {soft ? '10× longer stop → 1/10th force' : 'Tiny stop time → huge spike!'}
      </Label>

      {/* Right force-vs-time pulse chart */}
      <line x1={chartX} y1={42} x2={chartX} y2={baseY} stroke={BORDER} strokeWidth={1.5} />
      <line x1={chartX} y1={baseY} x2={width - 18} y2={baseY} stroke={BORDER} strokeWidth={1.5} />
      <Label x={chartX + chartW / 2} y={28} size={12} color={MUTED} weight={600}>
        FORCE OVER TIME
      </Label>
      <path
        d={soft ? widePath : spikePath}
        fill={soft ? ACCENT : ORANGE}
        fillOpacity={0.3}
        stroke={soft ? ACCENT : ORANGE}
        strokeWidth={2.4}
      />
      <Label x={chartX + chartW / 2} y={198} size={11.5} color={MUTED}>
        Same momentum, stretched over time
      </Label>
    </svg>
  );
}

export function Section2Visual({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const beats = variant === 'game' ? S2_GAME_BEATS : variant === 'simpler' ? S2_SIMPLE_BEATS : S2_STD_BEATS;
  return (
    <Animated beats={beats} label="Force pulse dropping as stopping time stretches">
      <S2Scene variant={variant} />
    </Animated>
  );
}

/* ================================================================== */
/* Section 3: Seatbelts, phone cases & real-life decisions            */
/* ================================================================== */

const S3_STD_BEATS: AnimatedBeat[] = [
  { caption: 'No seatbelt: car stops in 0.20 s, but you fly into the dash and stop in 0.01 s!', durationMs: 2800 },
  { caption: 'Seatbelt + airbag: ties you to the crumple zone so you share the full 0.20 s stop', durationMs: 3000 },
];

const S3_SIMPLE_BEATS: AnimatedBeat[] = [
  { caption: 'Bare phone hits tile: stops in 0.001 s — huge force shatters the glass', durationMs: 2700 },
  { caption: 'Soft bumper case squishes: stretches the stop 5× longer — 5× less force, screen survives!', durationMs: 3000 },
];

const S3_GAME_BEATS: AnimatedBeat[] = [
  { caption: 'No energy cushion: slamming the wall stops you instantly — massive HP loss!', durationMs: 2700 },
  { caption: 'Energy cushion ON: stretches the stop over 0.20 s — low force, walk away fine!', durationMs: 3000 },
];

function S3Scene({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const { beat, progress } = useAnimatedFrame();
  const { width, compact } = useScene();
  const H = 204;
  const p = easeInOut(phase(progress, 0.08, 0.85));
  const safe = beat === 1;

  const stopMs = variant === 'simpler' ? (safe ? '0.005 s' : '0.001 s') : safe ? '0.20 s' : '0.01 s';
  const forceMult = variant === 'simpler' ? (safe ? '1× (Safe)' : '5× (Crack!)') : safe ? '1× (10 Gs)' : '20× (200 Gs!)';

  const leftCx = width * 0.3;
  const rightX = compact ? 200 : 350;
  const rightW = width - rightX - 20;

  return (
    <svg viewBox={`0 0 ${width} ${H}`} className="block h-auto w-full select-none" role="img">
      {/* Visual box on left */}
      <rect x={18} y={20} width={rightX - 36} height={164} rx={12} fill={SUBTLE} stroke={BORDER} strokeWidth={1.3} />
      <Label x={leftCx} y={44} size={12.5} color={safe ? ACCENT : ORANGE} weight={700}>
        {variant === 'standard'
          ? safe
            ? 'Seatbelt + Airbag ON'
            : 'No Seatbelt'
          : variant === 'simpler'
            ? safe
              ? 'Soft Bumper Case'
              : 'Bare Glass Phone'
            : safe
              ? 'Cushion Shield ON'
              : 'No Cushion'}
      </Label>

      {/* Moving passenger / phone / player */}
      <line x1={38} y1={142} x2={rightX - 34} y2={142} stroke={BORDER} strokeWidth={2} />
      {safe && (
        <circle
          cx={leftCx + 28}
          cy={114}
          r={18}
          fill={ACCENT}
          fillOpacity={0.25}
          stroke={ACCENT}
          strokeWidth={2}
        />
      )}
      <circle
        cx={lerp(leftCx - 36, safe ? leftCx + 12 : leftCx + 34, p)}
        cy={114}
        r={14}
        fill={safe ? ACCENT : ORANGE}
      />
      <rect x={leftCx + 48} y={84} width={8} height={58} rx={2} fill={BORDER} />
      <Label x={leftCx} y={168} size={11.5} color={MUTED}>
        {safe ? 'Gentle cushioned stop' : 'Sudden hard slam'}
      </Label>

      {/* Readout card on right */}
      <rect x={rightX} y={20} width={rightW} height={164} rx={12} fill={SUBTLE} stroke={BORDER} strokeWidth={1.3} />
      <Label x={rightX + 16} y={50} size={11.5} color={MUTED} anchor="start" weight={600}>
        STOPPING TIME
      </Label>
      <Label x={rightX + 16} y={76} size={20} color={FG} anchor="start" weight={700}>
        {stopMs}
      </Label>
      <Label x={rightX + 16} y={112} size={11.5} color={MUTED} anchor="start" weight={600}>
        PEAK IMPACT FORCE
      </Label>
      <Label x={rightX + 16} y={138} size={18} color={safe ? ACCENT : ORANGE} anchor="start" weight={700}>
        {forceMult}
      </Label>
      <Label x={rightX + 16} y={166} size={11.5} color={MUTED} anchor="start">
        {safe ? 'Same momentum, stretched out' : 'All momentum dumped at once'}
      </Label>
    </svg>
  );
}

export function Section3Visual({ variant }: { variant: 'standard' | 'simpler' | 'game' }) {
  const beats = variant === 'game' ? S3_GAME_BEATS : variant === 'simpler' ? S3_SIMPLE_BEATS : S3_STD_BEATS;
  return (
    <Animated beats={beats} label="How cushions and seatbelts stretch stopping time to cut force">
      <S3Scene variant={variant} />
    </Animated>
  );
}

