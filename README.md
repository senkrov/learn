# Learn (`learn.senkrov.com`)

Two-minute lessons for everyday decisions. Each lesson is one idea in five steps: a real situation, your guess, a picture that shows why, a rule of thumb, and a calculator for your own numbers.

## Lessons

| Health | Money | Time | AI |
|---|---|---|---|
| A positive test isn’t a diagnosis | Small fees, big losses | Why “almost full” means long waits | Why AI gives different answers each time |
| Why doctors test twice | How fast money doubles | Count the line, know your wait | Why long AI answers go wrong |
| “Doubles your risk” — from what? | Why starting early wins | Why the other line always moves faster | Why AI makes things up |

## How a Lesson Is Built

`src/lessons/<labId>/`:
- `<name>Math.ts` — pure math, unit-tested.
- `model.ts` — learning spec (objective + misconception), the one control, `derive`, recall prompts, and `tryIt`.
- `figures.tsx` — one picture built from kit primitives (`DotGrid`, `Bars`, `Plot`).
- `lesson.mdx` — `<Situation>`, `<Guess>`, `<SeeIt>`, `<Rule>`, `<TryIt>`.

Lessons are discovered automatically by `src/lessons/registry.ts`; the catalog and categories live in `src/data/curriculum.ts`.

```bash
npm run new-lesson -- my-lesson ml "My title" money   # scaffold + prints the curriculum line
npm test                                               # guardrails: five slots, ≤120 words, ≤1 control,
                                                       # grade ≤8, no jargon, no hand-typed numbers
```

Progress, calibration records, and spaced-review cards are stored locally (`learn:progress:v1`); due reviews appear on the home page. Fonts are bundled locally (zero external requests).

## Local Development & Verification

```bash
npm ci
npm run dev                      # Local dev server on 127.0.0.1:5173
npx tsc --noEmit                 # Strict TypeScript check
npm test                         # Vitest (math, lesson guardrails, review scheduling, persistence)
npm run build                    # Production static bundle -> dist/
```
