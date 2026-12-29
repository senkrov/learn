import type { CanvasFrameInfo, CanvasPointerInfo } from '../../engine';
import {
  Spring1D,
  applyMagneticDetent,
  clamp,
  invLerp,
  lerp,
  withAlpha,
} from '../../engine';
import {
  drawHairlineRule,
  drawHaloText,
  drawTactileRail,
  fillStrokePill,
  hitTestRail,
  readRailValue,
  type RailHitBox,
} from '../../engine/canvasWidgets';
import {
  MISSION_MAX_WAIT_MIN,
  computeQueueMetrics,
  computeRushHourMission,
  type QueueMetrics,
  type RushHourMissionMetrics,
} from './queueMath';

export interface QueueJamUiSnapshot {
  gutWaitMin: number;
  hasPredicted: boolean;
  utilizationPct: number;
  burstiness: number;
  missionCapacity: number;
  missionBurstiness: number;
  missionSolved: boolean;
  stage2Metrics: QueueMetrics;
  missionMetrics: RushHourMissionMetrics;
}

interface LanePacket {
  id: number;
  x: number;
  done: boolean;
}

const LOAD_DETENTS = [50, 75, 85, 92, 96] as const;
const BURST_DETENTS = [0, 0.5, 1.0, 1.5] as const;

export class QueueJamSimulation {
  activeStage = 0;
  activeTerm: string | null = null;

  gutWaitMin = 2.4;
  hasPredicted = false;
  private revealSpring = new Spring1D(0);

  // Synchronized at 92% so scrolling from Stage 1 into Stage 2 never jumps backward
  utilizationPct = 92;
  burstiness = 1.0;

  missionCapacity = 95;
  missionBurstiness = 1.4;
  missionHoldSec = 0;
  missionSolved = false;

  private packets: LanePacket[] = [];
  private nextPacketId = 1;
  private spawnTimer = 0.2;
  private serviceTimer = 0;
  private activeJobProgress = 0;
  private gateIdleFlash = 0;
  private rngState = 1337;

  private predictPinArea: {
    x: number;
    yTop: number;
    yBottom: number;
    pinY: number;
  } | null = null;
  private loadRail: RailHitBox | null = null;
  private burstRail: RailHitBox | null = null;
  private missionCapRail: RailHitBox | null = null;
  private missionBurstRail: RailHitBox | null = null;

  private dragTarget:
    | 'none'
    | 'predictPin'
    | 'load'
    | 'burst'
    | 'mCap'
    | 'mBurst' = 'none';

  private onUiSync: (snap: QueueJamUiSnapshot) => void;
  private onCheckpoint: (kind: 'predict' | 'mission') => void;

  constructor(
    onUiSync: (snap: QueueJamUiSnapshot) => void,
    onCheckpoint: (kind: 'predict' | 'mission') => void
  ) {
    this.onUiSync = onUiSync;
    this.onCheckpoint = onCheckpoint;
  }

  private nextRand(): number {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  getStage2Metrics(): QueueMetrics {
    return computeQueueMetrics({
      utilizationPct: this.utilizationPct,
      burstiness: this.burstiness,
      baseServiceMin: 1.0,
    });
  }

  getMissionMetrics(): RushHourMissionMetrics {
    return computeRushHourMission({
      demandPerMin: 90,
      capacityPerMin: this.missionCapacity,
      burstiness: this.missionBurstiness,
    });
  }

  private emit(): void {
    this.onUiSync({
      gutWaitMin: Number(this.gutWaitMin.toFixed(1)),
      hasPredicted: this.hasPredicted,
      utilizationPct: Math.round(this.utilizationPct),
      burstiness: Number(this.burstiness.toFixed(2)),
      missionCapacity: Math.round(this.missionCapacity),
      missionBurstiness: Number(this.missionBurstiness.toFixed(2)),
      missionSolved: this.missionSolved,
      stage2Metrics: this.getStage2Metrics(),
      missionMetrics: this.getMissionMetrics(),
    });
  }

  setActiveStage(stage: number): void {
    this.activeStage = clamp(Math.round(stage), 0, 2);
  }

  setActiveTerm(term: string | null): void {
    this.activeTerm = term;
  }

  commitPrediction(val?: number): void {
    if (typeof val === 'number') {
      this.gutWaitMin = clamp(val, 0.5, 22);
    }
    if (!this.hasPredicted) {
      this.hasPredicted = true;
      this.onCheckpoint('predict');
    }
    this.emit();
  }

  setUtilizationPct(v: number): void {
    this.utilizationPct = clamp(Math.round(v), 20, 97);
    this.emit();
  }

  setBurstiness(v: number): void {
    this.burstiness = clamp(Number(v.toFixed(2)), 0, 1.8);
    this.emit();
  }

  setMissionCapacity(v: number): void {
    this.missionCapacity = clamp(Math.round(v), 93, 134);
    this.emit();
  }

  setMissionBurstiness(v: number): void {
    this.missionBurstiness = clamp(Number(v.toFixed(2)), 0.45, 1.45);
    this.emit();
  }

  onPointerDown(pt: CanvasPointerInfo): boolean {
    if (this.activeStage === 0 && this.predictPinArea) {
      const a = this.predictPinArea;
      if (Math.abs(pt.x - a.x) <= 44 && pt.y >= a.yTop - 18 && pt.y <= a.yBottom + 18) {
        this.dragTarget = 'predictPin';
        this.updatePredictFromY(pt.y);
        return true;
      }
    }

    if (this.activeStage === 1) {
      if (hitTestRail(pt, this.loadRail) && this.loadRail) {
        this.dragTarget = 'load';
        const raw = readRailValue(pt, this.loadRail, 20, 97);
        this.setUtilizationPct(applyMagneticDetent(raw, LOAD_DETENTS, 1.8).value);
        return true;
      }
      if (hitTestRail(pt, this.burstRail) && this.burstRail) {
        this.dragTarget = 'burst';
        const raw = readRailValue(pt, this.burstRail, 0, 1.8);
        this.setBurstiness(applyMagneticDetent(raw, BURST_DETENTS, 0.06).value);
        return true;
      }
    }

    if (this.activeStage === 2) {
      if (hitTestRail(pt, this.missionCapRail) && this.missionCapRail) {
        this.dragTarget = 'mCap';
        this.setMissionCapacity(readRailValue(pt, this.missionCapRail, 93, 134));
        return true;
      }
      if (hitTestRail(pt, this.missionBurstRail) && this.missionBurstRail) {
        this.dragTarget = 'mBurst';
        this.setMissionBurstiness(readRailValue(pt, this.missionBurstRail, 0.45, 1.45));
        return true;
      }
    }

    return false;
  }

  private updatePredictFromY(y: number): void {
    if (!this.predictPinArea) return;
    const { yTop, yBottom } = this.predictPinArea;
    const t = clamp((yBottom - y) / Math.max(1, yBottom - yTop), 0, 1);
    this.gutWaitMin = lerp(0.5, 22, t);
    this.emit();
  }

  onPointerMove(pt: CanvasPointerInfo): void {
    if (this.dragTarget === 'predictPin') {
      this.updatePredictFromY(pt.y);
    } else if (this.dragTarget === 'load' && this.loadRail) {
      const raw = readRailValue(pt, this.loadRail, 20, 97);
      this.setUtilizationPct(applyMagneticDetent(raw, LOAD_DETENTS, 1.8).value);
    } else if (this.dragTarget === 'burst' && this.burstRail) {
      const raw = readRailValue(pt, this.burstRail, 0, 1.8);
      this.setBurstiness(applyMagneticDetent(raw, BURST_DETENTS, 0.06).value);
    } else if (this.dragTarget === 'mCap' && this.missionCapRail) {
      this.setMissionCapacity(readRailValue(pt, this.missionCapRail, 93, 134));
    } else if (this.dragTarget === 'mBurst' && this.missionBurstRail) {
      this.setMissionBurstiness(readRailValue(pt, this.missionBurstRail, 0.45, 1.45));
    }
  }

  onPointerUp(): void {
    if (this.dragTarget === 'predictPin') {
      this.commitPrediction(this.gutWaitMin);
    }
    this.dragTarget = 'none';
  }

  onPointerHover(pt: CanvasPointerInfo | null): string {
    if (!pt) return 'default';
    if (this.activeStage === 0 && this.predictPinArea) {
      const a = this.predictPinArea;
      if (Math.abs(pt.x - a.x) <= 44 && pt.y >= a.yTop - 18 && pt.y <= a.yBottom + 18) {
        return 'ns-resize';
      }
    }
    if (
      this.activeStage === 1 &&
      (hitTestRail(pt, this.loadRail) || hitTestRail(pt, this.burstRail))
    ) {
      return 'grab';
    }
    if (
      this.activeStage === 2 &&
      (hitTestRail(pt, this.missionCapRail) || hitTestRail(pt, this.missionBurstRail))
    ) {
      return 'grab';
    }
    return 'default';
  }

  private stepLaneSimulation(dt: number, rho: number, burst: number, targetQueue: number): void {
    const serviceDuration = 0.42;
    const meanInterArrival = serviceDuration / clamp(rho, 0.15, 0.98);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const clump = burst > 0.9 && this.nextRand() < 0.28 * burst ? 2 : 1;
      for (let c = 0; c < clump; c += 1) {
        if (this.packets.length < 28) {
          this.packets.push({
            id: this.nextPacketId++,
            x: -0.04 * c,
            done: false,
          });
        }
      }
      const jitter =
        burst <= 0.03
          ? 1.0
          : lerp(1.0, 0.15 + -Math.log(Math.max(0.02, this.nextRand())), clamp(burst * 0.75, 0, 1));
      this.spawnTimer = Math.max(0.08, meanInterArrival * jitter);
    }

    const waiting = this.packets.filter((p) => !p.done && p.x >= 0.35);
    const desiredBacklog = clamp(Math.round(targetQueue), 0, 18);
    if (burst <= 0.03 && waiting.length > 1) {
      waiting[0].done = true;
    } else if (waiting.length > desiredBacklog + 6) {
      waiting[0].done = true;
    }

    const gateX = 0.72;
    const slotSpacing = 0.038;

    let queueIdx = 0;
    for (const pkt of this.packets) {
      if (pkt.done) {
        pkt.x += dt * 1.15;
      } else {
        const stopX = Math.max(0.06, gateX - queueIdx * slotSpacing);
        if (pkt.x < stopX) {
          pkt.x = Math.min(stopX, pkt.x + dt * 0.72);
        } else {
          pkt.x = lerp(pkt.x, stopX, clamp(dt * 12, 0, 1));
        }
        queueIdx += 1;
      }
    }

    const head = this.packets.find((p) => !p.done);
    if (head && head.x >= gateX - 0.012) {
      this.serviceTimer += dt;
      this.activeJobProgress = clamp(this.serviceTimer / serviceDuration, 0, 1);
      this.gateIdleFlash = Math.max(0, this.gateIdleFlash - dt * 3);
      if (this.serviceTimer >= serviceDuration) {
        head.done = true;
        this.serviceTimer = 0;
        this.activeJobProgress = 0;
      }
    } else {
      this.activeJobProgress = 0;
      this.gateIdleFlash = clamp(this.gateIdleFlash + dt * 2.2, 0, 1);
    }

    this.packets = this.packets.filter((p) => p.x <= 1.06);
  }

  renderFrame(frame: CanvasFrameInfo): void {
    const { ctx, width, height, dt, palette } = frame;

    this.predictPinArea = null;
    this.loadRail = null;
    this.burstRail = null;
    this.missionCapRail = null;
    this.missionBurstRail = null;

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    const s2 = this.getStage2Metrics();
    const mMetrics = this.getMissionMetrics();

    const currentRho =
      this.activeStage === 0
        ? this.hasPredicted
          ? 0.92
          : 0.5
        : this.activeStage === 1
          ? s2.utilizationPct / 100
          : mMetrics.utilizationPct / 100;

    const currentBurst =
      this.activeStage === 0
        ? 1.0
        : this.activeStage === 1
          ? s2.burstiness
          : mMetrics.burstiness;

    const currentWait =
      this.activeStage === 0
        ? computeQueueMetrics({ utilizationPct: currentRho * 100, burstiness: 1.0 }).waitMin
        : this.activeStage === 1
          ? s2.waitMin
          : mMetrics.waitMin;

    this.revealSpring.target = this.activeStage > 0 || this.hasPredicted ? 1 : 0;
    const reveal = this.revealSpring.step(dt, 140, 0.95);

    this.stepLaneSimulation(dt, currentRho, currentBurst, currentWait * 0.85);

    if (this.activeStage === 2) {
      if (mMetrics.solved) {
        this.missionHoldSec = clamp(this.missionHoldSec + dt, 0, 0.75);
        if (this.missionHoldSec >= 0.72 && !this.missionSolved) {
          this.missionSolved = true;
          this.onCheckpoint('mission');
          this.emit();
        }
      } else {
        this.missionHoldSec = Math.max(0, this.missionHoldSec - dt * 1.8);
      }
    }

    const compact = height < 440 || width < 480;
    const padX = compact ? 18 : clamp(width * 0.06, 28, 52);
    const padTop = compact ? 12 : 24;
    const innerW = width - padX * 2;

    const laneH = compact ? 62 : 76;
    this.drawBottleneckLane(
      ctx,
      padX,
      padTop,
      innerW,
      laneH,
      compact,
      palette,
      currentRho * 100,
      currentWait,
      currentBurst
    );

    let cursorY = padTop + laneH + (compact ? 6 : 10);
    drawHairlineRule(ctx, padX, padX + innerW, cursorY, palette.border);
    cursorY += compact ? 10 : 16;

    if (this.activeStage === 1 || this.activeStage === 2) {
      const ctrlH = compact ? 84 : 68;
      this.drawStageControls(ctx, padX, cursorY, innerW, compact, palette, mMetrics);
      cursorY += ctrlH;
      drawHairlineRule(ctx, padX, padX + innerW, cursorY, palette.border);
      cursorY += compact ? 8 : 14;
    }

    const chartH = Math.max(130, height - cursorY - (compact ? 12 : 24));
    this.drawHockeyStickChart(
      ctx,
      padX,
      cursorY,
      innerW,
      chartH,
      compact,
      palette,
      currentRho * 100,
      currentBurst,
      currentWait,
      reveal,
      mMetrics
    );
  }

  private drawBottleneckLane(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette'],
    busyPct: number,
    waitMin: number,
    burst: number
  ): void {
    ctx.save();
    ctx.font = '500 11.5px "Inter Variable", Inter, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const modeDesc =
      burst <= 0.05 ? 'zero arrival jitter' : `burstiness ${burst.toFixed(2)}×`;
    const leftSummary = compact
      ? `${busyPct.toFixed(0)}% busy · ${(100 - busyPct).toFixed(0)}% slack`
      : `Service gate · ${busyPct.toFixed(0)}% busy · ${(100 - busyPct).toFixed(0)}% slack · ${modeDesc}`;
    ctx.fillText(leftSummary, x, y, Math.max(100, w - 135));

    ctx.textAlign = 'right';
    ctx.fillStyle = waitMin > 6 ? palette.secondary : palette.pass;
    ctx.font = '600 12px "JetBrains Mono Variable", monospace';
    ctx.fillText(`Mean wait ${waitMin.toFixed(1)}m`, x + w, y, 130);

    const trackY = y + h * 0.68;
    const lx0 = x + 6;
    const lx1 = x + w - 6;
    const span = lx1 - lx0;
    const gatePx = lx0 + span * 0.72;

    ctx.strokeStyle = withAlpha(palette.fg, 0.1);
    ctx.lineWidth = compact ? 12 : 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx0, trackY);
    ctx.lineTo(lx1, trackY);
    ctx.stroke();

    const boothS = compact ? 20 : 24;
    fillStrokePill(
      ctx,
      gatePx - boothS * 0.5,
      trackY - boothS * 0.5,
      boothS,
      boothS,
      6,
      this.activeJobProgress > 0
        ? withAlpha(palette.accent, 0.2)
        : withAlpha(palette.warn, this.activeStage >= 1 ? 0.1 * this.gateIdleFlash : 0),
      this.activeJobProgress > 0 ? palette.accent : palette.borderStrong,
      1.5
    );

    // Suppress idle-starvation callout during Stage 0 before variability is introduced
    if (this.activeStage >= 1 && this.gateIdleFlash > 0.58 && burst > 0.2) {
      ctx.font = '500 9.5px "JetBrains Mono Variable", monospace';
      ctx.fillStyle = palette.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('unbanked idle', gatePx, trackY - boothS * 0.5 - 3);
    }

    const r = compact ? 4.3 : 5.4;
    for (const pkt of this.packets) {
      if (pkt.x < 0 || pkt.x > 1) continue;
      const px = lx0 + pkt.x * span;
      const isQueued = !pkt.done && pkt.x < 0.705 && pkt.x > 0.2;
      ctx.beginPath();
      ctx.arc(px, trackY, r, 0, Math.PI * 2);
      ctx.fillStyle = pkt.done
        ? palette.pass
        : isQueued && waitMin > 5
          ? palette.secondary
          : palette.accent;
      ctx.fill();
    }

    ctx.restore();
  }

  private drawStageControls(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette'],
    mMetrics: RushHourMissionMetrics
  ): void {
    const lx = x;
    const rx = x + w;
    const wide = w >= 460 && !compact;

    if (this.activeStage === 1) {
      if (wide) {
        const gap = 28;
        const colW = (w - gap) * 0.5;
        const ry = y + 40;
        this.loadRail = drawTactileRail(ctx, {
          x0: lx,
          x1: lx + colW,
          y: ry,
          value: this.utilizationPct,
          min: 20,
          max: 97,
          label: 'Utilization (busy %)',
          valueLabel: `${this.utilizationPct}% (${100 - this.utilizationPct}% slack)`,
          color: palette.accent,
          palette,
          active: this.dragTarget === 'load',
          detents: LOAD_DETENTS,
        });
        this.burstRail = drawTactileRail(ctx, {
          x0: lx + colW + gap,
          x1: rx,
          y: ry,
          value: this.burstiness,
          min: 0,
          max: 1.8,
          label: 'Arrival burstiness',
          valueLabel: this.burstiness <= 0.04 ? '0.00 (even)' : `${this.burstiness.toFixed(2)}×`,
          color: palette.secondary,
          palette,
          active: this.dragTarget === 'burst',
          detents: BURST_DETENTS,
        });
      } else {
        this.loadRail = drawTactileRail(ctx, {
          x0: lx,
          x1: rx,
          y: y + 24,
          value: this.utilizationPct,
          min: 20,
          max: 97,
          label: 'Utilization',
          valueLabel: `${this.utilizationPct}%`,
          color: palette.accent,
          palette,
          active: this.dragTarget === 'load',
        });
        this.burstRail = drawTactileRail(ctx, {
          x0: lx,
          x1: rx,
          y: y + 62,
          value: this.burstiness,
          min: 0,
          max: 1.8,
          label: 'Burstiness',
          valueLabel: this.burstiness <= 0.04 ? '0.00 (even)' : `${this.burstiness.toFixed(2)}×`,
          color: palette.secondary,
          palette,
          active: this.dragTarget === 'burst',
        });
      }
      return;
    }

    if (wide) {
      const gap = 28;
      const colW = (w - gap) * 0.5;
      const ry = y + 40;
      this.missionCapRail = drawTactileRail(ctx, {
        x0: lx,
        x1: lx + colW,
        y: ry,
        value: this.missionCapacity,
        min: 93,
        max: 134,
        label: 'Gate capacity (90/m demand)',
        valueLabel: `${this.missionCapacity}/m ($${mMetrics.hourlyCostUsd}/hr)`,
        color: mMetrics.budgetSolved ? palette.accent : palette.secondary,
        palette,
        active: this.dragTarget === 'mCap',
      });
      this.missionBurstRail = drawTactileRail(ctx, {
        x0: lx + colW + gap,
        x1: rx,
        y: ry,
        value: this.missionBurstiness,
        min: 0.45,
        max: 1.45,
        label: 'Arrival burstiness (pacing)',
        valueLabel: `${this.missionBurstiness.toFixed(2)}×`,
        color: palette.pass,
        palette,
        active: this.dragTarget === 'mBurst',
      });
    } else {
      this.missionCapRail = drawTactileRail(ctx, {
        x0: lx,
        x1: rx,
        y: y + 24,
        value: this.missionCapacity,
        min: 93,
        max: 134,
        label: 'Gate capacity',
        valueLabel: `${this.missionCapacity}/m ($${mMetrics.hourlyCostUsd}/hr)`,
        color: mMetrics.budgetSolved ? palette.accent : palette.secondary,
        palette,
        active: this.dragTarget === 'mCap',
      });
      this.missionBurstRail = drawTactileRail(ctx, {
        x0: lx,
        x1: rx,
        y: y + 62,
        value: this.missionBurstiness,
        min: 0.45,
        max: 1.45,
        label: 'Arrival burstiness',
        valueLabel: `${this.missionBurstiness.toFixed(2)}×`,
        color: palette.pass,
        palette,
        active: this.dragTarget === 'mBurst',
      });
    }
  }

  private drawHockeyStickChart(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette'],
    currentBusyPct: number,
    currentBurst: number,
    currentWaitMin: number,
    reveal: number,
    mMetrics: RushHourMissionMetrics
  ): void {
    const padL = compact ? 34 : 42;
    const padR = compact ? 10 : 18;
    const padT = compact ? 24 : 28;
    const padB = compact ? 22 : 26;

    const plotX0 = x + padL;
    const plotX1 = x + w - padR;
    const plotY0 = y + padT;
    const plotY1 = y + h - padB;
    const plotW = Math.max(60, plotX1 - plotX0);
    const plotH = Math.max(50, plotY1 - plotY0);

    const maxYWait = 24;
    const xOfBusy = (pct: number) => lerp(plotX0, plotX1, invLerp(10, 98, pct));
    const yOfWait = (wait: number) => lerp(plotY1, plotY0, clamp(wait / maxYWait, 0, 1));

    ctx.save();

    ctx.font = '500 11.5px "Inter Variable", Inter, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Mean wait time across utilization', x, y, w);

    ctx.font = '500 10.5px "JetBrains Mono Variable", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const tick of [0, 5, 10, 15, 20]) {
      const gy = yOfWait(tick);
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotX0, gy);
      ctx.lineTo(plotX1, gy);
      ctx.stroke();

      ctx.fillStyle = palette.muted;
      ctx.fillText(`${tick}m`, plotX0 - 7, gy);
    }

    ctx.textBaseline = 'top';
    const xTicks = compact ? [20, 50, 75, 92] : [20, 50, 75, 92, 98];
    for (const bTick of xTicks) {
      const gx = xOfBusy(bTick);
      ctx.textAlign = bTick === 98 ? 'right' : 'center';
      ctx.fillStyle = bTick >= 90 ? palette.secondary : palette.muted;
      ctx.fillText(`${bTick}%`, gx, plotY1 + 6);
    }

    if (this.activeStage === 2) {
      const slaY = yOfWait(MISSION_MAX_WAIT_MIN);
      ctx.fillStyle = withAlpha(palette.pass, palette.isDark ? 0.13 : 0.1);
      ctx.fillRect(plotX0, slaY, plotW, plotY1 - slaY);
      ctx.strokeStyle = withAlpha(palette.pass, 0.7);
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plotX0, slaY);
      ctx.lineTo(plotX1, slaY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (this.activeTerm === 'slack-cliff' || reveal > 0.4) {
      const cliffX = xOfBusy(85);
      ctx.fillStyle = withAlpha(
        palette.secondary,
        this.activeTerm === 'slack-cliff' ? 0.14 : 0.045 * reveal
      );
      ctx.fillRect(cliffX, plotY0, plotX1 - cliffX, plotH);
    }

    const maxPlotPct = this.activeStage === 0 ? lerp(62, 97, reveal) : 97;
    const baseTau = this.activeStage === 2 ? 0.5 : 1.0;

    ctx.beginPath();
    let started = false;
    for (let pct = 10; pct <= maxPlotPct; pct += 1) {
      const wVal = computeQueueMetrics({
        utilizationPct: pct,
        burstiness: currentBurst,
        baseServiceMin: baseTau,
      }).waitMin;
      const px = xOfBusy(pct);
      const py = yOfWait(wVal);
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (this.activeStage === 0) {
      const x50 = xOfBusy(50);
      const y50 = yOfWait(1.0);
      ctx.beginPath();
      ctx.arc(x50, y50, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = palette.fg;
      ctx.fill();

      ctx.font = '600 10.5px "JetBrains Mono Variable", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      drawHaloText(ctx, '50% → 1.0m', x50, y50 - 7, palette.fg, palette.bg);

      const x92 = xOfBusy(92);
      const pinY = yOfWait(this.gutWaitMin);
      this.predictPinArea = { x: x92, yTop: plotY0, yBottom: plotY1, pinY };

      ctx.strokeStyle = withAlpha(palette.accent, 0.4);
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x92, plotY0);
      ctx.lineTo(x92, plotY1);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(x92, pinY, 12.5, 0, Math.PI * 2);
      ctx.fillStyle = withAlpha(palette.accent, 0.22);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x92, pinY, 7, 0, Math.PI * 2);
      ctx.fillStyle = palette.bg;
      ctx.fill();
      ctx.lineWidth = 2.3;
      ctx.strokeStyle = palette.accent;
      ctx.stroke();

      ctx.font = '600 11px "JetBrains Mono Variable", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      drawHaloText(
        ctx,
        `Estimate @ 92%: ${this.gutWaitMin.toFixed(1)}m`,
        x92 - 14,
        pinY,
        palette.accent,
        palette.bg
      );

      if (this.hasPredicted && reveal > 0.5) {
        const real92 = 11.5;
        const ry92 = yOfWait(real92);
        ctx.beginPath();
        ctx.arc(x92, ry92, 7, 0, Math.PI * 2);
        ctx.fillStyle = palette.secondary;
        ctx.fill();

        drawHaloText(
          ctx,
          'Actual @ 92%: 11.5m (11.5×)',
          x92 - 14,
          ry92,
          palette.secondary,
          palette.bg
        );
      }
    } else {
      const opX = xOfBusy(currentBusyPct);
      const opY = yOfWait(currentWaitMin);
      const okColor =
        this.activeStage === 2
          ? mMetrics.solved
            ? palette.pass
            : palette.secondary
          : currentWaitMin > 6
            ? palette.secondary
            : palette.pass;

      ctx.beginPath();
      ctx.arc(opX, opY, 11.5, 0, Math.PI * 2);
      ctx.fillStyle = withAlpha(okColor, 0.2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(opX, opY, 6, 0, Math.PI * 2);
      ctx.fillStyle = okColor;
      ctx.fill();
    }

    ctx.restore();
  }
}
