# STATUS.md — Learn (`learn.senkrov.com`)

- **Current milestone:** Built the full site shell around the 4 modern courses (**Physics**, **Basic Math**, **Biology**, **AI**) — 12 units / 36 lessons, simplified top bar, XP/levels/gentle streaks/unit badges, Profile & Progress page (`#/profile`), calm footer, ADHD-friendly Focus Mode for lessons, and local-only learner accounts (Cloudflare Worker API + local D1).
- **Live lessons:** 1 (`Physics · Lesson 1.1: Position, Speed, and Acceleration`).
- **Placeholder lessons:** 35 structured template previews across all 4 courses (with Focus Mode and honest "Mark as previewed" tracking), ready to author one by one via `npm run new-lesson`.
- **Accounts & sync:** Implemented locally with `worker/index.ts`, `worker/api.ts`, `worker/crypto.ts`, and `migrations/0001_init.sql`. Verified end to end against local D1 via `wrangler dev --local` on `http://127.0.0.1:8788`. Guest mode remains the default and static-only `npm run dev` on `http://127.0.0.1:5173` continues working seamlessly.
- **Remote Cloudflare steps still needed before going live:**
  1. Run `npx wrangler d1 create learn-db` and update `database_id` in `wrangler.jsonc`.
  2. Run `npx wrangler d1 migrations apply learn-db --remote`.
  3. Update CI/deploy workflow (if using GitHub Actions) to apply D1 migrations before `wrangler deploy`.
- **Next steps:** Author additional live interactive lessons across Physics, Basic Math, Biology, and AI; optionally add Google Sign-In or email magic links on top of `auth_identities`.
