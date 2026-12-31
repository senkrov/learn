> **Global Standards:** Inherits account-wide rules from https://raw.githubusercontent.com/senkrov/.github/master/AGENTS.md

# AGENTS.md — Learn (`learn.senkrov.com`)

## Project Vision
**Learn** (`https://learn.senkrov.com`, `senkrov/learn`, `v0.1.0`) is modern interactive education built for today’s world and the future — calm borderless aesthetic (`#121210` dark default / `#FAF8F4` warm-paper light), plain everyday language, live simulations, and mastery checks. Designed to stay calm and ADHD-friendly without visual overload or unexplained jargon.

Four exact courses (`src/data/curriculum.ts`), 3 units × 3 lessons each (36 lessons total):
1. **Physics (`physics`)** — First-principles thinking & real-world decisions (Lesson 1.1 is live).
2. **Basic Math (`math`)** — Practical everyday math brush-up.
3. **Biology (`biology`)** — How living systems and your own body work.
4. **AI (`ai`)** — How modern AI works and how to use it well.

## Lesson Standard
Read **[COURSE_DESIGN.md](./COURSE_DESIGN.md)** before creating or modifying any lesson or kit module.
- **Plain language first:** Never introduce unexplained symbols, equations, or notation (`x(t)`, `v₀`, `Δx`, etc.). Explain in everyday, relatable terms or skip the notation entirely. Tie every idea to real life and decisions.
- **Template structure:** `<LessonObjectives>`, `<Section>`, `<KeyIdea>`, `<InteractiveLab>`, `<WorkedExample>`, and >= 2 mastery checks (`<CheckQuestion>` / `<NumericCheck>`).
- **Focus Mode (`src/kit/focusMode.tsx`):** On by default for new learners (`focusMode: true`), toggleable inside every lesson and on `#/profile`. Shows one section/checkpoint at a time with a step indicator and one primary `Next` button; extra detail (e.g. `<WorkedExample>` walkthroughs or `<CollapsibleDetail>`) stays collapsed behind `Show more`.
- **Unmistakable interactivity:** Use consistent `.learn-btn-primary` / `.learn-btn-secondary` buttons, `<ControlSlider>`, bordered controls, icons, hover/focus states, and inline hints. Keep static text and readouts clearly non-clickable.
- **Explain it another way:** Wrap each explanatory section in `<Explain>` with pre-written `<Standard>`, `<Simpler>`, and `<GameWorld>` variants (plus optional `<RealLife>`). Keep labs, checks, and worked examples outside it. See COURSE_DESIGN.md section 5.
- **Animated explanation visuals:** Give each explanation variant its own progressing SVG animation via `<Visual>` inside the variant, built with `<Animated beats>`. Beats follow the text in order, numbers stay physically consistent, and reduced motion shows still beats. See COURSE_DESIGN.md section 6.
- **No repeated copy:** Never repeat the same sentence or phrase in two places on a page.

## Architecture
- **Stack:** React 19 + Tailwind CSS v4 + MDX (`@mdx-js/rollup`) + locally bundled variable WOFF2 fonts + Vitest + Cloudflare Workers Static Assets & D1 (`worker/`, `migrations/`). Zero external CDN requests.
- **Routes (`src/lib/router.ts`):** Home (`#/`), Course page with Unit Map (`#/course/<courseId>`), Lesson page (`#/lesson/<slug>`), About (`#/about`), Privacy (/privacy or #/privacy), Terms (/terms or #/terms; both legal pages are prerendered at build time), Profile & Progress (`#/profile`), Email Verification (`#/verify-email?token=...`), and Password Reset (`#/reset-password?token=...`).
- **XP, Levels, Streaks & Badges (`src/lib/xp.ts`, `src/lib/progressStore.ts`):** Pure, tested XP math. Live lesson steps award `+10 XP`, check questions award `+15 XP` (`+5 XP` first-try bonus), and completing a live lesson awards `+40 XP`. Placeholder lessons support an honest "Mark as previewed" toggle with `0 XP`. Gentle daily streak never loses XP when a day is missed.
- **Learner Accounts (`worker/index.ts`, `worker/api.ts`, `worker/crypto.ts`, `worker/email.ts`, `worker/rateLimit.ts`, `migrations/0001_init.sql`, `migrations/0002_auth_hardening.sql`, `src/lib/authContext.tsx`):** Guest mode is the default (`learn:progress:v1` in `localStorage`). Optional email + password accounts use WebCrypto PBKDF2-SHA256 (100k iterations, per-user random salt), `httpOnly; SameSite=Lax` session cookies (SHA-256 hashed in D1), D1-backed IP/email rate limiting, single-use hashed email-verification and password-reset tokens (invalidating all prior sessions), Cloudflare Email Service (`send_email` binding) with graceful degradation when unconfigured, optional Google OIDC + PKCE sign-in (enabled when `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` secrets are set), and profile account settings (change password, sign out everywhere, delete account). Signing in or creating an account merges local progress into D1 via union/max (`mergeLearnerProgress`). Static-only `npm run dev` gracefully stays in guest mode when `/api/*` is unavailable.
- **Live vs. Placeholder lessons:** Live lessons live in `src/lessons/<labId>/` (`<prefix>Math.ts`, `model.ts`, `figures.tsx`, `lesson.mdx`) and are scaffolded with `npm run new-lesson -- <lab-id> <prefix> "<Title>" <courseId>`. Placeholder lessons (`status: 'placeholder'`) render automatically via `src/kit/PlaceholderLesson.tsx`.

## Verification & Hygiene
- Run `npx tsc --noEmit`, `npm test`, and `npm run build` before finishing changes.
- Local full-stack dev: `npm run dev:full` (builds `dist/`, applies local D1 migrations, runs `wrangler dev --local` on `http://127.0.0.1:8788`).
- Keep `.nsx/`, `.tmp/`, `audit/`, `dist/`, `node_modules/`, and `.wrangler/` untracked.
