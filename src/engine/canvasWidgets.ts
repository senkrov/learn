import type { CanvasPalette, CanvasPointerInfo } from './index';
import { clamp, invLerp, lerp, withAlpha } from './index';

export interface RailHitBox {
  x0: number;
  x1: number;
  y: number;
  handleX: number;
  handleY: number;
  hitHalfHeight: number;
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function fillStrokePill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke: string,
  lineWidth = 1
): void {
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

export function drawHairlineRule(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  y: number,
  color: string
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0, Math.round(y) + 0.5);
  ctx.lineTo(x1, Math.round(y) + 0.5);
  ctx.stroke();
  ctx.restore();
}

export function drawHaloText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fill: string,
  haloColor: string,
  maxWidth?: number
): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.lineWidth = 4;
  ctx.strokeStyle = haloColor;
  if (typeof maxWidth === 'number') {
    ctx.strokeText(text, x, y, maxWidth);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y, maxWidth);
  } else {
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  }
  ctx.restore();
}

export interface TactileRailOptions {
  x0: number;
  x1: number;
  y: number;
  value: number;
  min: number;
  max: number;
  label: string;
  valueLabel: string;
  color: string;
  palette: CanvasPalette;
  active?: boolean;
  detents?: readonly number[];
}

/**
 * Draws an open, borderless tactile manipulation rail directly on `var(--bg)`
 * with >= 44px touch targets and responsive label clamping.
 */
export function drawTactileRail(
  ctx: CanvasRenderingContext2D,
  opts: TactileRailOptions
): RailHitBox {
  const {
    x0,
    x1,
    y,
    value,
    min,
    max,
    label,
    valueLabel,
    color,
    palette,
    active = false,
    detents,
  } = opts;

  const span = Math.max(40, x1 - x0);
  const t = invLerp(min, max, value);
  const handleX = lerp(x0, x1, t);

  ctx.save();
  ctx.font = '500 11.5px "Inter Variable", Inter, sans-serif';
  ctx.fillStyle = palette.muted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(label, x0, y - 9, span * 0.56);

  ctx.font = '600 11.5px "JetBrains Mono Variable", monospace';
  ctx.fillStyle = color;
  ctx.textAlign = 'right';
  ctx.fillText(valueLabel, x1, y - 9, span * 0.42);

  // Subtle base track directly on var(--bg)
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = withAlpha(palette.fg, palette.isDark ? 0.14 : 0.12);
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.stroke();

  if (detents && detents.length > 0) {
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = withAlpha(palette.fg, 0.24);
    for (const d of detents) {
      if (d < min || d > max) continue;
      const dx = lerp(x0, x1, invLerp(min, max, d));
      ctx.beginPath();
      ctx.moveTo(dx, y - 4.5);
      ctx.lineTo(dx, y + 4.5);
      ctx.stroke();
    }
  }

  // Active filled track
  ctx.lineWidth = 4;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(Math.max(x0 + 0.5, handleX), y);
  ctx.stroke();

  // Tactile halo
  ctx.beginPath();
  ctx.arc(handleX, y, active ? 14.5 : 11.5, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha(color, active ? 0.24 : 0.14);
  ctx.fill();

  // Thumb centered on var(--bg)
  ctx.beginPath();
  ctx.arc(handleX, y, 7, 0, Math.PI * 2);
  ctx.fillStyle = palette.bg;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = color;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(handleX, y, 2.3, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  ctx.restore();

  return {
    x0,
    x1,
    y,
    handleX,
    handleY: y,
    hitHalfHeight: 23,
  };
}

export function hitTestRail(pt: CanvasPointerInfo, rail: RailHitBox | null): boolean {
  if (!rail) return false;
  return (
    pt.x >= rail.x0 - 18 &&
    pt.x <= rail.x1 + 18 &&
    Math.abs(pt.y - rail.y) <= rail.hitHalfHeight
  );
}

export function readRailValue(
  pt: CanvasPointerInfo,
  rail: RailHitBox,
  min: number,
  max: number
): number {
  const t = clamp((pt.x - rail.x0) / Math.max(1, rail.x1 - rail.x0), 0, 1);
  return lerp(min, max, t);
}
