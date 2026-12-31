> **Global Standards:** Inherits account-wide rules from https://raw.githubusercontent.com/senkrov/.github/master/AGENTS.md

# AGENTS.md — Learn (`learn.senkrov.com`)

## Project Vision
**Learn** (`https://learn.senkrov.com`, `senkrov/learn`, `v0.1.0`) is a modern, interactive learning site for curious adults and sharp young learners — combining Khan Academy's structured **Course > Unit > Lesson** mastery model with Learn's calm editorial aesthetic (`#121210` dark default / `#FAF8F4` warm-paper light) and synchronized interactive simulations.

- **Featured Course:** **Physics from First Principles** (`src/data/curriculum.ts`) — starting with *Unit 1: Motion & Change* -> *Lesson 1.1: Position, Velocity, and Acceleration* (`src/lessons/motion-first-principles/`), which serves as the exemplar template for all future lessons.
- **Archived Legacy Lessons:** Twelve earlier two-minute everyday-decision lessons (Health, Money, Time, AI) remain preserved under `format: 'legacy'` in a collapsible archive on the home page.

## Course Lesson Standard
Read **[COURSE_DESIGN.md](./COURSE_DESIGN.md)** before creating or modifying any lesson or kit module.
- **Course > Unit > Lesson:** Every new lesson sets `format: 'course'`, belongs to a `courseId` and `unitId` in `COURSES`, and declares `learningObjectives`.
- **Teach properly:** Include `<LessonObjectives>`, structured `<Section>`s, `<KeyIdea>` callouts, at least one `<InteractiveLab>`, a `<WorkedExample>`, and at least 2 mastery checks (`<CheckQuestion>` / `<NumericCheck>`) wired to `curriculum.ts` checkpoint IDs.
- **Unmistakable interactivity:** Interactive controls (`<ControlSlider>`, `<InteractiveLab>` controls, `<Scrub>`, `<Toggle>`, `<Handle>`, check choices) must look obviously interactive with consistent borders, icons, hover/focus states, and inline hints. Static text, readouts, and upcoming roadmap items must never look clickable.
- **Unicode math:** Use clean Unicode math (`v₀`, `½at²`, `Δx / Δt`, `m/s²`) — never raw `$...$` LaTeX (MDX does not run KaTeX).

## Architecture
- **Approved Stack Exception:** React 19 + Tailwind CSS v4 + MDX (`@mdx-js/rollup`) + locally bundled variable WOFF2 typography (`@fontsource-variable/newsreader`, `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`), with pure TypeScript math tested via Vitest. Zero external CDN requests.
- **A lesson is a folder** `src/lessons/<labId>/` discovered automatically by `src/lessons/registry.ts`: `<topic>Math.ts` (pure, unit-tested), `model.ts` (`defineModel({ spec, params, derive, recall })`), `figures.tsx`, `lesson.mdx`.
- **Kit (`src/kit/`):** `LessonPage.tsx`, `course.tsx` (`LessonObjectives`, `Section`, `KeyIdea`, `WorkedExample`, `InteractiveLab`, `ControlSlider`, `CheckQuestion`, `NumericCheck`), `store.ts`, `prose.tsx` (`V`, `N`, `Scrub`, `Toggle`), `pedagogy.tsx`, `runtime.ts`, and SVG `figures/`.
- **Static Cloudflare Workers Deployment & Local Persistence:**
  - Pure client-side static bundle (`dist/`) deployed as Cloudflare Workers Static Assets (`wrangler.jsonc`, `"name": "learn"`, custom domain `"learn.senkrov.com"`, `"workers_dev": false`).
  - Multi-learner `UserProgressStoreV2` stored locally under `learn:progress:v1` (`src/lib/progressStore.ts`) with Leitner `review` cards (`src/lib/review.ts`) and `@media print` summary (`src/components/layout/MasterySummarySheet.tsx`).

## Verification & Hygiene
- Run `npx tsc --noEmit`, `npm test`, and `npm run build` before finishing changes.
- Keep `.nsx/`, `.tmp/`, `audit/`, `dist/`, `node_modules/`, and `.wrangler/` untracked.
