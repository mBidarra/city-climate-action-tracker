/** Figures are annual tonnes of CO₂. A status is never a multiplier. */
export const stageKeys = ["planned", "in progress", "completed"] as const;
export const sectorKeys = [
  "transport",
  "energy",
  "buildings",
  "waste",
  "land use",
] as const;
export type Stage = (typeof stageKeys)[number];
export type Sector = (typeof sectorKeys)[number];
export type Action = {
  title: string;
  sector: Sector;
  annualReduction: number | { low: number; high: number };
  status: Stage;
  startYear: number;
};
export type Target = { baselineEmissions: number; targetYear: number };

function kilograms(tonnes: number) {
  const value = Math.round(tonnes * 1000);
  if (!Number.isSafeInteger(value) || value < 0 || value / 1000 !== tonnes) {
    throw new RangeError(
      "Annual figures must be nonnegative with up to three decimal places.",
    );
  }
  return value;
}
export function countsTowardTarget(startYear: number, targetYear: number) {
  return startYear <= targetYear;
}

// Each end is an arithmetic scenario. The interval has no assigned probability.
export function summarizePlan(target: Target, actions: readonly Action[]) {
  const lower = bound(target, actions, "low");
  const upper = bound(target, actions, "high");
  return {
    ...lower,
    upper,
    hasRange: lower.potential !== upper.potential,
    crossesTarget: !lower.coversTarget && upper.coversTarget,
  };
}
function bound(
  { baselineEmissions, targetYear }: Target,
  actions: readonly Action[],
  end: "low" | "high",
) {
  const baseline = kilograms(baselineEmissions);
  if (!baseline || !Number.isSafeInteger(targetYear))
    throw new RangeError("Invalid city target.");
  const counts: Record<Stage, number> = {
    planned: 0,
    "in progress": 0,
    completed: 0,
  };
  const bySector = new Map<Sector, number>(sectorKeys.map((s) => [s, 0]));
  let sum = 0;
  let eligibleCount = 0;
  let completed = 0;
  for (const a of actions) {
    if (
      !stageKeys.includes(a.status) ||
      !bySector.has(a.sector) ||
      !Number.isSafeInteger(a.startYear)
    ) {
      throw new RangeError("Invalid action.");
    }
    const value = a.annualReduction;
    if (typeof value !== "number" && (!value || !(value.low < value.high)))
      throw new RangeError(
        "A range needs two different amounts in ascending order.",
      );
    const kg = kilograms(typeof value === "number" ? value : value[end]);
    // The public register includes actions outside the target window.
    counts[a.status]++;
    if (!countsTowardTarget(a.startYear, targetYear)) continue;
    sum += kg;
    if (!Number.isSafeInteger(sum))
      throw new RangeError("Annual total exceeds safe precision.");
    eligibleCount++;
    bySector.set(a.sector, bySector.get(a.sector)! + kg);
    if (a.status === "completed") completed += kg;
  }
  return {
    counts,
    eligibleCount,
    potential: sum / 1000,
    completedPotential: completed / 1000,
    covered: Math.min(baseline, sum) / 1000,
    gap: Math.max(0, baseline - sum) / 1000,
    surplus: Math.max(0, sum - baseline) / 1000,
    coverage: Math.min(1, sum / baseline),
    coversTarget: sum >= baseline,
    bySector: sectorKeys.map((sector) => ({
      sector,
      amount: bySector.get(sector)! / 1000,
    })),
    // The register contains neither observed emissions nor completion dates.
    deliveryPace: "unknown" as const,
  };
}
