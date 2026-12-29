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
  drawRoundedRect,
  drawTactileRail,
  fillStrokePill,
  hitTestRail,
  readRailValue,
  type RailHitBox,
} from '../../engine/canvasWidgets';
import {
  MISSION_MIN_CAUGHT_CASES,
  MISSION_PRECISION_TARGET_PCT,
  computeScreeningOutcome,
  isClinicMissionSolved,
  type ScreeningOutcome,
} from './bayesMath';

export interface FalsePositiveUiSnapshot {
  gutGuessPct: number;
  hasPredicted: boolean;
  prevalencePct: number;
  falseAlarmPct: number;
  missionScreen1FalsePct: number;
  missionConfirmEnabled: boolean;
  missionConfirmFalsePct: number;
  missionSolved: boolean;
  stage2Outcome: ScreeningOutcome;
  missionOutcome: ScreeningOutcome;
}

const RARITY_DETENTS = [1, 2, 5, 10, 20] as const;
const FALSE_ALARM_DETENTS = [1, 5, 10, 15] as const;

export class FalsePositiveSimulation {
  activeStage = 0;
  activeTerm: string | null = null;

  gutGuessPct = 85;
  hasPredicted = false;
  private scanProgress = 0;

  prevalencePct = 1.0;
  falseAlarmPct = 10.0;

  missionScreen1FalsePct = 10.0;
  missionConfirmEnabled = false;
  missionConfirmFalsePct = 5.0;
  missionHoldSec = 0;
  missionSolved = false;

  private oddsSpring = new Spring1D(8.33);
  private confirmMixSpring = new Spring1D(0);

  private predictRail: RailHitBox | null = null;
  private rarityRail: RailHitBox | null = null;
  private falseAlarmRail: RailHitBox | null = null;
  private missionRail1: RailHitBox | null = null;
  private missionRail2: RailHitBox | null = null;
  private confirmToggleRect: { x: number; y: number; w: number; h: number } | null = null;

  private dragTarget:
    | 'none'
    | 'predict'
    | 'rarity'
    | 'falseAlarm'
    | 'mission1'
    | 'mission2' = 'none';

  private onUiSync: (snap: FalsePositiveUiSnapshot) => void;
  private onCheckpoint: (kind: 'predict' | 'mission') => void;

  constructor(
    onUiSync: (snap: FalsePositiveUiSnapshot) => void,
    onCheckpoint: (kind: 'predict' | 'mission') => void
  ) {
    this.onUiSync = onUiSync;
    this.onCheckpoint = onCheckpoint;
  }

  getStage1Outcome(): ScreeningOutcome {
    return computeScreeningOutcome({
      population: 1000,
      prevalencePct: 1.0,
      sensitivityPct: 90,
      falseAlarmPct: 10.0,
    });
  }

  getStage2Outcome(): ScreeningOutcome {
    return computeScreeningOutcome({
      population: 1000,
      prevalencePct: this.prevalencePct,
      sensitivityPct: 90,
      falseAlarmPct: this.falseAlarmPct,
    });
  }

  getMissionOutcome(): ScreeningOutcome {
    return computeScreeningOutcome({
      population: 1000,
      prevalencePct: 2.0,
      sensitivityPct: 95,
      falseAlarmPct: this.missionScreen1FalsePct,
      confirmEnabled: this.missionConfirmEnabled,
      confirmFalseAlarmPct: this.missionConfirmFalsePct,
      confirmSensitivityPct: 95,
    });
  }

  private emit(): void {
    this.onUiSync({
      gutGuessPct: Math.round(this.gutGuessPct),
      hasPredicted: this.hasPredicted,
      prevalencePct: Number(this.prevalencePct.toFixed(1)),
      falseAlarmPct: Number(this.falseAlarmPct.toFixed(1)),
      missionScreen1FalsePct: Number(this.missionScreen1FalsePct.toFixed(1)),
      missionConfirmEnabled: this.missionConfirmEnabled,
      missionConfirmFalsePct: Number(this.missionConfirmFalsePct.toFixed(1)),
      missionSolved: this.missionSolved,
      stage2Outcome: this.getStage2Outcome(),
      missionOutcome: this.getMissionOutcome(),
    });
  }

  setActiveStage(stage: number): void {
    this.activeStage = clamp(Math.round(stage), 0, 2);
  }

  setActiveTerm(term: string | null): void {
    this.activeTerm = term;
  }

  commitPrediction(pct?: number): void {
    if (typeof pct === 'number') {
      this.gutGuessPct = clamp(pct, 1, 99);
    }
    if (!this.hasPredicted) {
      this.hasPredicted = true;
      this.scanProgress = 0.02;
      this.onCheckpoint('predict');
    }
    this.emit();
  }

  setPrevalencePct(v: number): void {
    this.prevalencePct = clamp(v, 0.5, 25);
    this.emit();
  }

  setFalseAlarmPct(v: number): void {
    this.falseAlarmPct = clamp(v, 1, 20);
    this.emit();
  }

  setMissionScreen1FalsePct(v: number): void {
    this.missionScreen1FalsePct = clamp(v, 4, 15);
    this.emit();
  }

  setMissionConfirmEnabled(enabled: boolean): void {
    this.missionConfirmEnabled = enabled;
    this.emit();
  }

  setMissionConfirmFalsePct(v: number): void {
    this.missionConfirmFalsePct = clamp(v, 2, 12);
    this.emit();
  }

  private hitConfirmToggle(pt: CanvasPointerInfo): boolean {
    const r = this.confirmToggleRect;
    if (!r) return false;
    return pt.x >= r.x - 8 && pt.x <= r.x + r.w + 8 && pt.y >= r.y - 8 && pt.y <= r.y + r.h + 8;
  }

  onPointerDown(pt: CanvasPointerInfo): boolean {
    if (this.activeStage === 0 && hitTestRail(pt, this.predictRail) && this.predictRail) {
      this.dragTarget = 'predict';
      this.gutGuessPct = clamp(readRailValue(pt, this.predictRail, 1, 99), 1, 99);
      this.emit();
      return true;
    }

    if (this.activeStage === 1) {
      if (hitTestRail(pt, this.rarityRail) && this.rarityRail) {
        this.dragTarget = 'rarity';
        this.applyRarityFromPointer(pt);
        return true;
      }
      if (hitTestRail(pt, this.falseAlarmRail) && this.falseAlarmRail) {
        this.dragTarget = 'falseAlarm';
        this.applyFalseAlarmFromPointer(pt);
        return true;
      }
    }

    if (this.activeStage === 2) {
      if (this.hitConfirmToggle(pt)) {
        this.setMissionConfirmEnabled(!this.missionConfirmEnabled);
        return true;
      }
      if (hitTestRail(pt, this.missionRail1) && this.missionRail1) {
        this.dragTarget = 'mission1';
        this.setMissionScreen1FalsePct(readRailValue(pt, this.missionRail1, 4, 15));
        return true;
      }
      if (this.missionConfirmEnabled && hitTestRail(pt, this.missionRail2) && this.missionRail2) {
        this.dragTarget = 'mission2';
        this.setMissionConfirmFalsePct(readRailValue(pt, this.missionRail2, 2, 12));
        return true;
      }
    }

    return false;
  }

  private applyRarityFromPointer(pt: CanvasPointerInfo): void {
    if (!this.rarityRail) return;
    const raw = readRailValue(pt, this.rarityRail, 0.5, 25);
    const snapped = applyMagneticDetent(raw, RARITY_DETENTS, 0.45).value;
    this.setPrevalencePct(Number(snapped.toFixed(1)));
  }

  private applyFalseAlarmFromPointer(pt: CanvasPointerInfo): void {
    if (!this.falseAlarmRail) return;
    const raw = readRailValue(pt, this.falseAlarmRail, 1, 20);
    const snapped = applyMagneticDetent(raw, FALSE_ALARM_DETENTS, 0.4).value;
    this.setFalseAlarmPct(Number(snapped.toFixed(1)));
  }

  onPointerMove(pt: CanvasPointerInfo): void {
    if (this.dragTarget === 'predict' && this.predictRail) {
      this.gutGuessPct = clamp(readRailValue(pt, this.predictRail, 1, 99), 1, 99);
      this.emit();
    } else if (this.dragTarget === 'rarity') {
      this.applyRarityFromPointer(pt);
    } else if (this.dragTarget === 'falseAlarm') {
      this.applyFalseAlarmFromPointer(pt);
    } else if (this.dragTarget === 'mission1' && this.missionRail1) {
      this.setMissionScreen1FalsePct(
        Number(readRailValue(pt, this.missionRail1, 4, 15).toFixed(1))
      );
    } else if (this.dragTarget === 'mission2' && this.missionRail2) {
      this.setMissionConfirmFalsePct(
        Number(readRailValue(pt, this.missionRail2, 2, 12).toFixed(1))
      );
    }
  }

  onPointerUp(): void {
    if (this.dragTarget === 'predict') {
      this.commitPrediction(this.gutGuessPct);
    }
    this.dragTarget = 'none';
  }

  onPointerHover(pt: CanvasPointerInfo | null): string {
    if (!pt) return 'default';
    if (this.activeStage === 0 && hitTestRail(pt, this.predictRail)) return 'grab';
    if (
      this.activeStage === 1 &&
      (hitTestRail(pt, this.rarityRail) || hitTestRail(pt, this.falseAlarmRail))
    ) {
      return 'grab';
    }
    if (this.activeStage === 2) {
      if (this.hitConfirmToggle(pt)) return 'pointer';
      if (
        hitTestRail(pt, this.missionRail1) ||
        (this.missionConfirmEnabled && hitTestRail(pt, this.missionRail2))
      ) {
        return 'grab';
      }
    }
    return 'default';
  }

  renderFrame(frame: CanvasFrameInfo): void {
    const { ctx, width, height, dt, elapsed, palette } = frame;

    this.predictRail = null;
    this.rarityRail = null;
    this.falseAlarmRail = null;
    this.missionRail1 = null;
    this.missionRail2 = null;
    this.confirmToggleRect = null;

    // Seamless borderless background matching var(--bg)
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    if (this.hasPredicted && this.scanProgress < 1) {
      this.scanProgress = clamp(this.scanProgress + dt * 1.45, 0, 1);
    }

    const activeOutcome =
      this.activeStage === 0
        ? this.getStage1Outcome()
        : this.activeStage === 1
          ? this.getStage2Outcome()
          : this.getMissionOutcome();

    this.oddsSpring.target = activeOutcome.finalOddsPct;
    const smoothOdds = this.oddsSpring.step(dt, 180, 0.96);

    this.confirmMixSpring.target =
      this.activeStage === 2 && this.missionConfirmEnabled ? 1 : 0;
    const confirmMix = this.confirmMixSpring.step(dt, 170, 1);

    if (this.activeStage === 2) {
      const valid = isClinicMissionSolved(activeOutcome);
      if (valid) {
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

    const compact = height < 430 || width < 480;
    const padX = compact ? 18 : clamp(width * 0.06, 28, 52);
    const padTop = compact ? 12 : 26;
    const innerW = width - padX * 2;

    const topZoneH =
      this.activeStage === 0
        ? compact
          ? 76
          : 98
        : this.activeStage === 1
          ? compact
            ? 96
            : 88
          : compact
            ? 118
            : 112;

    if (this.activeStage === 0) {
      this.drawStage0Controls(ctx, padX, padTop, innerW, compact, palette, activeOutcome);
    } else if (this.activeStage === 1) {
      this.drawStage1Controls(ctx, padX, padTop, innerW, compact, palette, activeOutcome, smoothOdds);
    } else {
      this.drawStage2Controls(ctx, padX, padTop, innerW, compact, palette, activeOutcome, smoothOdds);
    }

    const ruleY = padTop + topZoneH;
    drawHairlineRule(ctx, padX, padX + innerW, ruleY, palette.border);

    // High-contrast theme-aware Flagged Pool Strip (text rendered on var(--bg), never spilling across colored bar)
    const showRevealed = this.activeStage > 0 || this.hasPredicted;
    const barSectionTop = ruleY + (compact ? 10 : 16);
    const barSectionH = compact ? 32 : 38;

    this.drawFlaggedBreakdownStrip(
      ctx,
      padX,
      barSectionTop,
      innerW,
      compact,
      palette,
      activeOutcome,
      showRevealed
    );

    const gridTop = barSectionTop + barSectionH + (compact ? 8 : 16);
    const gridBottom = height - (compact ? 12 : 26);
    const gridH = Math.max(80, gridBottom - gridTop);

    this.drawPopulationGrid(
      ctx,
      padX,
      gridTop,
      innerW,
      gridH,
      compact,
      elapsed,
      palette,
      activeOutcome,
      showRevealed,
      confirmMix
    );
  }

  private drawStage0Controls(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette'],
    outcome: ScreeningOutcome
  ): void {
    const rx0 = x;
    const rx1 = x + w;

    ctx.save();
    ctx.font = `${compact ? '500 12px' : '500 13px'} "Inter Variable", Inter, sans-serif`;
    ctx.fillStyle = palette.fg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const heading = this.hasPredicted
      ? compact
        ? `Estimate ${Math.round(this.gutGuessPct)}%  ·  Actual ${outcome.stage1OddsPct.toFixed(1)}% (1 in 12)`
        : `Initial estimate: ${Math.round(this.gutGuessPct)}%   ·   Actual odds: ${outcome.stage1OddsPct.toFixed(1)}% (1 in 12)`
      : compact
        ? 'True odds given a positive 90%-accurate screen'
        : 'True odds of having the 1-in-100 condition after a positive screen';
    ctx.fillText(heading, rx0, y, w);

    const railY = y + (compact ? 48 : 58);
    this.predictRail = drawTactileRail(ctx, {
      x0: rx0,
      x1: rx1,
      y: railY,
      value: this.gutGuessPct,
      min: 1,
      max: 99,
      label: '0%',
      valueLabel: `Estimate ${Math.round(this.gutGuessPct)}%`,
      color: palette.accent,
      palette,
      active: this.dragTarget === 'predict',
    });

    if (this.hasPredicted) {
      const realT = invLerp(1, 99, outcome.stage1OddsPct);
      const realX = lerp(rx0, rx1, realT);
      const revealAlpha = clamp(this.scanProgress * 1.4, 0, 1);

      ctx.strokeStyle = withAlpha(palette.pass, revealAlpha);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(realX, railY - 10);
      ctx.lineTo(realX, railY + 12);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(realX, railY, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = palette.pass;
      ctx.fill();

      ctx.font = '600 10.5px "JetBrains Mono Variable", monospace';
      ctx.fillStyle = palette.pass;
      ctx.textAlign = realX < rx0 + 80 ? 'left' : 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        `Actual ${outcome.stage1OddsPct.toFixed(1)}%`,
        realX < rx0 + 80 ? rx0 : realX,
        railY + 14
      );
    }
    ctx.restore();
  }

  private drawStage1Controls(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette'],
    outcome: ScreeningOutcome,
    smoothOdds: number
  ): void {
    const leftX = x;
    const rightX = x + w;

    ctx.save();
    ctx.font = '500 12px "Inter Variable", Inter, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('1,000 neighbors screened', leftX, y, w * 0.58);

    ctx.font = `${compact ? '600 13.5px' : '600 15px'} "JetBrains Mono Variable", monospace`;
    ctx.fillStyle = palette.pass;
    ctx.textAlign = 'right';
    ctx.fillText(`${smoothOdds.toFixed(1)}% true`, rightX, y - 1, w * 0.4);

    const isWide = w >= 460 && !compact;
    if (isWide) {
      const midGap = 28;
      const colW = (w - midGap) * 0.5;
      const rY = y + 60;
      this.rarityRail = drawTactileRail(ctx, {
        x0: leftX,
        x1: leftX + colW,
        y: rY,
        value: this.prevalencePct,
        min: 0.5,
        max: 25,
        label: 'Condition rarity',
        valueLabel: `${this.prevalencePct.toFixed(1)}% (${outcome.sickCount})`,
        color: palette.pass,
        palette,
        active: this.dragTarget === 'rarity',
        detents: RARITY_DETENTS,
      });

      this.falseAlarmRail = drawTactileRail(ctx, {
        x0: leftX + colW + midGap,
        x1: rightX,
        y: rY,
        value: this.falseAlarmPct,
        min: 1,
        max: 20,
        label: 'False-alarm rate',
        valueLabel: `${this.falseAlarmPct.toFixed(1)}% (${outcome.stage1FalsePos})`,
        color: palette.secondary,
        palette,
        active: this.dragTarget === 'falseAlarm',
        detents: FALSE_ALARM_DETENTS,
      });
    } else {
      this.rarityRail = drawTactileRail(ctx, {
        x0: leftX,
        x1: rightX,
        y: y + 42,
        value: this.prevalencePct,
        min: 0.5,
        max: 25,
        label: 'Condition rarity',
        valueLabel: `${this.prevalencePct.toFixed(1)}% (${outcome.sickCount})`,
        color: palette.pass,
        palette,
        active: this.dragTarget === 'rarity',
      });
      this.falseAlarmRail = drawTactileRail(ctx, {
        x0: leftX,
        x1: rightX,
        y: y + 80,
        value: this.falseAlarmPct,
        min: 1,
        max: 20,
        label: 'False-alarm rate',
        valueLabel: `${this.falseAlarmPct.toFixed(1)}% (${outcome.stage1FalsePos})`,
        color: palette.secondary,
        palette,
        active: this.dragTarget === 'falseAlarm',
      });
    }
    ctx.restore();
  }

  private drawStage2Controls(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette'],
    outcome: ScreeningOutcome,
    smoothOdds: number
  ): void {
    const leftX = x;
    const rightX = x + w;
    const precisionOk = outcome.finalOddsPct >= MISSION_PRECISION_TARGET_PCT;
    const caughtOk = outcome.finalTruePos >= MISSION_MIN_CAUGHT_CASES;

    ctx.save();
    const btnW = compact ? 196 : 224;
    const btnH = 26;
    this.confirmToggleRect = { x: leftX, y, w: btnW, h: btnH };

    fillStrokePill(
      ctx,
      leftX,
      y,
      btnW,
      btnH,
      13,
      this.missionConfirmEnabled
        ? withAlpha(palette.pass, palette.isDark ? 0.2 : 0.12)
        : withAlpha(palette.fg, palette.isDark ? 0.06 : 0.05),
      this.missionConfirmEnabled ? palette.pass : palette.borderStrong,
      1.2
    );

    ctx.font = '600 11px "JetBrains Mono Variable", monospace';
    ctx.fillStyle = this.missionConfirmEnabled ? palette.pass : palette.fg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      this.missionConfirmEnabled
        ? '● 2nd confirmation: Active'
        : '○ 2nd confirmation: Off',
      leftX + 11,
      y + btnH * 0.5,
      btnW - 18
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = precisionOk && caughtOk ? palette.pass : palette.fg;
    ctx.font = `${compact ? '600 11.5px' : '600 13px'} "JetBrains Mono Variable", monospace`;
    ctx.fillText(
      `${smoothOdds.toFixed(0)}% true · ${outcome.finalTruePos}/20`,
      rightX,
      y + btnH * 0.5,
      Math.max(80, w - btnW - 12)
    );

    const isWide = w >= 460 && !compact;
    if (isWide) {
      const gap = 28;
      const colW = (w - gap) * 0.5;
      const rY = y + 84;
      this.missionRail1 = drawTactileRail(ctx, {
        x0: leftX,
        x1: leftX + colW,
        y: rY,
        value: this.missionScreen1FalsePct,
        min: 4,
        max: 15,
        label: 'First-screen false alarms',
        valueLabel: `${this.missionScreen1FalsePct.toFixed(1)}%`,
        color: palette.secondary,
        palette,
        active: this.dragTarget === 'mission1',
      });

      if (this.missionConfirmEnabled) {
        this.missionRail2 = drawTactileRail(ctx, {
          x0: leftX + colW + gap,
          x1: rightX,
          y: rY,
          value: this.missionConfirmFalsePct,
          min: 2,
          max: 12,
          label: 'Confirmation false alarms',
          valueLabel: `${this.missionConfirmFalsePct.toFixed(1)}%`,
          color: palette.pass,
          palette,
          active: this.dragTarget === 'mission2',
        });
      } else {
        ctx.font = '400 11.5px "Inter Variable", Inter, sans-serif';
        ctx.fillStyle = palette.muted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          'Single screen active on 20 cases / 1,000',
          leftX + colW + gap,
          rY - 3,
          colW
        );
      }
    } else {
      this.missionRail1 = drawTactileRail(ctx, {
        x0: leftX,
        x1: rightX,
        y: y + 60,
        value: this.missionScreen1FalsePct,
        min: 4,
        max: 15,
        label: 'First-screen false alarms',
        valueLabel: `${this.missionScreen1FalsePct.toFixed(1)}%`,
        color: palette.secondary,
        palette,
        active: this.dragTarget === 'mission1',
      });
      if (this.missionConfirmEnabled) {
        this.missionRail2 = drawTactileRail(ctx, {
          x0: leftX,
          x1: rightX,
          y: y + 98,
          value: this.missionConfirmFalsePct,
          min: 2,
          max: 12,
          label: 'Confirmation false alarms',
          valueLabel: `${this.missionConfirmFalsePct.toFixed(1)}%`,
          color: palette.pass,
          palette,
          active: this.dragTarget === 'mission2',
        });
      }
    }
    ctx.restore();
  }

  private drawFlaggedBreakdownStrip(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette'],
    outcome: ScreeningOutcome,
    revealed: boolean
  ): void {
    ctx.save();
    const labelY = y + 8;
    const barY = y + (compact ? 18 : 21);
    const barH = compact ? 7 : 9;

    if (!revealed) {
      ctx.font = `${compact ? '400 11px' : '400 12px'} "Inter Variable", Inter, sans-serif`;
      ctx.fillStyle = palette.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        '1,000 unscreened neighbors (10 carry the condition, 990 healthy)',
        x,
        labelY,
        w
      );

      drawRoundedRect(ctx, x, barY, w, barH, barH * 0.5);
      ctx.fillStyle = withAlpha(palette.fg, 0.1);
      ctx.fill();
      ctx.restore();
      return;
    }

    // High-contrast labels rendered cleanly on var(--bg) above the bar
    ctx.font = `${compact ? '600 11px' : '600 11.5px'} "JetBrains Mono Variable", monospace`;
    ctx.textBaseline = 'middle';

    ctx.beginPath();
    ctx.arc(x + 4, labelY, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = palette.pass;
    ctx.fill();

    ctx.fillStyle = palette.fg;
    ctx.textAlign = 'left';
    ctx.fillText(`${outcome.finalTruePos} real cases`, x + 13, labelY, w * 0.42);

    const rightText = compact
      ? `${outcome.finalFalsePos} false alarms (${outcome.finalOddsPct.toFixed(1)}% real)`
      : `${outcome.finalFalsePos} false alarms · ${outcome.finalOddsPct.toFixed(1)}% of positives are real`;
    ctx.fillStyle = palette.fg;
    ctx.textAlign = 'right';
    ctx.fillText(rightText, x + w - 12, labelY, w * 0.56);

    ctx.beginPath();
    ctx.arc(x + w - 4, labelY, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = palette.secondary;
    ctx.fill();

    // Two-segment rounded proportion bar
    const totalFlagged = Math.max(1, outcome.finalFlagged);
    const trueShare = clamp(outcome.finalTruePos / totalFlagged, 0, 1);
    const splitW = Math.max(4, Math.round(w * trueShare));

    ctx.save();
    drawRoundedRect(ctx, x, barY, w, barH, barH * 0.5);
    ctx.clip();

    ctx.fillStyle = palette.pass;
    ctx.fillRect(x, barY, splitW, barH);

    ctx.fillStyle = withAlpha(palette.secondary, palette.isDark ? 0.85 : 0.82);
    ctx.fillRect(x + splitW + 1.5, barY, Math.max(0, w - splitW - 1.5), barH);
    ctx.restore();

    ctx.restore();
  }

  private drawPopulationGrid(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    compact: boolean,
    elapsed: number,
    palette: CanvasFrameInfo['palette'],
    outcome: ScreeningOutcome,
    revealed: boolean,
    confirmMix: number
  ): void {
    const cols = 40;
    const rows = 25;
    const cellW = w / cols;
    const cellH = h / rows;
    const baseR = clamp(Math.min(cellW, cellH) * 0.33, 1.8, 6.2);

    const waveIdx =
      this.activeStage === 0 && this.hasPredicted
        ? Math.floor(this.scanProgress * 1020)
        : revealed
          ? 1000
          : -1;

    const hiTrue = this.activeTerm === 'true-pos';
    const hiFalse = this.activeTerm === 'false-pos';
    const hiHealthy = this.activeTerm === 'healthy-crowd';

    ctx.save();
    for (let idx = 0; idx < 1000; idx += 1) {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const orderIdx = col * rows + row;
      const cx = x + (col + 0.5) * cellW;
      const cy = y + (row + 0.5) * cellH;

      const scanned = orderIdx <= waveIdx;

      if (!scanned) {
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 0.82, 0, Math.PI * 2);
        ctx.fillStyle = withAlpha(palette.fg, palette.isDark ? 0.18 : 0.16);
        ctx.fill();
        continue;
      }

      if (orderIdx < outcome.finalTruePos) {
        const pulse = hiTrue ? 1.38 + 0.15 * Math.sin(elapsed * 7) : 1.18;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * pulse, 0, Math.PI * 2);
        ctx.fillStyle = palette.pass;
        ctx.fill();
      } else if (orderIdx < outcome.sickCount) {
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 1.05, 0, Math.PI * 2);
        ctx.strokeStyle = palette.pass;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (orderIdx < outcome.sickCount + outcome.finalFalsePos) {
        const pulse = hiFalse ? 1.34 + 0.14 * Math.sin(elapsed * 7) : 1.12;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * pulse, 0, Math.PI * 2);
        ctx.fillStyle = palette.secondary;
        ctx.fill();
      } else if (orderIdx < outcome.sickCount + outcome.stage1FalsePos) {
        const r = baseR * lerp(1.1, 0.85, confirmMix);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = withAlpha(palette.secondary, lerp(0.85, 0.35, confirmMix));
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * (hiHealthy ? 0.98 : 0.72), 0, Math.PI * 2);
        ctx.fillStyle = withAlpha(
          palette.fg,
          hiHealthy ? (palette.isDark ? 0.42 : 0.35) : palette.isDark ? 0.12 : 0.11
        );
        ctx.fill();
      }
    }

    if (this.activeStage === 0 && this.hasPredicted && this.scanProgress < 0.99) {
      const beamX = x + w * this.scanProgress;
      ctx.strokeStyle = withAlpha(palette.accent, 0.75);
      ctx.lineWidth = compact ? 2 : 3;
      ctx.beginPath();
      ctx.moveTo(beamX, y - 4);
      ctx.lineTo(beamX, y + h + 4);
      ctx.stroke();
    }

    ctx.restore();
  }
}
