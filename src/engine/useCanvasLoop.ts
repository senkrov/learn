import { useEffect, useRef, type RefObject } from 'react';
import type { CanvasPalette } from './themeTokens';

export interface CanvasFrameInfo {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  dt: number;
  elapsed: number;
  palette: CanvasPalette;
  reducedMotion: boolean;
}

export interface CanvasPointerInfo {
  x: number;
  y: number;
  pointerId: number;
  pointerType: string;
  width: number;
  height: number;
}

export interface CanvasInteractionHandlers {
  onPointerDown?: (pt: CanvasPointerInfo) => boolean | void;
  onPointerMove?: (pt: CanvasPointerInfo) => void;
  onPointerUp?: (pt: CanvasPointerInfo) => void;
  onPointerHover?: (pt: CanvasPointerInfo | null) => string | void;
}

/**
 * Dedicated HiDPI `requestAnimationFrame` loop with `ResizeObserver` sizing
 * and clamped `dt` so simulations run cleanly at 60fps without React re-renders.
 */
export function useCanvasLoop(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  palette: CanvasPalette,
  renderFrame: (frame: CanvasFrameInfo) => void
): void {
  const paletteRef = useRef(palette);
  paletteRef.current = palette;

  const renderRef = useRef(renderFrame);
  renderRef.current = renderFrame;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let cssW = 0;
    let cssH = 0;
    let dpr = 1;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const nextDpr = Math.min(window.devicePixelRatio || 1, 3);
      const nextW = Math.max(1, Math.round(rect.width));
      const nextH = Math.max(1, Math.round(rect.height));
      if (nextW !== cssW || nextH !== cssH || nextDpr !== dpr) {
        cssW = nextW;
        cssH = nextH;
        dpr = nextDpr;
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    let rafId = 0;
    let lastTs: number | null = null;
    let elapsed = 0;

    const tick = (ts: number) => {
      const rawDt = lastTs === null ? 1 / 60 : (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.0005, rawDt));
      elapsed += dt;

      if (cssW > 0 && cssH > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderRef.current({
          ctx,
          width: cssW,
          height: cssH,
          dpr,
          dt,
          elapsed,
          palette: paletteRef.current,
          reducedMotion: Boolean(mq?.matches),
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [canvasRef]);
}
