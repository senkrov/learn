> **Global Standards:** Inherits account-wide rules from https://raw.githubusercontent.com/senkrov/.github/master/AGENTS.md

# AGENTS.md — Learn (`learn.senkrov.com`)

## Project Vision
**Learn** (`https://learn.senkrov.com`, `senkrov/learn`, `v0.1.0`) is modern interactive education built for today’s world and the future — calm borderless aesthetic (`#121210` dark default / `#FAF8F4` warm-paper light), plain everyday language, live simulations, and mastery checks.

Four exact courses (`src/data/curriculum.ts`), 3 units × 3 lessons each (36 lessons total):
1. **Physics (`physics`)** — First-principles thinking & real-world decisions (Lesson 1.1 is live).
2. **Basic Math (`math`)** — Practical everyday math brush-up.
3. **Biology (`biology`)** — How living systems and your own body work.
4. **AI (`ai`)** — How modern AI works and how to use it well.

## Lesson Standard
Read **[COURSE_DESIGN.md](./COURSE_DESIGN.md)** before creating or modifying any lesson or kit module.
- **Plain language first:** Never introduce unexplained symbols, equations, or notation (`x(t)`, `v₀`, `Δx`, etc.). Explain in everyday, relatable terms or skip the notation entirely. Tie every idea to real life and decisions.
- **Template structure:** `<LessonObjectives>`, `<Section>`, `<KeyIdea>`, `<InteractiveLab>`, `<WorkedExample>`, and >= 2 mastery checks (`<CheckQuestion>` / `<NumericCheck>`).
- **Unmistakable interactivity:** Use consistent `.learn-btn-primary` / `.learn-btn-secondary` buttons, `<ControlSlider>`, bordered controls, icons, hover/focus states, and inline hints. Keep static text and readouts clearly non-clickable.
- **No repeated copy:** Never repeat the same sentence or phrase in two places on a page.

## Architecture
- **Stack:** React 19 + Tailwind CSS v4 + MDX (`@mdx-js/rollup`) + locally bundled variable WOFF2 fonts + Vitest. Zero external CDN requests.
- **Routes (`src/lib/router.ts`):** Home (`#/`), Course page with Unit Map (`#/course/<courseId>`), Lesson page (`#/lesson/<slug>`), About page (`#/about`).
- **Live vs. Placeholder lessons:** Live lessons live in `src/lessons/<labId>/` (`<prefix>Math.ts`, `model.ts`, `figures.tsx`, `lesson.mdx`) and are scaffolded with `npm run new-lesson -- <lab-id> <prefix> "<Title>" <courseId>`. Placeholder lessons (`status: 'placeholder'`) render automatically via `src/kit/PlaceholderLesson.tsx` in the exact Lesson 1.1 template structure.
- **Persistence & Deployment:** Client-side static bundle (`dist/`) deployed to Cloudflare Workers Static Assets (`learn.senkrov.com`); local progress stored under `learn:progress:v1`.

## Verification & Hygiene
- Run `npx tsc --noEmit`, `npm test`, and `npm run build` before finishing changes.
- Keep `.nsx/`, `.tmp/`, `audit/`, `dist/`, `node_modules/`, and `.wrangler/` untracked.
