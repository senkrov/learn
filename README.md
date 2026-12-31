# Learn (`learn.senkrov.com`)

Modern interactive education built for today’s rapidly changing world and the future — calm, borderless, plain-language lessons with interactive simulations, Experience Points, ADHD-friendly Focus Mode, and optional account sync.

## Courses

Four core subjects, each structured into **3 units × 3 lessons (36 lessons total)**:

| Course | Focus |
|---|---|
| **Physics** | First-principles thinking & telling good decisions from bad ones *(Lesson 1.1 live)* |
| **Basic Math** | Practical everyday math brush-up — percentages, growth, estimation, odds |
| **Biology** | How living systems and your own body work — cells, metabolism, sleep, immunity, DNA |
| **AI** | How modern AI works under the hood and how to use it well every day |

## Key Features

- **Experience Points (XP), Levels, Streaks & Badges (`src/lib/xp.ts`):**
  - Live lesson steps award **+10 XP**, check questions award **+15 XP** (**+5 XP** bonus on first try), and completing a live lesson awards **+40 XP**.
  - Placeholder lessons offer an honest **Mark as previewed** toggle (0 XP).
  - Gentle daily streak: no guilt copy, and missing a day never loses XP or badges.
  - Data-driven starter milestone badges and 12 unit-end mastery badges.
- **Profile & Progress (`#/profile`):** Level and XP progress bar, streak, earned & locked badges, per-course progress, "Continue where you left off", Focus Mode preference, local learner profiles + JSON backup/restore, and optional account sign-in.
- **Focus Mode (`src/kit/focusMode.tsx`):** On by default for new learners (toggleable in any lesson and on `#/profile`). Displays one section/step at a time with a step counter and a single **Next** button; worked-example walkthroughs collapse behind **Show more**.
- **Optional Learner Accounts (`worker/`, `migrations/0001_init.sql`):**
  - Guest mode is always the default (progress saved in `localStorage`).
  - Email + password accounts backed by Cloudflare D1 using WebCrypto PBKDF2-SHA256 (100,000 iterations) and `httpOnly` session cookies.
  - Local guest progress automatically merges (union/max) into the account on sign-up or sign-in.
  - `auth_identities` table is pre-structured for adding Google Sign-In or email magic links later.

## Adding a Live Lesson

1. Scaffold the lesson folder and math test:
   ```bash
   npm run new-lesson -- <lab-id> <prefix> "<Title>" <physics|math|biology|ai>
   ```
2. Flip its entry in `src/data/curriculum.ts` from `status: 'placeholder'` to `status: 'live'`, set `labId`, and wire its checkpoint IDs.

## Local Development & Verification

### Static frontend only (guest mode)
```bash
npm ci
npm run dev          # Vite dev server on http://127.0.0.1:5173
```

### Full-stack local dev (frontend + Worker API + local D1)
```bash
npm run dev:full     # Builds dist/, runs local D1 migrations, starts wrangler dev on http://127.0.0.1:8788
```
Or run migrations / Worker separately:
```bash
npm run db:migrate:local
npm run worker:dev
```

### Checks & tests
```bash
npx tsc --noEmit     # Strict TypeScript check (src + worker)
npm test             # Vitest (XP math, Worker auth/progress API, catalog guardrails, persistence, theme)
npm run build        # Production static bundle -> dist/
```

## Production Deployment & Optional Auth Integrations

Production deploys automatically from `master` via `.github/workflows/deploy.yml`, which runs typecheck, tests, build, remote D1 migrations (`wrangler d1 migrations apply learn-db --remote`), and `wrangler deploy`.

### Transactional Email (Cloudflare Email Service)
Account emails (email verification, password reset, and a "your password was changed" notice) are sent through Cloudflare Email Service from "Learn <accounts@senkrov.com>", with Reply-To support@senkrov.com. The apex domain senkrov.com is onboarded for **sending only**. Its sending records live on cf-bounce.senkrov.com and cf-bounce._domainkey.senkrov.com. Do **not** enable Cloudflare Email Routing on the apex: that would replace the Google MX records that deliver nev@senkrov.com.

Configuration lives in wrangler.jsonc:

    "send_email": [{ "name": "EMAIL", "allowed_sender_addresses": ["accounts@senkrov.com"] }],
    "vars": { "EMAIL_FROM": "Learn <accounts@senkrov.com>", "EMAIL_REPLY_TO": "support@senkrov.com" }

Without the binding, links are printed to the console in local dev, and on production the email features stay hidden.

#### Reading the email log
Every send attempt is recorded in the D1 table email_log (migration 0003_email_log.sql): time, kind (email_verify, password_reset, password_changed), recipient, subject, status (sent/failed), mode, provider message id, and error. There is no public endpoint for it. Read it with Wrangler:

    npx wrangler d1 execute learn-db --remote --command "SELECT created_at, kind, to_email, subject, status, mode, error FROM email_log ORDER BY created_at DESC LIMIT 50"

### Enabling Google Sign-In
The "Continue with Google" button stays hidden until credentials are configured:
1. In Google Cloud Console (**APIs & Services → Credentials → Create Credentials → OAuth client ID → Web application**), add Authorized redirect URI: `https://learn.senkrov.com/api/auth/google/callback`.
2. Set Worker secrets:
   ```bash
   npx wrangler secret put GOOGLE_CLIENT_ID
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   ```
