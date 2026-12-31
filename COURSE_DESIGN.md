# COURSE_DESIGN.md — Learn Course & Lesson Standard

**Learn** (`https://learn.senkrov.com`) is modern interactive education built for today’s rapidly changing world and the future — not recycled past textbooks.

---

## 1. Exactly Four Core Courses

Every lesson lives inside one of four modern subjects (`src/data/curriculum.ts`):

1. **Physics (`physics`)** — First-principles thinking and telling a good decision from a bad one (motion, energy, physical limits, scale, feedback loops).
2. **Basic Math (`math`)** — A practical brush-up on the everyday math that actually matters (percentages, proportions, estimation, compounding, averages, odds).
3. **Biology (`biology`)** — How living systems and your own body actually work (cells, metabolism, sleep, immunity, microbiome, DNA, evolution).
4. **AI (`ai`)** — How modern AI actually works under the hood, where it breaks, and how to use it well every day.

Each course has **3 units × 3 lessons (9 lessons per course, 36 total)**.

---

## 2. Plain-Language First-Principles Standard

- **Write in plain everyday English.** Imagine explaining the idea to a sharp friend over coffee, not quoting a 1970s textbook.
- **Never drop unexplained symbols or equations.** Do not throw `x(t)`, `v₀`, `Δx`, or `½at²` at the reader cold. Explain the physical or practical idea in everyday words first — and if a symbol isn't needed, skip it completely.
- **Tie every concept to real life and real decisions** (stopping distances, bills, sleep, spotting bad claims, using AI well).
- **Avoid repeating the same phrase** in two places on the same page.

---

## 3. Lesson Template Structure

Every lesson follows the same clear, predictable rhythm:

1. **`<LessonObjectives>`** — 2–4 plain-language learning goals + prerequisites.
2. **Core Idea (`<Section>` + `<KeyIdea>`)** — Build the concept from everyday intuition first.
3. **Interactive Lab (`<InteractiveLab>`)** — A live simulation or sandbox with plain-English labels, scenario presets, and 2–3 quick experiments to try.
4. **Real-World Example (`<WorkedExample>`)** — Walk step by step through an actual decision or scenario.
5. **Mastery Checks (`<CheckQuestion>` & `<NumericCheck>`)** — At least 2 practice checks with immediate feedback and clear explanations wired into `progressContext`.
6. **Spaced Retrieval (`model.ts` `recall`)** — At least 2 parameterized recall prompts generated from the lesson's pure math module.

---

## 4. Unmistakable Interactivity Contract

- **Interactive controls MUST look interactive:** unified `.learn-btn-primary` / `.learn-btn-secondary` buttons, bordered tactile sliders (`<ControlSlider>`), explicit icons, hover highlights, pointer/grab cursors, and visible focus rings (`learn-focus`).
- **Non-interactive content MUST NOT look clickable:** prose, objectives, `<KeyIdea>`, `<WorkedExample>`, and static readouts stay calm and editorial.
- **No raw LaTeX `$...$`:** MDX does not run KaTeX; use plain words and clean Unicode typography.
