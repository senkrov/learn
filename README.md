# Learn (`learn.senkrov.com`)

Modern interactive education built for today’s rapidly changing world and the future.

## Courses

Four core subjects, each structured into **3 units × 3 lessons (36 lessons total)**:

| Course | Focus |
|---|---|
| **Physics** | First-principles thinking & telling good decisions from bad ones *(Lesson 1.1 live)* |
| **Basic Math** | Practical everyday math brush-up — percentages, growth, estimation, odds |
| **Biology** | How living systems and your own body work — cells, metabolism, sleep, immunity, DNA |
| **AI** | How modern AI works under the hood and how to use it well every day |

## Adding a Live Lesson

1. Scaffold the lesson folder and math test:
   ```bash
   npm run new-lesson -- <lab-id> <prefix> "<Title>" <physics|math|biology|ai>
   ```
2. Flip its entry in `src/data/curriculum.ts` from `status: 'placeholder'` to `status: 'live'`, set `labId`, and wire its checkpoint IDs.

## Local Development & Verification

```bash
npm ci
npm run dev          # Local dev server on http://127.0.0.1:5173
npx tsc --noEmit     # Strict TypeScript check
npm test             # Vitest (math, catalog & lesson guardrails, persistence, theme)
npm run build        # Production static bundle -> dist/
```
