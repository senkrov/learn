import type { CanvasFrameInfo, CanvasPointerInfo } from '../../engine';
import {
  Spring1D,
  applyMagneticDetent,
  clamp,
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
  MISSION_MONTHLY_BUDGET_CAP,
  MISSION_REAL_WEALTH_TARGET,
  computeLumpSumDrag,
  computeRealFreedomPlan,
  realPlanBalanceAtYear,
  type FreedomPlanMetrics,
  type LumpSumDragOutcome,
} from './compoundMath';

export interface CompoundingUiSnapshot {
  gutNetBalanceK: number;
  hasPredicted: boolean;
  grossRatePct: number;
  feeDragPct: number;
  logScale: boolean;
  missionDelayYears: number;
  missionFeePct: number;
  missionMonthly: number;
  missionSolved: boolean;
  stage2Outcome: LumpSumDragOutcome;
  missionMetrics: FreedomPlanMetrics;
}

const RATE_DETENTS = [6, 7.2, 8.5, 10, 12] as const;
const FEE_DETENTS = [0.05, 0.5, 1.0, 1.8, 2.5] as const;

export class CompoundingSimulation {
  activeStage = 0;
  activeTerm: string | null = null;

  gutNetBalanceK = 152;
  hasPredicted = false;
  private revealSpring = new Spring1D(0);

  grossRatePct = 8.5;
  feeDragPct = 1.8;
  logScale = false;
  private logMixSpring = new Spring1D(0);

  missionDelayYears = 9;
  missionFeePct = 1.65;
  missionMonthly = 480;
  missionHoldSec = 0;
  missionSolved = false;

  private predictPinArea: { x: number; yTop: number; yBottom: number } | null = null;
  private scaleToggleRect: { x: number; y: number; w: number; h: number } | null = null;
  private rateRail: RailHitBox | null = null;
  private feeRail: RailHitBox | null = null;
  private mDelayRail: RailHitBox | null = null;
  private mFeeRail: RailHitBox | null = null;
  private mMonthlyRail: RailHitBox | null = null;

  private dragTarget:
    | 'none'
    | 'predictPin'
    | 'rate'
    | 'fee'
    | 'mDelay'
    | 'mFee'
    | 'mMonthly' = 'none';

  private onUiSync: (snap: CompoundingUiSnapshot) => void;
  private onCheckpoint: (kind: 'predict' | 'mission') => void;

  constructor(
    onUiSync: (snap: CompoundingUiSnapshot) => void,
    onCheckpoint: (kind: 'predict' | 'mission') => void
  ) {
    this.onUiSync = onUiSync;
    this.onCheckpoint = onCheckpoint;
  }

  getStage1Outcome(): LumpSumDragOutcome {
    return computeLumpSumDrag({
      principal: 10000,
      years: 35,
      grossRatePct: 8.5,
      feeDragPct: 1.8,
    });
  }

  getStage2Outcome(): LumpSumDragOutcome {
    return computeLumpSumDrag({
      principal: 10000,
      years: 35,
      grossRatePct: this.grossRatePct,
      feeDragPct: this.feeDragPct,
    });
  }

  getMissionMetrics(): FreedomPlanMetrics {
    return computeRealFreedomPlan({
      startDelayYears: this.missionDelayYears,
      monthlyContribution: this.missionMonthly,
      feeDragPct: this.missionFeePct,
    });
  }

  private emit(): void {
    this.onUiSync({
      gutNetBalanceK: Math.round(this.gutNetBalanceK),
      hasPredicted: this.hasPredicted,
      grossRatePct: Number(this.grossRatePct.toFixed(1)),
      feeDragPct: Number(this.feeDragPct.toFixed(2)),
      logScale: this.logScale,
      missionDelayYears: Math.round(this.missionDelayYears),
      missionFeePct: Number(this.missionFeePct.toFixed(2)),
      missionMonthly: Math.round(this.missionMonthly),
      missionSolved: this.missionSolved,
      stage2Outcome: this.getStage2Outcome(),
      missionMetrics: this.getMissionMetrics(),
    });
  }

  setActiveStage(stage: number): void {
    this.activeStage = clamp(Math.round(stage), 0, 2);
  }

  setActiveTerm(term: string | null): void {
    this.activeTerm = term;
  }

  commitPrediction(valK?: number): void {
    if (typeof valK === 'number') {
      this.gutNetBalanceK = clamp(valK, 20, 172);
    }
    if (!this.hasPredicted) {
      this.hasPredicted = true;
      this.onCheckpoint('predict');
    }
    this.emit();
  }

  setGrossRatePct(v: number): void {
    this.grossRatePct = clamp(Number(v.toFixed(1)), 4, 13);
    this.emit();
  }

  setFeeDragPct(v: number): void {
    this.feeDragPct = clamp(Number(v.toFixed(2)), 0, 3.0);
    this.emit();
  }

  toggleLogScale(): void {
    this.logScale = !this.logScale;
    this.emit();
  }

  setMissionDelayYears(v: number): void {
    this.missionDelayYears = clamp(Math.round(v), 0, 12);
    this.emit();
  }

  setMissionFeePct(v: number): void {
    this.missionFeePct = clamp(Number(v.toFixed(2)), 0.05, 2.0);
    this.emit();
  }

  setMissionMonthly(v: number): void {
    this.missionMonthly = clamp(Math.round(v / 10) * 10, 250, 750);
    this.emit();
  }

  private hitScaleToggle(pt: CanvasPointerInfo): boolean {
    const r = this.scaleToggleRect;
    if (!r) return false;
    return pt.x >= r.x - 8 && pt.x <= r.x + r.w + 8 && pt.y >= r.y - 8 && pt.y <= r.y + r.h + 8;
  }

  onPointerDown(pt: CanvasPointerInfo): boolean {
    if (this.activeStage === 0 && this.predictPinArea) {
      const a = this.predictPinArea;
      if (Math.abs(pt.x - a.x) <= 46 && pt.y >= a.yTop - 18 && pt.y <= a.yBottom + 18) {
        this.dragTarget = 'predictPin';
        this.updatePredictFromY(pt.y);
        return true;
      }
    }

    if (this.activeStage === 1) {
      if (this.hitScaleToggle(pt)) {
        this.toggleLogScale();
        return true;
      }
      if (hitTestRail(pt, this.rateRail) && this.rateRail) {
        this.dragTarget = 'rate';
        const raw = readRailValue(pt, this.rateRail, 4, 13);
        this.setGrossRatePct(applyMagneticDetent(raw, RATE_DETENTS, 0.25).value);
        return true;
      }
      if (hitTestRail(pt, this.feeRail) && this.feeRail) {
        this.dragTarget = 'fee';
        const raw = readRailValue(pt, this.feeRail, 0, 3.0);
        this.setFeeDragPct(applyMagneticDetent(raw, FEE_DETENTS, 0.08).value);
        return true;
      }
    }

    if (this.activeStage === 2) {
      if (hitTestRail(pt, this.mDelayRail) && this.mDelayRail) {
        this.dragTarget = 'mDelay';
        this.setMissionDelayYears(readRailValue(pt, this.mDelayRail, 0, 12));
        return true;
      }
      if (hitTestRail(pt, this.mFeeRail) && this.mFeeRail) {
        this.dragTarget = 'mFee';
        this.setMissionFeePct(readRailValue(pt, this.mFeeRail, 0.05, 2.0));
        return true;
      }
      if (hitTestRail(pt, this.mMonthlyRail) && this.mMonthlyRail) {
        this.dragTarget = 'mMonthly';
        this.setMissionMonthly(readRailValue(pt, this.mMonthlyRail, 250, 750));
        return true;
      }
    }

    return false;
  }

  private updatePredictFromY(y: number): void {
    if (!this.predictPinArea) return;
    const { yTop, yBottom } = this.predictPinArea;
    const t = clamp((yBottom - y) / Math.max(1, yBottom - yTop), 0, 1);
    this.gutNetBalanceK = lerp(10, 180, t);
    this.emit();
  }

  onPointerMove(pt: CanvasPointerInfo): void {
    if (this.dragTarget === 'predictPin') {
      this.updatePredictFromY(pt.y);
    } else if (this.dragTarget === 'rate' && this.rateRail) {
      const raw = readRailValue(pt, this.rateRail, 4, 13);
      this.setGrossRatePct(applyMagneticDetent(raw, RATE_DETENTS, 0.25).value);
    } else if (this.dragTarget === 'fee' && this.feeRail) {
      const raw = readRailValue(pt, this.feeRail, 0, 3.0);
      this.setFeeDragPct(applyMagneticDetent(raw, FEE_DETENTS, 0.08).value);
    } else if (this.dragTarget === 'mDelay' && this.mDelayRail) {
      this.setMissionDelayYears(readRailValue(pt, this.mDelayRail, 0, 12));
    } else if (this.dragTarget === 'mFee' && this.mFeeRail) {
      this.setMissionFeePct(readRailValue(pt, this.mFeeRail, 0.05, 2.0));
    } else if (this.dragTarget === 'mMonthly' && this.mMonthlyRail) {
      this.setMissionMonthly(readRailValue(pt, this.mMonthlyRail, 250, 750));
    }
  }

  onPointerUp(): void {
    if (this.dragTarget === 'predictPin') {
      this.commitPrediction(this.gutNetBalanceK);
    }
    this.dragTarget = 'none';
  }

  onPointerHover(pt: CanvasPointerInfo | null): string {
    if (!pt) return 'default';
    if (this.activeStage === 0 && this.predictPinArea) {
      const a = this.predictPinArea;
      if (Math.abs(pt.x - a.x) <= 46 && pt.y >= a.yTop - 18 && pt.y <= a.yBottom + 18) {
        return 'ns-resize';
      }
    }
    if (this.activeStage === 1) {
      if (this.hitScaleToggle(pt)) return 'pointer';
      if (hitTestRail(pt, this.rateRail) || hitTestRail(pt, this.feeRail)) return 'grab';
    }
    if (
      this.activeStage === 2 &&
      (hitTestRail(pt, this.mDelayRail) ||
        hitTestRail(pt, this.mFeeRail) ||
        hitTestRail(pt, this.mMonthlyRail))
    ) {
      return 'grab';
    }
    return 'default';
  }

  renderFrame(frame: CanvasFrameInfo): void {
    const { ctx, width, height, dt, palette } = frame;

    this.predictPinArea = null;
    this.scaleToggleRect = null;
    this.rateRail = null;
    this.feeRail = null;
    this.mDelayRail = null;
    this.mFeeRail = null;
    this.mMonthlyRail = null;

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    this.revealSpring.target = this.activeStage > 0 || this.hasPredicted ? 1 : 0;
    const reveal = this.revealSpring.step(dt, 140, 0.96);

    this.logMixSpring.target = this.activeStage === 1 && this.logScale ? 1 : 0;
    const logMix = this.logMixSpring.step(dt, 150, 0.98);

    const s1 = this.getStage1Outcome();
    const s2 = this.getStage2Outcome();
    const m = this.getMissionMetrics();

    if (this.activeStage === 2) {
      if (m.solved) {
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

    let chartTop = padTop;

    if (this.activeStage === 1) {
      const ctrlH = compact ? 102 : 94;
      this.drawStage1Controls(ctx, padX, chartTop, innerW, compact, palette, s2);
      chartTop += ctrlH;
      drawHairlineRule(ctx, padX, padX + innerW, chartTop, palette.border);
      chartTop += compact ? 8 : 14;
    } else if (this.activeStage === 2) {
      // Compact 2-row grid on mobile (row 1: Delay + Fee side by side; row 2: Monthly) so chart keeps spacious height!
      const ctrlH = compact ? 92 : 76;
      this.drawStage2Controls(ctx, padX, chartTop, innerW, compact, palette, m);
      chartTop += ctrlH;
      drawHairlineRule(ctx, padX, padX + innerW, chartTop, palette.border);
      chartTop += compact ? 8 : 14;
    }

    const chartH = Math.max(140, height - chartTop - (compact ? 12 : 24));

    if (this.activeStage === 2) {
      this.drawMissionFreedomChart(ctx, padX, chartTop, innerW, chartH, compact, palette, m);
    } else {
      const outcome = this.activeStage === 0 ? s1 : s2;
      this.drawLumpSumWedgeChart(
        ctx,
        padX,
        chartTop,
        innerW,
        chartH,
        compact,
        palette,
        outcome,
        reveal,
        logMix
      );
    }
  }

  private drawStage1Controls(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette'],
    s2: LumpSumDragOutcome
  ): void {
    const lx = x;
    const rx = x + w;

    ctx.save();
    const btnW = compact ? 124 : 142;
    const btnH = 25;
    const btnX = rx - btnW;
    const btnY = y;
    this.scaleToggleRect = { x: btnX, y: btnY, w: btnW, h: btnH };

    ctx.font = '500 12px "Inter Variable", Inter, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `Net $${(s2.netFinal / 1000).toFixed(0)}k vs. $${(s2.grossFinal / 1000).toFixed(0)}k (${s2.lostSharePct.toFixed(0)}% fee drag)`,
      lx,
      y + btnH * 0.5,
      Math.max(90, w - btnW - 12)
    );

    fillStrokePill(
      ctx,
      btnX,
      btnY,
      btnW,
      btnH,
      12.5,
      this.logScale
        ? withAlpha(palette.accent, 0.16)
        : withAlpha(palette.fg, palette.isDark ? 0.06 : 0.05),
      this.logScale ? palette.accent : palette.borderStrong,
      1.2
    );
    ctx.font = '600 11px "JetBrains Mono Variable", monospace';
    ctx.fillStyle = this.logScale ? palette.accent : palette.fg;
    ctx.textAlign = 'center';
    ctx.fillText(
      this.logScale ? 'Scale: 2× Log' : 'Scale: Linear $',
      btnX + btnW * 0.5,
      btnY + btnH * 0.5,
      btnW - 14
    );
    ctx.restore();

    const wide = w >= 460 && !compact;
    if (wide) {
      const gap = 28;
      const colW = (w - gap) * 0.5;
      const ry = y + 68;
      this.rateRail = drawTactileRail(ctx, {
        x0: lx,
        x1: lx + colW,
        y: ry,
        value: this.grossRatePct,
        min: 4,
        max: 13,
        label: 'Gross return',
        valueLabel: `${this.grossRatePct.toFixed(1)}% (2×/${s2.grossDoublingYears.toFixed(1)}y)`,
        color: palette.accent,
        palette,
        active: this.dragTarget === 'rate',
        detents: RATE_DETENTS,
      });
      this.feeRail = drawTactileRail(ctx, {
        x0: lx + colW + gap,
        x1: rx,
        y: ry,
        value: this.feeDragPct,
        min: 0,
        max: 3.0,
        label: 'Annual fee drag',
        valueLabel: `${this.feeDragPct.toFixed(2)}% (−$${(s2.lostToFee / 1000).toFixed(0)}k)`,
        color: palette.secondary,
        palette,
        active: this.dragTarget === 'fee',
        detents: FEE_DETENTS,
      });
    } else {
      this.rateRail = drawTactileRail(ctx, {
        x0: lx,
        x1: rx,
        y: y + 50,
        value: this.grossRatePct,
        min: 4,
        max: 13,
        label: 'Gross return',
        valueLabel: `${this.grossRatePct.toFixed(1)}%/yr`,
        color: palette.accent,
        palette,
        active: this.dragTarget === 'rate',
      });
      this.feeRail = drawTactileRail(ctx, {
        x0: lx,
        x1: rx,
        y: y + 86,
        value: this.feeDragPct,
        min: 0,
        max: 3.0,
        label: 'Annual fee drag',
        valueLabel: `${this.feeDragPct.toFixed(2)}%/yr`,
        color: palette.secondary,
        palette,
        active: this.dragTarget === 'fee',
      });
    }
  }

  private drawStage2Controls(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette'],
    m: FreedomPlanMetrics
  ): void {
    const lx = x;
    const rx = x + w;
    const wide = w >= 520 && !compact;

    if (wide) {
      const gap = 20;
      const colW = (w - gap * 2) / 3;
      const ry = y + 44;

      this.mDelayRail = drawTactileRail(ctx, {
        x0: lx,
        x1: lx + colW,
        y: ry,
        value: this.missionDelayYears,
        min: 0,
        max: 12,
        label: 'Start delay',
        valueLabel: `${this.missionDelayYears}y`,
        color: this.missionDelayYears <= 3 ? palette.pass : palette.secondary,
        palette,
        active: this.dragTarget === 'mDelay',
      });

      this.mFeeRail = drawTactileRail(ctx, {
        x0: lx + colW + gap,
        x1: lx + colW * 2 + gap,
        y: ry,
        value: this.missionFeePct,
        min: 0.05,
        max: 2.0,
        label: 'Fund fee',
        valueLabel: `${this.missionFeePct.toFixed(2)}%`,
        color: this.missionFeePct <= 0.4 ? palette.pass : palette.secondary,
        palette,
        active: this.dragTarget === 'mFee',
      });

      this.mMonthlyRail = drawTactileRail(ctx, {
        x0: lx + (colW + gap) * 2,
        x1: rx,
        y: ry,
        value: this.missionMonthly,
        min: 250,
        max: 750,
        label: `Monthly (≤$${MISSION_MONTHLY_BUDGET_CAP})`,
        valueLabel: `$${this.missionMonthly}`,
        color: m.budgetCapSolved ? palette.pass : palette.secondary,
        palette,
        active: this.dragTarget === 'mMonthly',
      });
    } else {
      // Compact 2-column row 1 + full-width row 2 keeps mobile controls crisp and compact
      const gap = 16;
      const colW = (w - gap) * 0.5;
      this.mDelayRail = drawTactileRail(ctx, {
        x0: lx,
        x1: lx + colW,
        y: y + 32,
        value: this.missionDelayYears,
        min: 0,
        max: 12,
        label: 'Delay',
        valueLabel: `${this.missionDelayYears}y`,
        color: this.missionDelayYears <= 3 ? palette.pass : palette.secondary,
        palette,
        active: this.dragTarget === 'mDelay',
      });
      this.mFeeRail = drawTactileRail(ctx, {
        x0: lx + colW + gap,
        x1: rx,
        y: y + 32,
        value: this.missionFeePct,
        min: 0.05,
        max: 2.0,
        label: 'Fee',
        valueLabel: `${this.missionFeePct.toFixed(2)}%`,
        color: this.missionFeePct <= 0.4 ? palette.pass : palette.secondary,
        palette,
        active: this.dragTarget === 'mFee',
      });
      this.mMonthlyRail = drawTactileRail(ctx, {
        x0: lx,
        x1: rx,
        y: y + 74,
        value: this.missionMonthly,
        min: 250,
        max: 750,
        label: `Monthly savings (≤$${MISSION_MONTHLY_BUDGET_CAP})`,
        valueLabel: `$${this.missionMonthly}/mo`,
        color: m.budgetCapSolved ? palette.pass : palette.secondary,
        palette,
        active: this.dragTarget === 'mMonthly',
      });
    }
  }

  private drawLumpSumWedgeChart(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette'],
    outcome: LumpSumDragOutcome,
    reveal: number,
    logMix: number
  ): void {
    const padL = compact ? 42 : 52;
    const padR = compact ? 12 : 22;
    const padT = compact ? 28 : 32;
    const padB = compact ? 22 : 26;

    const plotX0 = x + padL;
    const plotX1 = x + w - padR;
    const plotY0 = y + padT;
    const plotY1 = y + h - padB;
    const plotW = Math.max(80, plotX1 - plotX0);

    const maxDollars = Math.max(185000, outcome.grossFinal * 1.06);
    const minDollars = outcome.principal;

    const xOfYr = (yr: number) => lerp(plotX0, plotX1, yr / outcome.years);
    const yOfDollar = (val: number) => {
      const clampedVal = Math.max(minDollars, val);
      const linT = clamp((clampedVal - minDollars) / (maxDollars - minDollars), 0, 1);
      const logT = clamp(
        Math.log2(clampedVal / minDollars) / Math.max(1, Math.log2(maxDollars / minDollars)),
        0,
        1
      );
      const t = lerp(linT, logT, logMix);
      return lerp(plotY1, plotY0, t);
    };

    ctx.save();

    // Clean domain title clamped to width
    ctx.font = '500 11.5px "Inter Variable", Inter, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      `$10,000 over 35 years (${this.logScale && this.activeStage === 1 ? '2× doubling scale' : 'linear dollar scale'})`,
      x,
      y,
      w
    );

    ctx.font = '500 10.5px "JetBrains Mono Variable", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const ticks =
      logMix > 0.5
        ? [10000, 20000, 40000, 80000, 160000, 320000]
        : [10000, 50000, 100000, 150000, 250000, 400000];
    for (const tk of ticks) {
      if (tk > maxDollars * 1.02) continue;
      const gy = yOfDollar(tk);
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotX0, gy);
      ctx.lineTo(plotX1, gy);
      ctx.stroke();

      ctx.fillStyle = palette.muted;
      ctx.fillText(`$${Math.round(tk / 1000)}k`, plotX0 - 7, gy);
    }

    // X-axis ticks thinned on narrow plots so labels never collide
    ctx.textBaseline = 'top';
    const yrTicks = plotW < 360 ? [0, 10, 20, 35] : [0, 10, 20, 30, 35];
    for (const yr of yrTicks) {
      const gx = xOfYr(yr);
      ctx.textAlign = yr === 35 ? 'right' : yr === 0 ? 'left' : 'center';
      ctx.fillStyle = palette.muted;
      ctx.fillText(`Yr ${yr}`, gx, plotY1 + 6);
    }

    if (this.activeTerm === 'flat-decade') {
      const x10 = xOfYr(10);
      ctx.fillStyle = withAlpha(palette.accent, 0.11);
      ctx.fillRect(plotX0, plotY0, x10 - plotX0, plotY1 - plotY0);
    } else if (this.activeTerm === 'final-decade') {
      const x25 = xOfYr(25);
      ctx.fillStyle = withAlpha(palette.accent, 0.13);
      ctx.fillRect(x25, plotY0, plotX1 - x25, plotY1 - plotY0);
    }

    const rGross = outcome.grossRatePct / 100;
    const rNet = outcome.netRatePct / 100;
    const maxRevealYr = outcome.years * reveal;

    if (reveal > 0.03 && outcome.feeDragPct > 0.01) {
      ctx.beginPath();
      for (let yr = 0; yr <= maxRevealYr; yr += 0.5) {
        const gVal = outcome.principal * Math.pow(1 + rGross, yr);
        const px = xOfYr(yr);
        const py = yOfDollar(gVal);
        if (yr === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      for (let yr = maxRevealYr; yr >= 0; yr -= 0.5) {
        const nVal = outcome.principal * Math.pow(1 + rNet, yr);
        ctx.lineTo(xOfYr(yr), yOfDollar(nVal));
      }
      ctx.closePath();
      ctx.fillStyle = withAlpha(
        palette.secondary,
        this.activeTerm === 'fee-wedge' ? 0.32 : 0.18
      );
      ctx.fill();
    }

    // Gross curve
    ctx.beginPath();
    for (let yr = 0; yr <= outcome.years; yr += 0.5) {
      const gVal = outcome.principal * Math.pow(1 + rGross, yr);
      const px = xOfYr(yr);
      const py = yOfDollar(gVal);
      if (yr === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Net curve
    if (reveal > 0.02) {
      ctx.beginPath();
      for (let yr = 0; yr <= maxRevealYr; yr += 0.5) {
        const nVal = outcome.principal * Math.pow(1 + rNet, yr);
        const px = xOfYr(yr);
        const py = yOfDollar(nVal);
        if (yr === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = palette.secondary;
      ctx.lineWidth = 2.3;
      ctx.stroke();
    }

    // Endpoint dots
    const yGrossEnd = yOfDollar(outcome.grossFinal);
    ctx.beginPath();
    ctx.arc(plotX1, yGrossEnd, 4.8, 0, Math.PI * 2);
    ctx.fillStyle = palette.accent;
    ctx.fill();

    if (reveal > 0.65) {
      const yNetEnd = yOfDollar(outcome.netFinal);
      ctx.beginPath();
      ctx.arc(plotX1, yNetEnd, 5.8, 0, Math.PI * 2);
      ctx.fillStyle = palette.secondary;
      ctx.fill();
    }

    // Place curve legend cleanly in upper-left open whitespace (with bg halo) so curves never slice across digits!
    const legX = plotX0 + 10;
    const legY0 = plotY0 + 12;
    ctx.font = `${compact ? '600 10.5px' : '600 11.5px'} "JetBrains Mono Variable", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    ctx.beginPath();
    ctx.arc(legX, legY0, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = palette.accent;
    ctx.fill();
    drawHaloText(
      ctx,
      `0% fee: $${(outcome.grossFinal / 1000).toFixed(1)}k`,
      legX + 10,
      legY0,
      palette.accent,
      palette.bg,
      plotW * 0.78
    );

    if (reveal > 0.65) {
      const legY1 = legY0 + (compact ? 18 : 20);
      ctx.beginPath();
      ctx.arc(legX, legY1, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = palette.secondary;
      ctx.fill();
      drawHaloText(
        ctx,
        `After ${outcome.feeDragPct.toFixed(1)}% fee: $${(outcome.netFinal / 1000).toFixed(1)}k (−${outcome.lostSharePct.toFixed(0)}%)`,
        legX + 10,
        legY1,
        palette.secondary,
        palette.bg,
        plotW * 0.85
      );
    }

    // Stage 0 Prediction Handle at Year 35
    if (this.activeStage === 0) {
      this.predictPinArea = { x: plotX1, yTop: plotY0, yBottom: plotY1 };
      const pinY = yOfDollar(this.gutNetBalanceK * 1000);

      ctx.strokeStyle = withAlpha(palette.fg, 0.28);
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plotX1, plotY0);
      ctx.lineTo(plotX1, plotY1);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(plotX1, pinY, 12.5, 0, Math.PI * 2);
      ctx.fillStyle = withAlpha(palette.fg, 0.16);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(plotX1, pinY, 7, 0, Math.PI * 2);
      ctx.fillStyle = palette.bg;
      ctx.fill();
      ctx.lineWidth = 2.3;
      ctx.strokeStyle = palette.fg;
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      drawHaloText(
        ctx,
        `Estimate $${Math.round(this.gutNetBalanceK)}k`,
        plotX1 - 14,
        pinY,
        palette.fg,
        palette.bg,
        plotW * 0.55
      );
    }

    ctx.restore();
  }

  private drawMissionFreedomChart(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette'],
    m: FreedomPlanMetrics
  ): void {
    const padL = compact ? 42 : 54;
    const padR = compact ? 10 : 20;
    const padT = compact ? 26 : 30;
    const padB = compact ? 22 : 26;

    const plotX0 = x + padL;
    const plotX1 = x + w - padR;
    const plotY0 = y + padT;
    const plotY1 = y + h - padB;
    const plotW = Math.max(80, plotX1 - plotX0);

    const maxReal = Math.max(660000, m.realFinalWealth * 1.08);
    const xOfYr = (yr: number) => lerp(plotX0, plotX1, yr / m.totalHorizonYears);
    const yOfReal = (val: number) => lerp(plotY1, plotY0, clamp(val / maxReal, 0, 1));

    ctx.save();

    // Responsive, clamped title — zero right-edge clipping on 320px-390px mobile
    ctx.font = '500 11.5px "Inter Variable", Inter, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      compact
        ? 'Real buying power (net of 3% inflation)'
        : 'Real purchasing power (net of 3% annual inflation & fees)',
      x,
      y,
      w
    );

    ctx.font = '500 10.5px "JetBrains Mono Variable", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const yTicks = compact ? [0, 250000, 500000] : [0, 150000, 300000, 500000, 650000];
    for (const tk of yTicks) {
      if (tk > maxReal) continue;
      const gy = yOfReal(tk);
      ctx.strokeStyle = tk === MISSION_REAL_WEALTH_TARGET ? palette.pass : palette.grid;
      ctx.lineWidth = tk === MISSION_REAL_WEALTH_TARGET ? 1.5 : 1;
      if (tk === MISSION_REAL_WEALTH_TARGET) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(plotX0, gy);
      ctx.lineTo(plotX1, gy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = tk === MISSION_REAL_WEALTH_TARGET ? palette.pass : palette.muted;
      ctx.fillText(`$${Math.round(tk / 1000)}k`, plotX0 - 7, gy);
    }

    // Thinned X-axis ticks with right-edge anchor on Age 60 so Age 55 & Age 60 never collide
    ctx.textBaseline = 'top';
    const ageOffsets = plotW < 360 ? [0, 10, 20, 35] : [0, 10, 20, 28, 35];
    for (const yr of ageOffsets) {
      ctx.textAlign = yr === 35 ? 'right' : yr === 0 ? 'left' : 'center';
      ctx.fillStyle = palette.muted;
      ctx.fillText(`Age ${25 + yr}`, xOfYr(yr), plotY1 + 6);
    }

    if (m.startDelayYears > 0) {
      const dx = xOfYr(m.startDelayYears);
      ctx.fillStyle = withAlpha(palette.secondary, 0.09);
      ctx.fillRect(plotX0, plotY0, dx - plotX0, plotY1 - plotY0);
    }

    ctx.beginPath();
    for (let yr = 0; yr <= m.totalHorizonYears; yr += 0.5) {
      const bal = realPlanBalanceAtYear(
        {
          startDelayYears: this.missionDelayYears,
          monthlyContribution: this.missionMonthly,
          feeDragPct: this.missionFeePct,
        },
        yr
      );
      const px = xOfYr(yr);
      const py = yOfReal(bal);
      if (yr === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = m.solved ? palette.pass : palette.accent;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    const endY = yOfReal(m.realFinalWealth);
    ctx.beginPath();
    ctx.arc(plotX1, endY, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = m.solved ? palette.pass : palette.secondary;
    ctx.fill();

    ctx.font = `${compact ? '600 11px' : '600 11.5px'} "JetBrains Mono Variable", monospace`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    drawHaloText(
      ctx,
      `Age 60 buying power: $${(m.realFinalWealth / 1000).toFixed(0)}k`,
      plotX1 - 2,
      plotY0 + 6,
      m.solved ? palette.pass : palette.fg,
      palette.bg,
      plotW - 16
    );

    ctx.restore();
  }
}
