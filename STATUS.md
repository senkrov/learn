# STATUS — Learn (`learn.senkrov.com`)

_Last updated: 2026-12-30_

## Goal
Simple, usable two-minute lessons for everyday decisions in four plain categories.

## Current Status
- **12 lessons across 4 categories (Health, Money, Time, AI), 3 each.** Every lesson follows five plain slots (`Situation` → `Guess` → `SeeIt` → `Rule` → `TryIt`) grounded in everyday real-life scenarios: routine health screens, home vs. lab retests, health headlines, retirement advisor fees, mental doubling of savings or debt, monthly paycheck savings, walk-in clinic waits, lunch-break lines, grocery lines and highway lanes, dinner brainstorming with AI, weekend AI trip plans, and store return policies without a receipt.
- **Cleaned-up architecture:** deleted unused canvas simulation engine files (`LiveCanvasStage`, `useCanvasLoop`, `themeTokens`, `engine/index`, `FlowLane`), dead kit props/hooks (`Term`, `FigureActiveContext`, `legend`), and legacy multi-step curriculum/progress store baggage (`LessonStep`, `lessonStepState`, duplicate domain title fields), and aligned accent CSS tokens with category names (`--accent-health`, `--accent-money`, `--accent-time`, `--accent-ai`).
- **Guardrails enforced in tests:** five slots in order, ≤120 words of prose, ≤1 control, Flesch–Kincaid grade ≤8, zero banned jargon, zero hand-typed digits in prose, learning spec + working spaced-retrieval prompts, and dedicated math tests per lesson.

## Verification
- `npx tsc --noEmit`: 0 errors.
- `npm test`: all 18 Vitest suites passing.
- `npm run build`: clean production bundle in `dist/`.

## Next Step
Review locally and in `git diff` (nothing is staged or committed).
