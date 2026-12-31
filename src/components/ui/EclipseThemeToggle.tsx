import React, { useEffect, useRef, useState } from 'react';
import { Spring1D, clamp, lerp, smoothstep } from '../../engine/spring';
import {
  themeTransition,
  type CelestialBurstEvent,
} from '../../engine/themeTransition';
import { useProgress } from '../../lib/progressContext';
import { LunarSphereRenderer } from './lunarSphere';

export interface EclipseThemeToggleProps {
  className?: string;
}

/**
 * Fixed geometry around a stationary center `(cx, cy)`:
 * - Rest: 34×34 round circle (`pill = 0`).
 * - Hover: expands symmetrically in place to a 57×34 centered capsule (`pill = 1`),
 *   showing both the 3D dark cratered lunar globe (left) and golden Sun (right).
 * - Unhover / Click: contracts symmetrically back to the 34×34 round circle while
 *   completing the solar-eclipse occultation or sunrise emergence monotonically.
 */
const GEOM = {
  slotW: 60,
  slotH: 38,
  haloSpan: 38,
  halfH: 17,
  sepMax: 11.4,
  rSunRest: 8.2,
  rSunPill: 7.5,
  rMoonRest: 8.75,
  rMoonPill: 7.85,
} as const;

type CelestialParticle =
  | {
      kind: 'baily';
      angle: number;
      radius: number;
      age: number;
      delay: number;
      life: number;
      size: number;
    }
  | {
      kind: 'corona-ray';
      angle: number;
      radius: number;
      speed: number;
      len: number;
      age: number;
      delay: number;
      life: number;
      width: number;
    }
  | {
      kind: 'star';
      angle: number;
      radius: number;
      age: number;
      delay: number;
      life: number;
      size: number;
      cross: boolean;
    }
  | {
      kind: 'sunbeam';
      angle: number;
      radius: number;
      speed: number;
      len: number;
      age: number;
      delay: number;
      life: number;
      width: number;
    }
  | {
      kind: 'dawn-mote';
      angle: number;
      radius: number;
      speed: number;
      drift: number;
      age: number;
      delay: number;
      life: number;
      size: number;
    };

function traceCapsule(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number
): void {
  const r = Math.min(halfW, halfH);
  const straight = Math.max(0, halfW - r);
  ctx.beginPath();
  ctx.arc(cx + straight, cy, r, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.arc(cx - straight, cy, r, Math.PI * 0.5, -Math.PI * 0.5);
  ctx.closePath();
}

export const EclipseThemeToggle: React.FC<EclipseThemeToggleProps> = ({
  className = '',
}) => {
  const { resolvedTheme, toggleTheme } = useProgress();
  const [hitExpanded, setHitExpanded] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lunarRendererRef = useRef<LunarSphereRenderer | null>(null);
  if (!lunarRendererRef.current) {
    lunarRendererRef.current = new LunarSphereRenderer();
  }

  const resolvedThemeRef = useRef(resolvedTheme);
  resolvedThemeRef.current = resolvedTheme;

  const hoveredRef = useRef(false);
  const hoverArmedRef = useRef(false);
  const currentPillRef = useRef(0);
  const clickStartPillRef = useRef(0);
  const wakeLoopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pillSpring = new Spring1D(0);
    let particles: CelestialParticle[] = [];
    let rafId = 0;
    let lastTs: number | null = null;
    let elapsed = 0;
    let rng = 0x51a7c9e3;

    const rand = () => {
      rng = (rng * 1664525 + 1013904223) >>> 0;
      return rng / 4294967296;
    };

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    const spawnCelestialParticles = (ev: CelestialBurstEvent) => {
      if (mq?.matches) return;
      particles = [];

      if (ev.direction === 'to-dark') {
        // 1. Baily's beads: final pinpoints of sunlight pinched along the closing eastern solar limb
        for (let i = 0; i < 5; i += 1) {
          const frac = (i - 2) / 2;
          particles.push({
            kind: 'baily',
            angle: frac * 0.46 + (rand() - 0.5) * 0.08,
            radius: GEOM.rSunRest * 0.96,
            age: 0,
            delay: Math.abs(frac) * 0.035,
            life: lerp(0.22, 0.34, rand()),
            size: lerp(0.9, 1.45, 1 - Math.abs(frac) * 0.5),
          });
        }

        // 2. Radial pearlescent coronal wisps breathing straight outward from totality
        const rayCount = 14;
        const baseTheta = rand() * Math.PI * 2;
        for (let i = 0; i < rayCount; i += 1) {
          const angle = baseTheta + (i / rayCount) * Math.PI * 2 + (rand() - 0.5) * 0.22;
          const longStreamer = i % 3 === 0;
          particles.push({
            kind: 'corona-ray',
            angle,
            radius: GEOM.rMoonRest * 1.02,
            speed: longStreamer ? lerp(20, 28, rand()) : lerp(12, 19, rand()),
            len: longStreamer ? lerp(5.5, 8.2, rand()) : lerp(3.2, 5.0, rand()),
            age: 0,
            delay: rand() * 0.06,
            life: longStreamer ? lerp(0.58, 0.78, rand()) : lerp(0.42, 0.60, rand()),
            width: longStreamer ? 1.1 : 0.75,
          });
        }

        // 3. Quiet stationary eclipse stars twinkling into view in the sudden night sky
        const starCount = 8;
        const starOffset = rand() * Math.PI * 2;
        for (let i = 0; i < starCount; i += 1) {
          const angle = starOffset + (i / starCount) * Math.PI * 2 + (rand() - 0.5) * 0.38;
          particles.push({
            kind: 'star',
            angle,
            radius: lerp(
              GEOM.rMoonRest * 1.52,
              GEOM.haloSpan * 0.84,
              ((i % 3) / 2) * 0.7 + rand() * 0.3
            ),
            age: 0,
            delay: 0.05 + rand() * 0.14,
            life: lerp(0.75, 1.08, rand()),
            size: lerp(0.65, 1.15, rand()),
            cross: i % 3 === 0,
          });
        }
      } else {
        // Sunrise / Daybreak: radial golden sunbeams + warm drifting morning light motes
        const beamCount = 12;
        const beamOffset = rand() * Math.PI * 2;
        for (let i = 0; i < beamCount; i += 1) {
          const angle = beamOffset + (i / beamCount) * Math.PI * 2 + (rand() - 0.5) * 0.16;
          const primary = i % 2 === 0;
          particles.push({
            kind: 'sunbeam',
            angle,
            radius: GEOM.rSunRest * 1.05,
            speed: primary ? lerp(22, 30, rand()) : lerp(15, 22, rand()),
            len: primary ? lerp(5.8, 8.5, rand()) : lerp(3.5, 5.4, rand()),
            age: 0,
            delay: rand() * 0.05,
            life: lerp(0.46, 0.68, rand()),
            width: primary ? 1.25 : 0.85,
          });
        }

        const moteCount = 10;
        const moteOffset = rand() * Math.PI * 2;
        for (let i = 0; i < moteCount; i += 1) {
          particles.push({
            kind: 'dawn-mote',
            angle: moteOffset + (i / moteCount) * Math.PI * 2 + (rand() - 0.5) * 0.4,
            radius: lerp(GEOM.rSunRest * 1.0, GEOM.rSunRest * 1.35, rand()),
            speed: lerp(13, 24, rand()),
            drift: (rand() - 0.5) * 0.35,
            age: 0,
            delay: rand() * 0.09,
            life: lerp(0.54, 0.82, rand()),
            size: lerp(0.75, 1.3, rand()),
          });
        }
      }
      wake();
    };

    const drawFrame = (dt: number): boolean => {
      const reducedMotion = Boolean(mq?.matches);
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const cssSize = GEOM.haloSpan * 2;
      const pxSize = Math.round(cssSize * dpr);

      if (canvas.width !== pxSize || canvas.height !== pxSize) {
        canvas.width = pxSize;
        canvas.height = pxSize;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssSize, cssSize);

      const snap = themeTransition.getSnapshot();
      const restingDark = resolvedThemeRef.current === 'dark';
      const darkness = snap.active ? snap.darkness : restingDark ? 1 : 0;

      const cx = GEOM.haloSpan;
      const cy = GEOM.haloSpan;
      const orbitSpan = GEOM.rSunRest + GEOM.rMoonRest + 3.2;
      const orbitAngle = -0.18;
      const orbitOutX = cx - Math.cos(orbitAngle) * orbitSpan;
      const orbitOutY = cy + Math.sin(orbitAngle) * orbitSpan;

      let pill: number;
      let sunX: number;
      const sunY = cy;
      let moonX: number;
      let moonY: number;
      let moonAlpha: number;

      if (snap.active) {
        // Phase-lock capsule contraction & body trajectories to the active eclipse/sunrise curve
        // so clicking from hover glides monotonically into the round target without slingshotting.
        const c0 = clickStartPillRef.current;
        const pTransit =
          snap.direction === 1
            ? clamp(snap.moonProgress, 0, 1)
            : clamp(1 - snap.moonProgress, 0, 1);

        pill = c0 * (1 - pTransit);
        pillSpring.snap(pill);
        sunX = cx + GEOM.sepMax * pill;

        if (snap.direction === 1) {
          // Light -> Dark: Moon sweeps monotonically from its hover/outer start directly onto (cx, cy)
          const startX = lerp(orbitOutX, cx - GEOM.sepMax, c0);
          const startY = lerp(orbitOutY, cy, c0);
          moonX = lerp(startX, cx, pTransit);
          moonY = lerp(startY, cy, pTransit);
          moonAlpha = clamp(
            Math.max(smoothstep(0.02, 0.30, c0), smoothstep(0.03, 0.25, pTransit)),
            0,
            1
          );
        } else {
          // Dark -> Light: Moon departs monotonically leftward while Sun centers into the round circle
          const startX = lerp(cx, cx - GEOM.sepMax, c0);
          const startY = cy;
          moonX = lerp(startX, orbitOutX, pTransit);
          moonY = lerp(startY, orbitOutY, pTransit);
          moonAlpha = clamp(
            lerp(
              smoothstep(0.03, 0.28, 1 - pTransit),
              1 - smoothstep(0.08, 0.76, pTransit),
              c0
            ),
            0,
            1
          );
        }
      } else {
        clickStartPillRef.current = 0;
        const wantPill = hoveredRef.current && hoverArmedRef.current && !reducedMotion;
        pillSpring.target = wantPill ? 1 : 0;
        pill = clamp(pillSpring.step(dt, 235, 0.88), 0, 1);

        sunX = cx + GEOM.sepMax * pill;
        if (restingDark) {
          moonX = lerp(cx, cx - GEOM.sepMax, pill);
          moonY = cy;
          moonAlpha = 1;
        } else {
          moonX = lerp(orbitOutX, cx - GEOM.sepMax, pill);
          moonY = lerp(orbitOutY, cy, pill);
          moonAlpha = clamp(smoothstep(0.02, 0.30, pill), 0, 1);
        }
      }

      currentPillRef.current = pill;

      const halfH = GEOM.halfH;
      const halfW = halfH + GEOM.sepMax * pill;
      const rSun = lerp(GEOM.rSunRest, GEOM.rSunPill, pill);
      const rMoon = lerp(GEOM.rMoonRest, GEOM.rMoonPill, pill);
      const moonScale = lerp(0.88, 1.0, moonAlpha);
      const rMoonDraw = rMoon * moonScale;

      // Physical disk overlap drives eclipse corona, chromosphere shift, and dark-globe crescent shading
      const dist = Math.hypot(moonX - sunX, moonY - sunY);
      const touchDist = Math.max(1, rSun + rMoonDraw);
      const overlap = (1 - clamp(dist / touchDist, 0, 1)) * moonAlpha;

      const sunExposure = 1 - smoothstep(0.70, 0.994, overlap);
      const totality = smoothstep(0.76, 0.992, overlap);
      const lunarOccultation = smoothstep(0.12, 0.98, overlap);
      const dawnBias =
        (snap.active && snap.direction === -1) || (!snap.active && restingDark)
          ? 0.92
          : 0.22;
      const breath = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(elapsed * 1.6);

      // 1. Centered Round-to-Pill Capsule Housing
      ctx.save();
      traceCapsule(ctx, cx, cy, halfW, halfH);

      const baseFillAlpha = lerp(0.045, 0.055, darkness);
      const baseChannel = Math.round(lerp(24, 255, darkness));
      ctx.fillStyle = `rgba(${baseChannel}, ${baseChannel}, ${Math.round(lerp(21, 250, darkness))}, ${baseFillAlpha.toFixed(3)})`;
      ctx.fill();

      if (pill > 0.005) {
        const horiz = ctx.createLinearGradient(cx - halfW, cy, cx + halfW, cy);
        if (darkness < 0.5) {
          horiz.addColorStop(0, `rgba(30, 41, 59, ${(pill * 0.10).toFixed(3)})`);
          horiz.addColorStop(0.48, `rgba(30, 41, 59, ${(pill * 0.045).toFixed(3)})`);
          horiz.addColorStop(1, `rgba(245, 182, 56, ${(pill * 0.18).toFixed(3)})`);
        } else {
          horiz.addColorStop(0, `rgba(186, 200, 235, ${(pill * 0.11).toFixed(3)})`);
          horiz.addColorStop(0.5, `rgba(255, 255, 255, ${(pill * 0.055).toFixed(3)})`);
          horiz.addColorStop(1, `rgba(255, 196, 88, ${(pill * 0.16).toFixed(3)})`);
        }
        ctx.fillStyle = horiz;
        ctx.fill();
      }

      const borderAlpha = lerp(
        lerp(0.13, 0.15, darkness),
        lerp(0.24, 0.28, darkness),
        pill
      );
      ctx.lineWidth = 1;
      ctx.strokeStyle =
        darkness < 0.5
          ? `rgba(24, 23, 21, ${borderAlpha.toFixed(3)})`
          : `rgba(255, 255, 255, ${borderAlpha.toFixed(3)})`;
      ctx.stroke();
      ctx.restore();

      // 2. Ambient Solar Photosphere Glow & Breathing Pearlescent Totality Corona
      if (sunExposure > 0.02) {
        const sunAuraR = rSun * (1.95 + pill * 0.12);
        const aura = ctx.createRadialGradient(sunX, sunY, rSun * 0.35, sunX, sunY, sunAuraR);
        const a0 = sunExposure * lerp(0.34, 0.26, darkness);
        aura.addColorStop(0, `rgba(255, 232, 138, ${a0.toFixed(3)})`);
        aura.addColorStop(0.55, `rgba(255, 196, 84, ${(a0 * 0.36).toFixed(3)})`);
        aura.addColorStop(1, 'rgba(255, 196, 84, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunAuraR, 0, Math.PI * 2);
        ctx.fill();
      }

      if (totality > 0.02) {
        ctx.save();
        ctx.translate(moonX, moonY);
        for (let lobe = 0; lobe < 2; lobe += 1) {
          ctx.save();
          ctx.rotate(lobe * 1.35 + elapsed * 0.05);
          ctx.scale(1.12, 0.92);
          const envR = rMoonDraw * (1.68 + breath * 0.08);
          const envGrad = ctx.createRadialGradient(0, 0, rMoonDraw * 0.94, 0, 0, envR);
          const cAlpha = totality * (0.28 + breath * 0.05);
          envGrad.addColorStop(0, `rgba(255, 248, 230, ${cAlpha.toFixed(3)})`);
          envGrad.addColorStop(0.46, `rgba(235, 226, 208, ${(cAlpha * 0.34).toFixed(3)})`);
          envGrad.addColorStop(1, 'rgba(210, 208, 228, 0)');
          ctx.fillStyle = envGrad;
          ctx.beginPath();
          ctx.arc(0, 0, envR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // 3. Action-Matched Celestial Effect Particles (Eclipse vs. Sunrise)
      if (particles.length > 0) {
        ctx.save();
        ctx.lineCap = 'round';
        const onLight = darkness < 0.45;
        const surviving: CelestialParticle[] = [];

        for (const p of particles) {
          if (p.delay > 0) {
            p.delay -= dt;
            surviving.push(p);
            continue;
          }
          p.age += dt;
          if (p.age >= p.life) continue;
          const u = clamp(p.age / p.life, 0, 1);

          if (p.kind === 'corona-ray') {
            const drag = Math.exp(-2.8 * u);
            p.radius += p.speed * drag * dt;
            const alpha =
              smoothstep(0, 0.12, u) * (1 - smoothstep(0.45, 1, u)) * (onLight ? 0.45 : 0.78);
            if (alpha > 0.01) {
              const r0 = Math.max(rMoonDraw * 0.98, p.radius - p.len * (1 - u * 0.45));
              const r1 = p.radius;
              const ca = Math.cos(p.angle);
              const sa = Math.sin(p.angle);
              const grad = ctx.createLinearGradient(
                moonX + ca * r0,
                moonY + sa * r0,
                moonX + ca * r1,
                moonY + sa * r1
              );
              grad.addColorStop(0, `rgba(255, 248, 232, ${(alpha * 0.95).toFixed(3)})`);
              grad.addColorStop(1, 'rgba(236, 232, 220, 0)');
              ctx.strokeStyle = grad;
              ctx.lineWidth = p.width;
              ctx.beginPath();
              ctx.moveTo(moonX + ca * r0, moonY + sa * r0);
              ctx.lineTo(moonX + ca * r1, moonY + sa * r1);
              ctx.stroke();
            }
          } else if (p.kind === 'star') {
            const twinkle = Math.sin(u * Math.PI);
            const alpha = Math.pow(twinkle, 0.85) * (onLight ? 0.35 : 0.88);
            if (alpha > 0.01) {
              const sx = cx + Math.cos(p.angle) * p.radius;
              const sy = cy + Math.sin(p.angle) * p.radius;
              ctx.fillStyle = `rgba(245, 247, 255, ${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
              ctx.fill();

              if (p.cross) {
                const arm = p.size * (2.4 + twinkle * 1.1);
                ctx.strokeStyle = `rgba(245, 247, 255, ${(alpha * 0.62).toFixed(3)})`;
                ctx.lineWidth = 0.65;
                ctx.beginPath();
                ctx.moveTo(sx - arm, sy);
                ctx.lineTo(sx + arm, sy);
                ctx.moveTo(sx, sy - arm);
                ctx.lineTo(sx, sy + arm);
                ctx.stroke();
              }
            }
          } else if (p.kind === 'sunbeam') {
            const drag = Math.exp(-2.2 * u);
            p.radius += p.speed * drag * dt;
            const alpha =
              smoothstep(0, 0.14, u) * (1 - smoothstep(0.42, 1, u)) * (onLight ? 0.72 : 0.82);
            if (alpha > 0.01) {
              const r0 = Math.max(rSun * 1.02, p.radius - p.len * (1 - u * 0.35));
              const r1 = p.radius;
              const ca = Math.cos(p.angle);
              const sa = Math.sin(p.angle);
              const grad = ctx.createLinearGradient(
                sunX + ca * r0,
                sunY + sa * r0,
                sunX + ca * r1,
                sunY + sa * r1
              );
              const rCol = onLight ? '234, 138, 16' : '255, 216, 112';
              grad.addColorStop(0, `rgba(${rCol}, ${alpha.toFixed(3)})`);
              grad.addColorStop(1, `rgba(${rCol}, 0)`);
              ctx.strokeStyle = grad;
              ctx.lineWidth = p.width;
              ctx.beginPath();
              ctx.moveTo(sunX + ca * r0, sunY + sa * r0);
              ctx.lineTo(sunX + ca * r1, sunY + sa * r1);
              ctx.stroke();
            }
          } else if (p.kind === 'dawn-mote') {
            p.radius += p.speed * Math.exp(-1.9 * u) * dt;
            p.angle += p.drift * dt;
            const alpha =
              smoothstep(0, 0.15, u) * (1 - smoothstep(0.5, 1, u)) * (onLight ? 0.68 : 0.8);
            if (alpha > 0.01) {
              const mx = sunX + Math.cos(p.angle) * p.radius;
              const my = sunY + Math.sin(p.angle) * p.radius;
              ctx.fillStyle = onLight
                ? `rgba(234, 146, 20, ${alpha.toFixed(3)})`
                : `rgba(255, 224, 130, ${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(mx, my, p.size * (1 - u * 0.35), 0, Math.PI * 2);
              ctx.fill();
            }
          }

          surviving.push(p);
        }
        particles = surviving;
        ctx.restore();
      }

      // 4. The Sun Disk (Limb-darkened golden photosphere -> blood-orange chromosphere near totality)
      if (overlap < 0.996) {
        const chromo = smoothstep(0.56, 0.94, overlap);
        const coreR = 255;
        const coreG = Math.round(lerp(252, lerp(214, 132, dawnBias), chromo));
        const coreB = Math.round(lerp(230, lerp(110, 44, dawnBias), chromo));

        const limbR = Math.round(lerp(252, lerp(242, 224, dawnBias), chromo));
        const limbG = Math.round(lerp(198, lerp(124, 68, dawnBias), chromo));
        const limbB = Math.round(lerp(62, lerp(34, 20, dawnBias), chromo));

        const sunGrad = ctx.createRadialGradient(
          sunX - rSun * 0.16,
          sunY - rSun * 0.16,
          rSun * 0.08,
          sunX,
          sunY,
          rSun
        );
        sunGrad.addColorStop(0, `rgb(${coreR}, ${coreG}, ${coreB})`);
        sunGrad.addColorStop(
          0.66,
          `rgb(${coreR}, ${Math.round((coreG + limbG) * 0.5)}, ${Math.round((coreB + limbB) * 0.5)})`
        );
        sunGrad.addColorStop(1, `rgb(${limbR}, ${limbG}, ${limbB})`);

        ctx.save();
        ctx.beginPath();
        ctx.arc(sunX, sunY, rSun, 0, Math.PI * 2);
        ctx.fillStyle = sunGrad;
        ctx.fill();
        ctx.restore();
      }

      // 5. Crisp Pearlescent Inner Solar Corona Ring hugging the Moon silhouette at totality
      if (totality > 0.03) {
        ctx.save();
        ctx.translate(moonX, moonY);
        const ringGrad = ctx.createRadialGradient(0, 0, rMoonDraw * 0.94, 0, 0, rMoonDraw * 1.24);
        ringGrad.addColorStop(0, `rgba(255, 250, 238, ${(totality * 0.96).toFixed(3)})`);
        ringGrad.addColorStop(
          0.42,
          `rgba(255, 245, 222, ${(totality * (0.8 + breath * 0.12)).toFixed(3)})`
        );
        ringGrad.addColorStop(1, 'rgba(255, 242, 210, 0)');
        ctx.fillStyle = ringGrad;
        ctx.beginPath();
        ctx.arc(0, 0, rMoonDraw * 1.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. 3D Cratered Dark Lunar Globe
      if (moonAlpha > 0.005) {
        const moonCanvas = lunarRendererRef.current?.render({
          diameterPx: Math.round(rMoonDraw * 2 * dpr),
          moonProgress: lunarOccultation,
          hoverLean: pill,
          dawnBias,
        });
        if (moonCanvas) {
          ctx.save();
          ctx.globalAlpha = moonAlpha;
          ctx.drawImage(
            moonCanvas,
            moonX - rMoonDraw,
            moonY - rMoonDraw,
            rMoonDraw * 2,
            rMoonDraw * 2
          );
          ctx.restore();
        }
      }

      // 7. Baily's Beads Foreground Pinpoints along the closing solar limb
      if (particles.length > 0) {
        for (const p of particles) {
          if (p.kind === 'baily' && p.delay <= 0 && p.age < p.life) {
            const u = clamp(p.age / p.life, 0, 1);
            const flash = Math.sin(u * Math.PI);
            const alpha = Math.pow(flash, 0.7) * 0.96;
            const bx = sunX + Math.cos(p.angle) * p.radius;
            const by = sunY + Math.sin(p.angle) * p.radius;
            const glowR = p.size * 2.8;
            const g = ctx.createRadialGradient(bx, by, 0, bx, by, glowR);
            g.addColorStop(0, `rgba(255, 255, 248, ${alpha.toFixed(3)})`);
            g.addColorStop(0.45, `rgba(255, 214, 120, ${(alpha * 0.55).toFixed(3)})`);
            g.addColorStop(1, 'rgba(255, 190, 80, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(bx, by, glowR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 8. Optical Diamond-Ring Limb Glint during active Second/Third Contact transit
      if (snap.active && overlap > 0.76 && overlap < 0.985) {
        const bell = Math.sin(clamp((overlap - 0.76) / 0.225, 0, 1) * Math.PI);
        const flare = Math.pow(bell, 1.35);
        if (flare > 0.02) {
          const contactAngle =
            dist > 0.05 ? Math.atan2(sunY - moonY, sunX - moonX) : -orbitAngle;
          const fx = sunX + Math.cos(contactAngle) * rSun * 0.9;
          const fy = sunY + Math.sin(contactAngle) * rSun * 0.9;
          const flareR = rMoonDraw * (0.7 + flare * 0.52);

          const flareGrad = ctx.createRadialGradient(fx, fy, 0, fx, fy, flareR);
          flareGrad.addColorStop(0, `rgba(255, 255, 250, ${(flare * 0.98).toFixed(3)})`);
          flareGrad.addColorStop(
            0.34,
            dawnBias > 0.6
              ? `rgba(255, 168, 76, ${(flare * 0.56).toFixed(3)})`
              : `rgba(255, 232, 146, ${(flare * 0.56).toFixed(3)})`
          );
          flareGrad.addColorStop(1, 'rgba(255, 200, 90, 0)');

          ctx.fillStyle = flareGrad;
          ctx.beginPath();
          ctx.arc(fx, fy, flareR, 0, Math.PI * 2);
          ctx.fill();

          for (let axis = 0; axis < 2; axis += 1) {
            ctx.save();
            ctx.translate(fx, fy);
            ctx.rotate(-0.18 + axis * Math.PI * 0.5);
            const needleLen = rMoonDraw * (axis === 0 ? 0.88 : 0.55) * (0.6 + flare * 0.6);
            ctx.scale(1, 0.11);
            const nGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, needleLen);
            nGrad.addColorStop(0, `rgba(255, 254, 245, ${(flare * 0.86).toFixed(3)})`);
            nGrad.addColorStop(1, 'rgba(255, 254, 245, 0)');
            ctx.fillStyle = nGrad;
            ctx.beginPath();
            ctx.arc(0, 0, needleLen, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      const wantPill =
        !snap.active && hoveredRef.current && hoverArmedRef.current && !reducedMotion;
      const pillSettled =
        Math.abs(pillSpring.value - pillSpring.target) < 0.0015 &&
        Math.abs(pillSpring.velocity) < 0.0015;

      return (
        snap.active ||
        particles.length > 0 ||
        wantPill ||
        !pillSettled ||
        (!reducedMotion && totality > 0.5 && !document.hidden)
      );
    };

    const tick = (ts: number) => {
      const dt =
        lastTs === null
          ? 1 / 60
          : Math.min(0.045, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      elapsed += dt;

      if (drawFrame(dt)) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
        lastTs = null;
      }
    };

    const wake = () => {
      if (!rafId) {
        lastTs = null;
        rafId = window.requestAnimationFrame(tick);
      }
    };
    wakeLoopRef.current = wake;

    drawFrame(1 / 60);
    wake();

    const unsubTransition = themeTransition.subscribe(() => wake());
    const unsubBurst = themeTransition.subscribeBurst(spawnCelestialParticles);

    const onVis = () => {
      if (!document.hidden) wake();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      unsubTransition();
      unsubBurst();
      document.removeEventListener('visibilitychange', onVis);
      if (rafId) window.cancelAnimationFrame(rafId);
      wakeLoopRef.current = null;
    };
  }, []);

  useEffect(() => {
    wakeLoopRef.current?.();
  }, [resolvedTheme]);

  const handleClick = () => {
    // Capture current pill expansion so the active transition contracts monotonically back to round
    clickStartPillRef.current = currentPillRef.current;
    hoverArmedRef.current = false;
    setHitExpanded(false);
    toggleTheme();
    wakeLoopRef.current?.();
  };

  const isDark = resolvedTheme === 'dark';
  const canvasCss = GEOM.haloSpan * 2;
  const hitW = hitExpanded ? 58 : 38;

  return (
    <div
      style={{ width: GEOM.slotW, height: GEOM.slotH }}
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
    >
      <button
        type="button"
        onClick={handleClick}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'touch') {
            hoveredRef.current = true;
            hoverArmedRef.current = true;
            setHitExpanded(true);
            wakeLoopRef.current?.();
          }
        }}
        onPointerLeave={() => {
          hoveredRef.current = false;
          hoverArmedRef.current = false;
          setHitExpanded(false);
          wakeLoopRef.current?.();
        }}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        style={{ width: hitW, height: GEOM.slotH }}
        className="learn-focus relative inline-flex items-center justify-center rounded-full cursor-pointer select-none"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{
            width: canvasCss,
            height: canvasCss,
            left: (hitW - canvasCss) * 0.5,
            top: (GEOM.slotH - canvasCss) * 0.5,
          }}
          className="pointer-events-none absolute block"
        />
      </button>
    </div>
  );
};
