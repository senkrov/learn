/**
 * A chatbot gives every possible next word a score, turns the scores into
 * chances, and rolls weighted dice to pick one.
 * "Temperature" divides the scores first: low = the top pick almost always
 * wins; high = runners-up and wild ideas win more often.
 */

export interface WordScore {
  word: string;
  score: number;
}

/** Scores for the next word after "Tonight let's cook". */
export const DINNER: readonly WordScore[] = [
  { word: 'pasta', score: 5 },
  { word: 'tacos', score: 3.6 },
  { word: 'soup', score: 3.2 },
  { word: 'salad', score: 2.6 },
  { word: 'fondue', score: 1 },
];

/** Turns scores into chances (0–100) at a given temperature. */
export function softmax(scores: readonly number[], temperature: number): number[] {
  const top = Math.max(...scores);
  if (temperature <= 0.05) {
    const best = scores.indexOf(top);
    return scores.map((_, i) => (i === best ? 100 : 0));
  }
  const w = scores.map((s) => Math.exp((s - top) / temperature));
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map((x) => (100 * x) / sum);
}

/** Chances (0–100) for each word in a list at a given temperature. */
export function wordChances(words: readonly WordScore[], temperature: number): { word: string; pct: number }[] {
  const pct = softmax(
    words.map((w) => w.score),
    temperature
  );
  return words.map((w, i) => ({ word: w.word, pct: pct[i] }));
}

/** Chance (0–100) that a word with `pct` chance is picked every one of `times` asks. */
export function sameEveryTime(pct: number, times: number): number {
  return 100 * Math.pow(Math.max(0, Math.min(100, pct)) / 100, Math.max(0, times));
}

/** Expected number of different words seen across `times` asks. */
export function expectedDifferent(chancesPct: readonly number[], times: number): number {
  return chancesPct.reduce((a, pct) => a + (1 - Math.pow(1 - pct / 100, times)), 0);
}

export interface Dial {
  words: { word: string; pct: number }[];
  /** Chance of the top pick ("pasta"). */
  topPct: number;
  /** Chance the top pick comes up every time in `asks` asks. */
  allSamePct: number;
  /** Expected different picks across `asks` asks. */
  different: number;
}

export function dial(temperature: number, asks: number, words: readonly WordScore[] = DINNER): Dial {
  const ws = wordChances(words, temperature);
  const topPct = ws[0].pct;
  return {
    words: ws,
    topPct,
    allSamePct: sameEveryTime(topPct, asks),
    different: expectedDifferent(
      ws.map((w) => w.pct),
      asks
    ),
  };
}
