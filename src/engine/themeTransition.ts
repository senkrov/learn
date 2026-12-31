import { clamp, lerp, smoothstep } from './spring';

export type ResolvedTheme = 'light' | 'dark';

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface CelestialBurstEvent {
  id: number;
  direction: 'to-dark' | 'to-light';
}

export interface ThemeTransitionSnapshot {
  /** Orbital eclipse progress: `0` = uncovered daylight Sun, `1` = totality over Sun. */
  moonProgress: number;
  /** Ambient surface darkness: `0` = warm-paper light (`#FAF8F4`), `1` = matte dark (`#121210`). */
  darkness: number;
  /** Whether an animated eclipse/sunrise transit is currently active. */
  active: boolean;
  /** Direction of the current or most recent transit (`1` -> dark eclipse, `-1` -> light dawn). */
  direction: 1 | -1;
}

interface ThemeTokenPair {
  cssVar: string;
  light: RgbaColor;
  dark: RgbaColor;
}

export function parseColorToken(raw: string): RgbaColor {
  const s = raw.trim();
  if (s.startsWith('#')) {
    let hex = s.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split('')
        .map((c) => c + c)
        .join('');
    }
    if (hex.length === 6) {
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: 1,
      };
    }
  }
  const match = s.match(
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/
  );
  if (match) {
    return {
      r: Number(match[1]),
      g: Number(match[2]),
      b: Number(match[3]),
      a: match[4] !== undefined ? Number(match[4]) : 1,
    };
  }
  return { r: 18, g: 18, b: 16, a: 1 };
}

export function formatRgbaToken(c: RgbaColor): string {
  const r = clamp(Math.round(c.r), 0, 255);
  const g = clamp(Math.round(c.g), 0, 255);
  const b = clamp(Math.round(c.b), 0, 255);
  const a = clamp(c.a, 0, 1);
  if (a >= 0.9995) {
    const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }
  return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(4))})`;
}

export function interpolateRgba(
  light: RgbaColor,
  dark: RgbaColor,
  tRaw: number
): RgbaColor {
  const t = clamp(tRaw, 0, 1);
  if (t <= 0) return light;
  if (t >= 1) return dark;
  return {
    r: clamp(lerp(light.r, dark.r, t), 0, 255),
    g: clamp(lerp(light.g, dark.g, t), 0, 255),
    b: clamp(lerp(light.b, dark.b, t), 0, 255),
    a: clamp(lerp(light.a, dark.a, t), 0, 1),
  };
}

/**
 * Physical solar-occultation luminance curve:
 * Early lunar approach dims gently while solar overlap transitions smoothly into totality.
 */
export function computeSurfaceDarknessFromMoon(moonProgress: number): number {
  const m = clamp(moonProgress, 0, 1);
  if (m <= 0) return 0;
  if (m >= 1) return 1;
  return clamp(m * 0.22 + smoothstep(0.28, 0.98, m) * 0.78, 0, 1);
}

const TOKEN_TABLE: readonly ThemeTokenPair[] = [
  { cssVar: '--bg', light: parseColorToken('#FAF8F4'), dark: parseColorToken('#121210') },
  { cssVar: '--surface', light: parseColorToken('#FFFFFF'), dark: parseColorToken('#191917') },
  { cssVar: '--surface-subtle', light: parseColorToken('#F1EFE9'), dark: parseColorToken('#22221F') },
  { cssVar: '--fg', light: parseColorToken('#181715'), dark: parseColorToken('#ECEAE4') },
  { cssVar: '--muted', light: parseColorToken('#646159'), dark: parseColorToken('#96938A') },
  {
    cssVar: '--border',
    light: parseColorToken('rgba(24, 23, 21, 0.09)'),
    dark: parseColorToken('rgba(255, 255, 255, 0.085)'),
  },
  {
    cssVar: '--border-strong',
    light: parseColorToken('rgba(24, 23, 21, 0.19)'),
    dark: parseColorToken('rgba(255, 255, 255, 0.17)'),
  },
  {
    cssVar: '--accent-physics',
    light: parseColorToken('#4F46E5'),
    dark: parseColorToken('#818CF8'),
  },
  {
    cssVar: '--accent-physics-soft',
    light: parseColorToken('rgba(79, 70, 229, 0.1)'),
    dark: parseColorToken('rgba(129, 140, 248, 0.14)'),
  },
  {
    cssVar: '--accent-health',
    light: parseColorToken('#1D4ED8'),
    dark: parseColorToken('#60A5FA'),
  },
  {
    cssVar: '--accent-health-soft',
    light: parseColorToken('rgba(29, 78, 216, 0.09)'),
    dark: parseColorToken('rgba(96, 165, 250, 0.12)'),
  },
  {
    cssVar: '--accent-time',
    light: parseColorToken('#B45309'),
    dark: parseColorToken('#F59E0B'),
  },
  {
    cssVar: '--accent-time-soft',
    light: parseColorToken('rgba(180, 83, 9, 0.1)'),
    dark: parseColorToken('rgba(245, 158, 11, 0.13)'),
  },
  {
    cssVar: '--accent-money',
    light: parseColorToken('#15803D'),
    dark: parseColorToken('#4ADE80'),
  },
  {
    cssVar: '--accent-money-soft',
    light: parseColorToken('rgba(21, 128, 61, 0.09)'),
    dark: parseColorToken('rgba(74, 222, 128, 0.12)'),
  },
  {
    cssVar: '--accent-ai',
    light: parseColorToken('#0F766E'),
    dark: parseColorToken('#2DD4BF'),
  },
  {
    cssVar: '--accent-ai-soft',
    light: parseColorToken('rgba(15, 118, 110, 0.1)'),
    dark: parseColorToken('rgba(45, 212, 191, 0.12)'),
  },
  {
    cssVar: '--diagram-secondary',
    light: parseColorToken('#C2410C'),
    dark: parseColorToken('#FB923C'),
  },
  {
    cssVar: '--diagram-secondary-soft',
    light: parseColorToken('rgba(194, 65, 12, 0.1)'),
    dark: parseColorToken('rgba(251, 146, 60, 0.13)'),
  },
  {
    cssVar: '--diagram-grid',
    light: parseColorToken('rgba(24, 23, 21, 0.065)'),
    dark: parseColorToken('rgba(255, 255, 255, 0.055)'),
  },
  {
    cssVar: '--diagram-axis',
    light: parseColorToken('#757168'),
    dark: parseColorToken('#85827A'),
  },
  {
    cssVar: '--status-pass',
    light: parseColorToken('#1E6B43'),
    dark: parseColorToken('#52B788'),
  },
  {
    cssVar: '--status-pass-soft',
    light: parseColorToken('rgba(30, 107, 67, 0.1)'),
    dark: parseColorToken('rgba(82, 183, 136, 0.13)'),
  },
  {
    cssVar: '--status-warn',
    light: parseColorToken('#B45309'),
    dark: parseColorToken('#FBBF24'),
  },
  {
    cssVar: '--status-warn-soft',
    light: parseColorToken('rgba(180, 83, 9, 0.11)'),
    dark: parseColorToken('rgba(251, 191, 36, 0.13)'),
  },
];

const TOKEN_MAP = new Map<string, ThemeTokenPair>(
  TOKEN_TABLE.map((pair) => [pair.cssVar, pair])
);

export function sampleThemeToken(cssVar: string, darkness: number): string {
  const pair = TOKEN_MAP.get(cssVar) ?? TOKEN_MAP.get('--accent-health')!;
  return formatRgbaToken(interpolateRgba(pair.light, pair.dark, darkness));
}

type TransitionListener = (snap: ThemeTransitionSnapshot) => void;
type BurstListener = (event: CelestialBurstEvent) => void;

class ThemeTransitionController {
  private snapshot: ThemeTransitionSnapshot;
  private listeners = new Set<TransitionListener>();
  private burstListeners = new Set<BurstListener>();
  private rafId = 0;
  private animStartMoon = 0;
  private animTargetMoon = 0;
  private animElapsed = 0;
  private animDuration = 0.56;
  private lastTs: number | null = null;
  private pendingBurst = false;
  private nextEventId = 1;
  private inlineApplied = false;

  constructor() {
    const initialDark =
      typeof document !== 'undefined'
        ? document.documentElement.getAttribute('data-theme') !== 'light'
        : true;
    const m = initialDark ? 1 : 0;
    this.snapshot = {
      moonProgress: m,
      darkness: m,
      active: false,
      direction: initialDark ? 1 : -1,
    };
  }

  getSnapshot(): ThemeTransitionSnapshot {
    return this.snapshot;
  }

  subscribe(fn: TransitionListener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  subscribeBurst(fn: BurstListener): () => void {
    this.burstListeners.add(fn);
    return () => {
      this.burstListeners.delete(fn);
    };
  }

  private emit(): void {
    for (const fn of this.listeners) {
      fn(this.snapshot);
    }
  }

  private emitBurst(direction: 'to-dark' | 'to-light'): void {
    const ev: CelestialBurstEvent = { id: this.nextEventId++, direction };
    for (const fn of this.burstListeners) {
      fn(ev);
    }
  }

  private prefersReducedMotion(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private applyRootTokens(darkness: number): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const targetAttr: ResolvedTheme = darkness >= 0.5 ? 'dark' : 'light';
    if (root.getAttribute('data-theme') !== targetAttr) {
      root.setAttribute('data-theme', targetAttr);
    }
    for (const pair of TOKEN_TABLE) {
      root.style.setProperty(
        pair.cssVar,
        formatRgbaToken(interpolateRgba(pair.light, pair.dark, darkness))
      );
    }
    this.inlineApplied = true;
  }

  private clearRootTokens(finalTheme: ResolvedTheme): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (root.getAttribute('data-theme') !== finalTheme) {
      root.setAttribute('data-theme', finalTheme);
    }
    if (this.inlineApplied) {
      for (const pair of TOKEN_TABLE) {
        root.style.removeProperty(pair.cssVar);
      }
      this.inlineApplied = false;
    }
  }

  syncRestingTheme(theme: ResolvedTheme): void {
    const targetMoon = theme === 'dark' ? 1 : 0;
    if (this.snapshot.active && Math.abs(this.animTargetMoon - targetMoon) < 0.01) {
      return;
    }
    if (!this.snapshot.active && Math.abs(this.snapshot.moonProgress - targetMoon) < 0.001) {
      this.clearRootTokens(theme);
      return;
    }
    this.cancelLoop();
    this.clearRootTokens(theme);
    this.snapshot = {
      moonProgress: targetMoon,
      darkness: targetMoon,
      active: false,
      direction: targetMoon === 1 ? 1 : -1,
    };
    this.emit();
  }

  animateToTheme(targetTheme: ResolvedTheme, initialMoonOverride?: number): void {
    const targetMoon = targetTheme === 'dark' ? 1 : 0;

    if (this.prefersReducedMotion() || typeof window === 'undefined') {
      this.cancelLoop();
      this.clearRootTokens(targetTheme);
      this.snapshot = {
        moonProgress: targetMoon,
        darkness: targetMoon,
        active: false,
        direction: targetMoon === 1 ? 1 : -1,
      };
      this.emit();
      return;
    }

    const startMoon =
      typeof initialMoonOverride === 'number'
        ? clamp(initialMoonOverride, 0, 1)
        : this.snapshot.moonProgress;

    if (Math.abs(startMoon - targetMoon) < 0.002 && !this.snapshot.active) {
      this.clearRootTokens(targetTheme);
      return;
    }

    const direction: 1 | -1 = targetMoon === 1 ? 1 : -1;
    const travelDist = Math.max(0.25, Math.abs(targetMoon - startMoon));
    this.animStartMoon = startMoon;
    this.animTargetMoon = targetMoon;
    this.animElapsed = 0;
    this.animDuration = (direction === 1 ? 0.56 : 0.6) * Math.pow(travelDist, 0.55);
    this.lastTs = null;

    if (direction === 1) {
      this.pendingBurst = startMoon < 0.68;
      if (!this.pendingBurst) {
        this.emitBurst('to-dark');
      }
    } else {
      this.pendingBurst = false;
      this.emitBurst('to-light');
    }

    const darkness = computeSurfaceDarknessFromMoon(startMoon);
    this.snapshot = {
      moonProgress: startMoon,
      darkness,
      active: true,
      direction,
    };
    this.applyRootTokens(darkness);
    this.emit();

    if (!this.rafId) {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  private cancelLoop(): void {
    if (this.rafId && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
    }
    this.rafId = 0;
    this.lastTs = null;
    this.pendingBurst = false;
  }

  private easeCelestial(u: number): number {
    const t = clamp(u, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  private tick = (ts: number): void => {
    if (!this.snapshot.active) {
      this.rafId = 0;
      return;
    }
    this.stepAtTimestamp(ts);
    if (this.snapshot.active) {
      this.rafId = window.requestAnimationFrame(this.tick);
    } else {
      this.rafId = 0;
    }
  };

  private stepAtTimestamp(ts: number): void {
    const dt =
      this.lastTs === null
        ? 1 / 60
        : Math.min(0.05, Math.max(0.0005, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.animElapsed += dt;

    const u = clamp(this.animElapsed / Math.max(0.08, this.animDuration), 0, 1);
    const eased = this.easeCelestial(u);
    const moonProgress = lerp(this.animStartMoon, this.animTargetMoon, eased);
    const darkness = computeSurfaceDarknessFromMoon(moonProgress);

    if (this.pendingBurst && this.snapshot.direction === 1 && moonProgress >= 0.68) {
      this.pendingBurst = false;
      this.emitBurst('to-dark');
    }

    if (u >= 1) {
      this.lastTs = null;
      const finalTheme: ResolvedTheme = this.animTargetMoon >= 0.5 ? 'dark' : 'light';
      const finalVal = finalTheme === 'dark' ? 1 : 0;
      this.clearRootTokens(finalTheme);
      this.snapshot = {
        moonProgress: finalVal,
        darkness: finalVal,
        active: false,
        direction: this.snapshot.direction,
      };
      this.emit();
      return;
    }

    this.snapshot = {
      moonProgress,
      darkness,
      active: true,
      direction: this.snapshot.direction,
    };
    this.applyRootTokens(darkness);
    this.emit();
  }
}

export const themeTransition = new ThemeTransitionController();
