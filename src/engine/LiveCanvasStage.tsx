import React, { useRef, useState } from 'react';
import { useCanvasPalette } from './themeTokens';
import {
  useCanvasLoop,
  type CanvasFrameInfo,
  type CanvasInteractionHandlers,
  type CanvasPointerInfo,
} from './useCanvasLoop';

export interface LiveCanvasStageProps {
  renderFrame: (frame: CanvasFrameInfo) => void;
  interactions?: CanvasInteractionHandlers;
  ariaLabel: string;
  accentVar?: string;
  className?: string;
}

/**
 * Full-bleed HiDPI 2D `<canvas>` viewport stage with unified pointer capture,
 * dynamic cursor feedback, and automatic dark/light token syncing.
 */
export const LiveCanvasStage: React.FC<LiveCanvasStageProps> = ({
  renderFrame,
  interactions,
  ariaLabel,
  accentVar,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const capturingRef = useRef<boolean>(false);
  const [cursor, setCursor] = useState<string>('default');
  const palette = useCanvasPalette(canvasRef, accentVar);

  useCanvasLoop(canvasRef, palette, renderFrame);

  const toPointerInfo = (e: React.PointerEvent<HTMLCanvasElement>): CanvasPointerInfo | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      width: rect.width,
      height: rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const info = toPointerInfo(e);
    if (!info || !interactions?.onPointerDown) return;
    const claimed = interactions.onPointerDown(info);
    if (claimed) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      capturingRef.current = true;
      setCursor((cur) => (cur === 'crosshair' ? 'crosshair' : 'grabbing'));
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const info = toPointerInfo(e);
    if (!info) return;
    if (capturingRef.current) {
      interactions?.onPointerMove?.(info);
      return;
    }
    const nextCursor = interactions?.onPointerHover?.(info);
    if (typeof nextCursor === 'string') {
      setCursor(nextCursor);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (capturingRef.current) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      capturingRef.current = false;
      const info = toPointerInfo(e);
      if (info) {
        interactions?.onPointerUp?.(info);
        const nextCursor = interactions?.onPointerHover?.(info);
        setCursor(typeof nextCursor === 'string' ? nextCursor : 'default');
      } else {
        setCursor('default');
      }
    }
  };

  const handlePointerLeave = () => {
    if (!capturingRef.current) {
      interactions?.onPointerHover?.(null);
      setCursor('default');
    }
  };

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={ariaLabel}
      style={{ cursor, touchAction: 'none' }}
      className={`block w-full h-full select-none ${className}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
    />
  );
};
