# COURSE_DESIGN.md — Learn Course & Lesson Standard

**Learn** (`https://learn.senkrov.com`) teaches real subjects from first principles for curious adults and sharp young learners. Khan Academy is our north star for serious, well-structured mastery learning — paired with Learn's own calm editorial aesthetic and live, synchronized interactive labs.

---

## 1. Course > Unit > Lesson Hierarchy

Every lesson lives inside a real course and unit (`src/data/curriculum.ts`):

- **Course** — e.g. *Physics from First Principles* (`physics-first-principles`).
- **Unit** — e.g. *Unit 1: Motion & Change* (`motion-and-change`), with a clear guiding question.
- **Lesson** — e.g. *Lesson 1.1: Position, Velocity, and Acceleration* (`lab-motion-first-principles`, `format: 'course'`).

The learner should always see where they are (`Course · Unit · Lesson · Estimated time`), what they will learn, and why it matters.

---

## 2. Pedagogical Arc of a Course Lesson

Replace thin, 120-word puzzles with genuine, structured teaching (typically 8–12 minutes, 300–2,500 words of crisp prose):

1. **`<LessonObjectives>`** — 2–4 concrete, measurable learning objectives + prerequisites.
2. **First-Principles Concept Build (`<Section>` + `<KeyIdea>`)** — Start from the simplest physical or logical question, define every term precisely with units and signs, and explain *why* before showing formulas.
3. **Interactive Lab (`<InteractiveLab>`)** — A live, synchronized simulation or multi-representation workbench (e.g. a physical track locked frame-for-frame to live graphs and vectors). Pair it with 2–3 guided micro-experiments so the learner knows *what to test and observe*.
4. **Misconceptions & Derivation (`<WorkedExample>`)** — Explicitly confront the 1–2 mental traps that fool most learners, then derive the core equation from geometry or first principles and walk through a concrete worked example step by step.
5. **Mastery Checks (`<CheckQuestion>` & `<NumericCheck>`)** — At least 2 conceptual/quantitative practice checks with instant feedback, targeted wrong-answer hints, and worked explanations wired into `progressContext`.
6. **Spaced Retrieval (`model.ts` `recall`)** — At least 2 parameterized recall prompts generated from the same pure math module so learners retain the skill over time.

---

## 3. Unmistakable Interactivity Contract

A learner must know **at a glance** what is interactive and what is static reading text.

- **Interactive elements MUST look interactive:**
  - Tactile bordered surfaces (`--surface`, `--border-strong`), accent fills or rings, explicit affordance icons (`Play`, `SlidersHorizontal`, `MoveHorizontal`, `RotateCcw`), `cursor-pointer` / `cursor-ew-resize` / `cursor-grab`, hover highlights, and visible keyboard focus rings (`learn-focus`).
  - Every `<InteractiveLab>` carries an **Interactive** badge and a short inline affordance hint (e.g. *"Pick a scenario, press Play, or drag any graph"*).
  - Use `<ControlSlider>`, scenario preset buttons, Play/Pause buttons, upgraded `<Scrub>` pills (with horizontal-drag icon), and upgraded `<Handle>` knobs.
- **Non-interactive elements MUST NOT look clickable:**
  - Prose, `<LessonObjectives>`, `<KeyIdea>`, `<WorkedExample>`, live readouts (`<V>`, `<N>`), and upcoming course roadmap items use calm editorial typography, left accent bars, or quiet muted text — never button borders, hover highlights, or pointer cursors.
- **Math typography:** MDX does not run KaTeX. Use clean Unicode mathematical notation (`v₀`, `½at²`, `Δx / Δt`, `m/s²`, `−`) rather than raw `$...$` LaTeX delimiters.

---

## 4. Lesson Folder Contract & Guardrails

Each lesson lives in `src/lessons/<labId>/`:
- `<topic>Math.ts` — pure TypeScript math, unit-tested in `src/__tests__/<topic>Math.test.ts`.
- `model.ts` — `defineModel({ spec, params, derive, recall })` + presets/constants.
- `figures.tsx` — interactive lab(s) built from kit primitives and SVG.
- `lesson.mdx` — structured course lesson using kit primitives (`LessonObjectives`, `Section`, `KeyIdea`, `InteractiveLab`, `WorkedExample`, `CheckQuestion`, `NumericCheck`).

Enforced by Vitest (`src/__tests__/lessonContent.test.ts` and `src/__tests__/lessonSimplicity.test.ts`):
- Valid `Course > Unit > Lesson` wiring and `learningObjectives`.
- Presence of objectives, interactive lab, worked example/key idea, and >= 2 checks matching `curriculum.ts` checkpoint IDs.
- Substantive prose (300–2,500 words) and no raw `$...$` LaTeX syntax.
- Working `model.ts` (`spec`, `derive()`, >= 2 `recall` prompts).

*(The 12 earlier two-minute everyday-decision lessons remain archived under `format: 'legacy'` and retain their original micro-lesson guardrails.)*
