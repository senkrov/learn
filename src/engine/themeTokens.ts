import { useEffect, useState, type RefObject } from 'react';

export interface CanvasPalette {
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceSubtle: string;
  fg: string;
  muted: string;
  border: string;
  borderStrong: string;
  accent: string;
  secondary: string;
  pass: string;
  warn: string;
  grid: string;
  axis: string;
}

const DARK_FALLBACK: CanvasPalette = {
  isDark: true,
  bg: '#121210',
  surface: '#191917',
  surfaceSubtle: '#22221F',
  fg: '#ECEAE4',
  muted: '#96938A',
  border: 'rgba(255, 255, 255, 0.085)',
  borderStrong: 'rgba(255, 255, 255, 0.17)',
  accent: '#60A5FA',
  secondary: '#FB923C',
  pass: '#52B788',
  warn: '#FBBF24',
  grid: 'rgba(255, 255, 255, 0.055)',
  axis: '#85827A',
};

const LIGHT_FALLBACK: CanvasPalette = {
  isDark: false,
  bg: '#FAF8F4',
  surface: '#FFFFFF',
  surfaceSubtle: '#F1EFE9',
  fg: '#181715',
  muted: '#646159',
  border: 'rgba(24, 23, 21, 0.09)',
  borderStrong: 'rgba(24, 23, 21, 0.19)',
  accent: '#1D4ED8',
  secondary: '#C2410C',
  pass: '#1E6B43',
  warn: '#B45309',
  grid: 'rgba(24, 23, 21, 0.065)',
  axis: '#757168',
};

export function readCanvasPalette(targetEl?: HTMLElement | null, accentVar?: string): CanvasPalette {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return DARK_FALLBACK;
  }
  const root = document.documentElement;
  const isDark = root.getAttribute('data-theme') !== 'light';
  const base = isDark ? DARK_FALLBACK : LIGHT_FALLBACK;
  const rootStyles = window.getComputedStyle(root);
  const elStyles = targetEl ? window.getComputedStyle(targetEl) : rootStyles;

  const pickRoot = (varName: string, fallback: string) =>
    rootStyles.getPropertyValue(varName).trim() || fallback;
  const pickAccent = () => {
    if (accentVar) {
      const fromRoot = rootStyles.getPropertyValue(accentVar).trim();
      if (fromRoot) return fromRoot;
    }
    const inherited = elStyles.getPropertyValue('--accent-active').trim();
    if (inherited && !inherited.startsWith('var(')) return inherited;
    return pickRoot('--accent-decisions', base.accent);
  };

  return {
    isDark,
    bg: pickRoot('--bg', base.bg),
    surface: pickRoot('--surface', base.surface),
    surfaceSubtle: pickRoot('--surface-subtle', base.surfaceSubtle),
    fg: pickRoot('--fg', base.fg),
    muted: pickRoot('--muted', base.muted),
    border: pickRoot('--border', base.border),
    borderStrong: pickRoot('--border-strong', base.borderStrong),
    accent: pickAccent(),
    secondary: pickRoot('--diagram-secondary', base.secondary),
    pass: pickRoot('--status-pass', base.pass),
    warn: pickRoot('--status-warn', base.warn),
    grid: pickRoot('--diagram-grid', base.grid),
    axis: pickRoot('--diagram-axis', base.axis),
  };
}

/**
 * Converts a `#RRGGBB` hex token (or `rgb(...)` string) into an `rgba(...)` string
 * for fast alpha-blended 60fps Canvas 2D strokes and glows.
 */
export function withAlpha(color: string, alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha));
  const trimmed = color.trim();
  if (trimmed.startsWith('#')) {
    let hex = trimmed.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split('')
        .map((c) => c + c)
        .join('');
    }
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
    }
  }
  const rgbMatch = trimmed.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/);
  if (rgbMatch) {
    return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${a.toFixed(3)})`;
  }
  return trimmed;
}

/**
 * React hook keeping CanvasPalette synced immediately whenever `data-theme` or `accentVar` changes.
 */
export function useCanvasPalette(
  elementRef?: RefObject<HTMLElement | null>,
  accentVar?: string
): CanvasPalette {
  const [palette, setPalette] = useState<CanvasPalette>(() =>
    readCanvasPalette(elementRef?.current, accentVar)
  );

  useEffect(() => {
    const sync = () => setPalette(readCanvasPalette(elementRef?.current, accentVar));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, [elementRef, accentVar]);

  return palette;
}
