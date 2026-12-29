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
  drawRoundedRect,
  drawTactileRail,
  fillStrokePill,
  hitTestRail,
  readRailValue,
  type RailHitBox,
} from '../../engine/canvasWidgets';
import {
  STAGE1_CANDIDATES,
  STAGE1_PROMPT_TOKENS,
  STAGE2_SCENARIOS,
  computeGroundingMission,
  computeSoftmax,
  type ContextScenarioId,
  type GroundingMissionMetrics,
} from './softmaxMath';

export interface LlmUiSnapshot {
  gutTopProbPct: number;
  hasPredicted: boolean;
  scenarioId: ContextScenarioId;
  temperature: number;
  topProbPct: number;
  runnerUpProbPct: number;
  lastSampledToken: string;
  missionGroundingPct: number;
  missionTemperature: number;
  missionSolved: boolean;
  missionMetrics: GroundingMissionMetrics;
}

const TEMP_DETENTS = [0.2, 0.5, 1.0, 1.5] as const;

export class LlmNextWordSimulation {
  activeStage = 0;
  activeTerm: string | null = null;

  gutTopProbPct = 52;
  hasPredicted = false;
  private revealSpring = new Spring1D(0);

  scenarioId: ContextScenarioId = 'altitude';
  temperature = 1.0;
  private probSprings = [
    new Spring1D(0.81),
    new Spring1D(0.11),
    new Spring1D(0.04),
    new Spring1D(0.025),
    new Spring1D(0.015),
  ];

  private sampleTimer = 0.65;
  private rngState = 4242;
  lastSampledIdx = 0;
  sampleHistory: Array<{ token: string; hallucinated: boolean }> = [];

  missionGroundingPct = 0;
  missionTemperature = 1.15;
  missionHoldSec = 0;
  missionSolved = false;

  private predictRail: RailHitBox | null = null;
  private tempRail: RailHitBox | null = null;
  private scenarioBtnRect: { x: number; y: number; w: number; h: number } | null = null;
  private mGroundingRail: RailHitBox | null = null;
  private mTempRail: RailHitBox | null = null;

  private dragTarget:
    | 'none'
    | 'predict'
    | 'temp'
    | 'mGround'
    | 'mTemp' = 'none';

  private onUiSync: (snap: LlmUiSnapshot) => void;
  private onCheckpoint: (kind: 'predict' | 'mission') => void;

  constructor(
    onUiSync: (snap: LlmUiSnapshot) => void,
    onCheckpoint: (kind: 'predict' | 'mission') => void
  ) {
    this.onUiSync = onUiSync;
    this.onCheckpoint = onCheckpoint;
  }

  private nextRand(): number {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  getStage2Probs(): number[] {
    const scen = STAGE2_SCENARIOS[this.scenarioId];
    return computeSoftmax(
      scen.candidates.map((c) => c.logit),
      this.temperature
    );
  }

  getMissionMetrics(): GroundingMissionMetrics {
    return computeGroundingMission(this.missionGroundingPct, this.missionTemperature);
  }

  private emit(): void {
    const s2Probs = this.getStage2Probs();
    const scen = STAGE2_SCENARIOS[this.scenarioId];
    const sampledTok = scen.candidates[this.lastSampledIdx]?.token ?? scen.candidates[0].token;
    this.onUiSync({
      gutTopProbPct: Math.round(this.gutTopProbPct),
      hasPredicted: this.hasPredicted,
      scenarioId: this.scenarioId,
      temperature: Number(this.temperature.toFixed(2)),
      topProbPct: Number((s2Probs[0] * 100).toFixed(1)),
      runnerUpProbPct: Number((s2Probs[1] * 100).toFixed(1)),
      lastSampledToken: sampledTok,
      missionGroundingPct: Math.round(this.missionGroundingPct),
      missionTemperature: Number(this.missionTemperature.toFixed(2)),
      missionSolved: this.missionSolved,
      missionMetrics: this.getMissionMetrics(),
    });
  }

  setActiveStage(stage: number): void {
    const next = clamp(Math.round(stage), 0, 2);
    if (next !== this.activeStage) {
      // Clear transient token roll history whenever stage/prompt context changes
      const prevPromptFamily = this.activeStage === 2 ? 'harbor' : 'stage12';
      const nextPromptFamily = next === 2 ? 'harbor' : 'stage12';
      this.activeStage = next;
      if (prevPromptFamily !== nextPromptFamily || this.scenarioId !== 'altitude') {
        this.sampleHistory = [];
        this.lastSampledIdx = 0;
        this.sampleTimer = 0.45;
      }
    }
  }

  setActiveTerm(term: string | null): void {
    this.activeTerm = term;
  }

  commitPrediction(pct?: number): void {
    if (typeof pct === 'number') {
      this.gutTopProbPct = clamp(pct, 5, 98);
    }
    if (!this.hasPredicted) {
      this.hasPredicted = true;
      this.onCheckpoint('predict');
    }
    this.emit();
  }

  setTemperature(v: number): void {
    this.temperature = clamp(Number(v.toFixed(2)), 0.1, 2.0);
    this.emit();
  }

  toggleScenario(): void {
    this.scenarioId = this.scenarioId === 'altitude' ? 'ambiguous' : 'altitude';
    this.sampleHistory = [];
    this.lastSampledIdx = 0;
    this.emit();
  }

  setMissionGroundingPct(v: number): void {
    this.missionGroundingPct = clamp(Math.round(v), 0, 100);
    this.emit();
  }

  setMissionTemperature(v: number): void {
    this.missionTemperature = clamp(Number(v.toFixed(2)), 0.1, 1.8);
    this.emit();
  }

  private hitScenarioBtn(pt: CanvasPointerInfo): boolean {
    const r = this.scenarioBtnRect;
    if (!r) return false;
    return pt.x >= r.x - 8 && pt.x <= r.x + r.w + 8 && pt.y >= r.y - 8 && pt.y <= r.y + r.h + 8;
  }

  onPointerDown(pt: CanvasPointerInfo): boolean {
    if (this.activeStage === 0 && hitTestRail(pt, this.predictRail) && this.predictRail) {
      this.dragTarget = 'predict';
      this.gutTopProbPct = clamp(readRailValue(pt, this.predictRail, 5, 98), 5, 98);
      this.emit();
      return true;
    }

    if (this.activeStage === 1) {
      if (this.hitScenarioBtn(pt)) {
        this.toggleScenario();
        return true;
      }
      if (hitTestRail(pt, this.tempRail) && this.tempRail) {
        this.dragTarget = 'temp';
        const raw = readRailValue(pt, this.tempRail, 0.1, 2.0);
        this.setTemperature(applyMagneticDetent(raw, TEMP_DETENTS, 0.06).value);
        return true;
      }
    }

    if (this.activeStage === 2) {
      if (hitTestRail(pt, this.mGroundingRail) && this.mGroundingRail) {
        this.dragTarget = 'mGround';
        this.setMissionGroundingPct(readRailValue(pt, this.mGroundingRail, 0, 100));
        return true;
      }
      if (hitTestRail(pt, this.mTempRail) && this.mTempRail) {
        this.dragTarget = 'mTemp';
        this.setMissionTemperature(readRailValue(pt, this.mTempRail, 0.1, 1.8));
        return true;
      }
    }

    return false;
  }

  onPointerMove(pt: CanvasPointerInfo): void {
    if (this.dragTarget === 'predict' && this.predictRail) {
      this.gutTopProbPct = clamp(readRailValue(pt, this.predictRail, 5, 98), 5, 98);
      this.emit();
    } else if (this.dragTarget === 'temp' && this.tempRail) {
      const raw = readRailValue(pt, this.tempRail, 0.1, 2.0);
      this.setTemperature(applyMagneticDetent(raw, TEMP_DETENTS, 0.06).value);
    } else if (this.dragTarget === 'mGround' && this.mGroundingRail) {
      this.setMissionGroundingPct(readRailValue(pt, this.mGroundingRail, 0, 100));
    } else if (this.dragTarget === 'mTemp' && this.mTempRail) {
      this.setMissionTemperature(readRailValue(pt, this.mTempRail, 0.1, 1.8));
    }
  }

  onPointerUp(): void {
    if (this.dragTarget === 'predict') {
      this.commitPrediction(this.gutTopProbPct);
    }
    this.dragTarget = 'none';
  }

  onPointerHover(pt: CanvasPointerInfo | null): string {
    if (!pt) return 'default';
    if (this.activeStage === 0 && hitTestRail(pt, this.predictRail)) return 'grab';
    if (this.activeStage === 1) {
      if (this.hitScenarioBtn(pt)) return 'pointer';
      if (hitTestRail(pt, this.tempRail)) return 'grab';
    }
    if (
      this.activeStage === 2 &&
      (hitTestRail(pt, this.mGroundingRail) || hitTestRail(pt, this.mTempRail))
    ) {
      return 'grab';
    }
    return 'default';
  }

  renderFrame(frame: CanvasFrameInfo): void {
    const { ctx, width, height, dt, elapsed, palette } = frame;

    this.predictRail = null;
    this.tempRail = null;
    this.scenarioBtnRect = null;
    this.mGroundingRail = null;
    this.mTempRail = null;

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    this.revealSpring.target = this.activeStage > 0 || this.hasPredicted ? 1 : 0;
    const reveal = this.revealSpring.step(dt, 140, 0.96);

    const s1Probs = computeSoftmax(
      STAGE1_CANDIDATES.map((c) => c.logit),
      1.0
    );
    const s2Scen = STAGE2_SCENARIOS[this.scenarioId];
    const s2Probs = this.getStage2Probs();
    const mMetrics = this.getMissionMetrics();

    const activeCandidates =
      this.activeStage === 0
        ? STAGE1_CANDIDATES
        : this.activeStage === 1
          ? s2Scen.candidates
          : mMetrics.candidates;

    const targetProbs =
      this.activeStage === 0
        ? s1Probs
        : this.activeStage === 1
          ? s2Probs
          : mMetrics.candidates.map((c) => c.probPct / 100);

    const smoothProbs = targetProbs.map((p, idx) => {
      this.probSprings[idx].target = p;
      return this.probSprings[idx].step(dt, 180, 0.96);
    });

    if (this.activeStage > 0 || this.hasPredicted) {
      this.sampleTimer -= dt;
      if (this.sampleTimer <= 0) {
        this.sampleTimer = 0.85;
        const r = this.nextRand();
        let acc = 0;
        let chosen = 0;
        for (let i = 0; i < targetProbs.length; i += 1) {
          acc += targetProbs[i];
          if (r <= acc) {
            chosen = i;
            break;
          }
        }
        this.lastSampledIdx = chosen;
        const tok = activeCandidates[chosen];
        this.sampleHistory.push({
          token: tok.token,
          hallucinated:
            Boolean(tok.isHallucination) ||
            (this.activeStage === 1 && chosen >= 2 && this.temperature > 1.25),
        });
        if (this.sampleHistory.length > 7) {
          this.sampleHistory.shift();
        }
      }
    }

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

    const topH =
      this.activeStage === 0
        ? compact
          ? 76
          : 92
        : this.activeStage === 1
          ? compact
            ? 82
            : 86
          : compact
            ? 92
            : 74;

    if (this.activeStage === 0) {
      this.drawStage0Controls(ctx, padX, padTop, innerW, compact, palette, s1Probs[0] * 100);
    } else if (this.activeStage === 1) {
      this.drawStage1Controls(ctx, padX, padTop, innerW, compact, palette);
    } else {
      this.drawStage2Controls(ctx, padX, padTop, innerW, compact, palette, mMetrics);
    }

    const rule1Y = padTop + topH;
    drawHairlineRule(ctx, padX, padX + innerW, rule1Y, palette.border);

    const stageTop = rule1Y + (compact ? 10 : 16);
    const tickerH = compact ? 28 : 34;
    const mainH = Math.max(140, height - stageTop - tickerH - (compact ? 16 : 26));

    this.drawAttentionAndBars(
      ctx,
      padX,
      stageTop,
      innerW,
      mainH,
      compact,
      elapsed,
      palette,
      activeCandidates,
      smoothProbs,
      reveal,
      mMetrics
    );

    const rule2Y = stageTop + mainH + (compact ? 4 : 6);
    drawHairlineRule(ctx, padX, padX + innerW, rule2Y, palette.border);

    const tickerTop = rule2Y + (compact ? 4 : 6);
    this.drawSampleTicker(ctx, padX, tickerTop, innerW, tickerH, compact, palette);
  }

  private drawStage0Controls(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette'],
    actualTopPct: number
  ): void {
    const lx = x;
    const rx = x + w;

    ctx.save();
    ctx.font = `${compact ? '500 12px' : '500 13px'} "Inter Variable", Inter, sans-serif`;
    ctx.fillStyle = palette.fg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      this.hasPredicted
        ? compact
          ? `Estimate ${Math.round(this.gutTopProbPct)}%  ·  Softmax ${actualTopPct.toFixed(1)}%`
          : `Initial estimate: ${Math.round(this.gutTopProbPct)}%   ·   Softmax selection share: ${actualTopPct.toFixed(1)}%`
        : compact
          ? 'Selection probability of “below” (score 4.0 vs. 2.0)'
          : 'Selection probability of “below” (raw score 4.0 vs. runner-up 2.0 at T = 1.0)',
      lx,
      y,
      w
    );

    const ry = y + (compact ? 48 : 56);
    this.predictRail = drawTactileRail(ctx, {
      x0: lx,
      x1: rx,
      y: ry,
      value: this.gutTopProbPct,
      min: 5,
      max: 98,
      label: '0%',
      valueLabel: `Estimate ${Math.round(this.gutTopProbPct)}%`,
      color: palette.accent,
      palette,
      active: this.dragTarget === 'predict',
    });

    if (this.hasPredicted) {
      const realX = lerp(lx, rx, (actualTopPct - 5) / 93);
      ctx.beginPath();
      ctx.arc(realX, ry, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = palette.pass;
      ctx.fill();

      ctx.font = '600 10.5px "JetBrains Mono Variable", monospace';
      ctx.fillStyle = palette.pass;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(`Actual ${actualTopPct.toFixed(1)}%`, realX, ry + 13);
    }
    ctx.restore();
  }

  private drawStage1Controls(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette']
  ): void {
    const lx = x;
    const rx = x + w;

    const btnW = compact ? 186 : 210;
    const btnH = 25;
    this.scenarioBtnRect = { x: lx, y, w: btnW, h: btnH };

    fillStrokePill(
      ctx,
      lx,
      y,
      btnW,
      btnH,
      12.5,
      this.scenarioId === 'ambiguous'
        ? withAlpha(palette.secondary, 0.16)
        : withAlpha(palette.accent, 0.14),
      this.scenarioId === 'ambiguous' ? palette.secondary : palette.accent,
      1.2
    );

    ctx.save();
    ctx.font = '600 11px "JetBrains Mono Variable", monospace';
    ctx.fillStyle = this.scenarioId === 'ambiguous' ? palette.secondary : palette.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `Prompt: ${STAGE2_SCENARIOS[this.scenarioId].label}`,
      lx + btnW * 0.5,
      y + btnH * 0.5,
      btnW - 16
    );
    ctx.restore();

    this.tempRail = drawTactileRail(ctx, {
      x0: lx,
      x1: rx,
      y: y + (compact ? 60 : 62),
      value: this.temperature,
      min: 0.1,
      max: 2.0,
      label: 'Sampling temperature (T)',
      valueLabel:
        this.temperature <= 0.3
          ? `T = ${this.temperature.toFixed(2)} (focused)`
          : this.temperature >= 1.35
            ? `T = ${this.temperature.toFixed(2)} (high drift)`
            : `T = ${this.temperature.toFixed(2)}`,
      color: this.temperature >= 1.35 ? palette.secondary : palette.accent,
      palette,
      active: this.dragTarget === 'temp',
      detents: TEMP_DETENTS,
    });
  }

  private drawStage2Controls(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette'],
    _m: GroundingMissionMetrics
  ): void {
    const lx = x;
    const rx = x + w;
    const wide = w >= 460 && !compact;

    if (wide) {
      const gap = 28;
      const colW = (w - gap) * 0.5;
      const ry = y + 44;
      this.mGroundingRail = drawTactileRail(ctx, {
        x0: lx,
        x1: lx + colW,
        y: ry,
        value: this.missionGroundingPct,
        min: 0,
        max: 100,
        label: 'Retrieved statute clause in context',
        valueLabel: `${this.missionGroundingPct}%`,
        color: this.missionGroundingPct >= 75 ? palette.pass : palette.accent,
        palette,
        active: this.dragTarget === 'mGround',
      });
      this.mTempRail = drawTactileRail(ctx, {
        x0: lx + colW + gap,
        x1: rx,
        y: ry,
        value: this.missionTemperature,
        min: 0.1,
        max: 1.8,
        label: 'Sampling temperature (T)',
        valueLabel: `T = ${this.missionTemperature.toFixed(2)}`,
        color: this.missionTemperature <= 0.55 ? palette.pass : palette.secondary,
        palette,
        active: this.dragTarget === 'mTemp',
      });
    } else {
      this.mGroundingRail = drawTactileRail(ctx, {
        x0: lx,
        x1: rx,
        y: y + 26,
        value: this.missionGroundingPct,
        min: 0,
        max: 100,
        label: 'Retrieved statute in context',
        valueLabel: `${this.missionGroundingPct}%`,
        color: this.missionGroundingPct >= 75 ? palette.pass : palette.accent,
        palette,
        active: this.dragTarget === 'mGround',
      });
      this.mTempRail = drawTactileRail(ctx, {
        x0: lx,
        x1: rx,
        y: y + 66,
        value: this.missionTemperature,
        min: 0.1,
        max: 1.8,
        label: 'Temperature (T)',
        valueLabel: `T = ${this.missionTemperature.toFixed(2)}`,
        color: this.missionTemperature <= 0.55 ? palette.pass : palette.secondary,
        palette,
        active: this.dragTarget === 'mTemp',
      });
    }
  }

  private drawAttentionAndBars(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    compact: boolean,
    elapsed: number,
    palette: CanvasFrameInfo['palette'],
    candidates: readonly {
      token: string;
      logit: number;
      isVerifiedTruth?: boolean;
      isHallucination?: boolean;
    }[],
    smoothProbs: readonly number[],
    reveal: number,
    mMetrics: GroundingMissionMetrics
  ): void {
    const promptTokens =
      this.activeStage === 0
        ? STAGE1_PROMPT_TOKENS
        : this.activeStage === 1
          ? STAGE2_SCENARIOS[this.scenarioId].promptTokens
          : [
              'Harbor',
              'Act',
              '§14(b)',
              this.missionGroundingPct >= 25 ? '[§14b: $25k]' : '[ungrounded]',
              'fine:',
            ];

    const attnWeights =
      this.activeStage === 0
        ? [0.06, 0.22, 0.44, 0.12, 0.16]
        : this.activeStage === 1
          ? STAGE2_SCENARIOS[this.scenarioId].attentionWeights
          : [0.12, 0.1, 0.2, lerp(0.05, 0.68, this.missionGroundingPct / 100), 0.15];

    const leftColW = compact ? Math.min(96, w * 0.28) : Math.min(142, w * 0.26);
    const arcSpanW = compact ? 32 : Math.min(86, w * 0.17);
    const rightX0 = x + leftColW + arcSpanW;
    const rightW = Math.max(90, x + w - rightX0);

    const rowCount = 5;
    const topY = y + (compact ? 20 : 24);
    const availH = h - (compact ? 24 : 30);
    const rowStep = availH / rowCount;

    ctx.save();
    ctx.font = '500 11px "Inter Variable", Inter, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Context', x, y, leftColW);
    ctx.fillText(
      this.activeStage === 0 && !this.hasPredicted
        ? 'Pre-softmax logit scores'
        : 'Candidate logits & probabilities',
      rightX0,
      y,
      rightW
    );

    const tokenCentersY: number[] = [];
    for (let i = 0; i < promptTokens.length; i += 1) {
      const cy = topY + (i + 0.5) * rowStep;
      tokenCentersY.push(cy);
      const weight = attnWeights[i] ?? 0.15;
      const pillH = Math.min(26, rowStep * 0.74);
      const isSourceChip = this.activeStage === 2 && i === 3 && this.missionGroundingPct >= 25;

      fillStrokePill(
        ctx,
        x,
        cy - pillH * 0.5,
        leftColW,
        pillH,
        6,
        isSourceChip
          ? withAlpha(palette.pass, 0.18)
          : withAlpha(palette.accent, 0.05 + weight * 0.3),
        isSourceChip
          ? palette.pass
          : this.activeTerm === 'attention'
            ? palette.accent
            : withAlpha(palette.accent, 0.18 + weight * 0.6),
        1.1
      );

      ctx.font = `${compact ? '500 10px' : '500 11.5px'} "JetBrains Mono Variable", monospace`;
      ctx.fillStyle = palette.fg;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(promptTokens[i], x + 7, cy, leftColW - 12);
    }

    const leadIdx = this.activeStage === 2 && mMetrics.groundingPct < 35 ? 1 : 0;

    for (let i = 0; i < promptTokens.length; i += 1) {
      const sy = tokenCentersY[i];
      const ty = topY + (leadIdx + 0.5) * rowStep;
      const sx = x + leftColW;
      const tx = rightX0 - 6;
      const weight = attnWeights[i] ?? 0.15;

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(sx + arcSpanW * 0.5, sy, tx - arcSpanW * 0.5, ty, tx, ty);
      ctx.strokeStyle = withAlpha(
        this.activeStage === 2 && i === 3 && this.missionGroundingPct >= 25
          ? palette.pass
          : palette.accent,
        clamp(0.12 + weight * (this.activeTerm === 'attention' ? 1.1 : 0.75), 0.08, 0.88)
      );
      ctx.lineWidth = 1 + weight * 4;
      ctx.stroke();
    }

    for (let j = 0; j < candidates.length; j += 1) {
      const cand = candidates[j];
      const cy = topY + (j + 0.5) * rowStep;
      const barH = Math.min(22, rowStep * 0.64);
      const prob = smoothProbs[j] ?? 0;

      const labelW = compact ? 70 : 94;
      const barX0 = rightX0 + labelW;
      const barMaxW = Math.max(36, rightW - labelW - (compact ? 42 : 52));

      const isRolled = (this.activeStage > 0 || this.hasPredicted) && this.lastSampledIdx === j;
      ctx.font = `${isRolled ? '700' : '600'} ${compact ? '10.5px' : '12px'} "JetBrains Mono Variable", monospace`;
      ctx.fillStyle = cand.isVerifiedTruth
        ? palette.pass
        : isRolled && cand.isHallucination
          ? palette.secondary
          : palette.fg;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`"${cand.token}"`, rightX0, cy - (compact ? 5 : 6), labelW - 4);

      ctx.font = '500 9.5px "JetBrains Mono Variable", monospace';
      ctx.fillStyle = this.activeTerm === 'logits' ? palette.accent : palette.muted;
      ctx.fillText(`z = ${cand.logit.toFixed(1)}`, rightX0, cy + (compact ? 6.5 : 7.5), labelW - 4);

      // Subtle borderless bar track directly on var(--bg)
      drawRoundedRect(ctx, barX0, cy - barH * 0.5, barMaxW, barH, 4);
      ctx.fillStyle = withAlpha(palette.fg, palette.isDark ? 0.07 : 0.06);
      ctx.fill();

      const rawLinearShare = clamp(cand.logit / 5.6, 0.03, 1);
      const displayShare =
        this.activeStage === 0 ? lerp(rawLinearShare * 0.55, prob, reveal) : prob;
      const fillW = Math.max(3, barMaxW * clamp(displayShare, 0, 1));

      const barColor = cand.isVerifiedTruth
        ? palette.pass
        : cand.isHallucination && (this.activeStage > 0 || reveal > 0.5)
          ? palette.secondary
          : j === 0
            ? palette.accent
            : withAlpha(palette.accent, 0.52);

      drawRoundedRect(ctx, barX0, cy - barH * 0.5, fillW, barH, 4);
      ctx.fillStyle = barColor;
      ctx.fill();

      ctx.font = '600 10.5px "JetBrains Mono Variable", monospace';
      ctx.fillStyle =
        this.activeStage === 0 && !this.hasPredicted ? palette.muted : palette.fg;
      ctx.textAlign = 'right';
      ctx.fillText(
        this.activeStage === 0 && !this.hasPredicted ? '—' : `${(prob * 100).toFixed(1)}%`,
        rightX0 + rightW,
        cy
      );

      if (isRolled && (this.activeStage > 0 || reveal > 0.8)) {
        const pulseAlpha = 0.28 + 0.18 * Math.sin(elapsed * 8);
        drawRoundedRect(ctx, barX0 - 1, cy - barH * 0.5 - 1, barMaxW + 2, barH + 2, 5);
        ctx.strokeStyle = withAlpha(barColor, pulseAlpha);
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawSampleTicker(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    compact: boolean,
    palette: CanvasFrameInfo['palette']
  ): void {
    ctx.save();
    ctx.font = '500 10.5px "Inter Variable", Inter, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const cy = y + h * 0.5;
    ctx.fillText(compact ? 'Sampled:' : 'Sampled next-token rolls:', x, cy);

    ctx.font = '600 10.5px "JetBrains Mono Variable", monospace';
    let cursorX = x + (compact ? 60 : 148);
    for (const item of this.sampleHistory) {
      const label = `"${item.token}"`;
      const chipW = ctx.measureText(label).width + 14;
      if (cursorX + chipW > x + w) break;

      fillStrokePill(
        ctx,
        cursorX,
        cy - 10,
        chipW,
        20,
        5,
        item.hallucinated
          ? withAlpha(palette.secondary, 0.16)
          : withAlpha(palette.pass, 0.14),
        item.hallucinated ? palette.secondary : palette.pass
      );
      ctx.fillStyle = item.hallucinated ? palette.secondary : palette.pass;
      ctx.fillText(label, cursorX + 7, cy);
      cursorX += chipW + 6;
    }
    ctx.restore();
  }
}
