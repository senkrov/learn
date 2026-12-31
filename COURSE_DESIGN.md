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

---

## 5. Explain It Another Way (`<Explain>`)

Every **explanatory** section should offer the same idea in more than one way, using pre-written variants in the lesson source (never generated at runtime):

```mdx
<Explain>
<Standard>

The original explanation.

</Standard>
<Simpler>

The same idea in shorter, plainer words — for a curious 10-year-old, never babyish.

</Simpler>
<GameWorld>

The same idea told through a video game example: a character's position on a map, movement speed, sprinting, jumping.

</GameWorld>
<RealLife>

Optional: the same idea through a different everyday situation, only when it adds something.

</RealLife>
</Explain>
```

- Write **Standard**, **Simpler**, and **Game world** for each explanatory section. Add **Real life** only when it fits well.
- Options without a written variant are hidden automatically; with only one variant, no switcher appears.
- Keep interactive labs, check questions, and `<WorkedExample>` **outside** `<Explain>` so switching never resets them.
- Every variant follows the plain-language rule: no unexplained symbols or notation.
- The learner's chosen style is saved in their profile and used by default across lessons; each section can still be switched on its own. Switching never affects XP or step progress.

---

## 6. Animated Visuals for Explanations (`<Animated>` + `<Visual>`)

Each explanatory variant can carry its own **progressing animation** that illustrates exactly what that variant's text says, using the same objects, numbers, and story beats.

```mdx
<GameWorld>
<Visual><Section1Visual variant="game" /></Visual>

Think of a character in a side-scrolling video game…

</GameWorld>
```

- **Placement:** the visual sits between the "Explain it" switcher and the variant's text. Switching variants swaps the visual and restarts it from its first beat. A `visual` prop on the variant works too.
- **Beats:** `<Animated beats={[{ caption, durationMs }, ...]} label="...">` plays beats in the order of the text. Match the number of beats and their length to how much the step explains: a short idea gets a short animation, a multi-part idea gets more beats.
- **Scenes:** the child SVG reads `useAnimatedFrame()` → `{ beat, beatCount, progress, reducedMotion }`. Use `phase()` to split one beat into ordered moments and `motionAt()` so positions and speeds stay physically consistent with the text.
- **Playback:** autoplays once when it scrolls into view, then rests on the final frame. Controls are calm: play/pause, replay, and clickable beat dots. With `prefers-reduced-motion`, beats show as still frames stepped through with the dots.
- **Style:** SVG only, course accent colours, works in dark and light themes, responsive on mobile, no flashing.
- Keep interactive labs outside `<Explain>`, as before. If a lab also serves as the section's only animated visual, put that single lab in `<SharedLab>` as a direct child of `<Explain>` (not inside one variant). It appears below the switcher and keeps its state when the learner switches styles.

