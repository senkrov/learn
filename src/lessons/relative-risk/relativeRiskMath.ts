/** Relative vs absolute risk: "doubles your risk" only means something once you know the starting risk. */

/** New risk as "1 in N" after multiplying a "1 in oneIn" risk by `times`. */
export function newOneIn(oneIn: number, times: number): number {
  return oneIn / Math.max(1e-9, times);
}

/** Extra cases per `per` people caused by multiplying a "1 in oneIn" risk by `times`. */
export function extraPer(oneIn: number, times: number, per: number): number {
  return (per * (times - 1)) / Math.max(1, oneIn);
}

/** Smallest group (1,000, 10,000, 100,000, …) in which there is at least one extra case. */
export function perGroup(oneIn: number, times: number): number {
  let per = 1000;
  while (extraPer(oneIn, times, per) < 1 && per < 1e9) per *= 10;
  return per;
}

export interface RiskCrowd {
  population: number;
  /** People who would get it anyway. */
  anyway: number;
  /** Extra people who get it because the risk went up. */
  extra: number;
  /** Everyone who gets it at the higher risk. */
  withRisk: number;
  /** People unaffected either way. */
  fine: number;
}

/** Whole-person counts, so every dot in the picture is one person. */
export function riskCrowd(population: number, oneIn: number, times: number): RiskCrowd {
  const anyway = Math.round(population / oneIn);
  const withRisk = Math.min(population, Math.round((population * times) / oneIn));
  return { population, anyway, extra: withRisk - anyway, withRisk, fine: population - withRisk };
}
