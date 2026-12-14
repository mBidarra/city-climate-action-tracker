import { summarizePlan, type Action, type Target } from "./coverage";

// These are scenario values in tonnes per year. No emissions inventory is inferred.
export type ScenarioOptions = {
  firstYear: number;
  scope: "all" | "started";
};
export type AnnualPoint = {
  year: number;
  low: number;
  high: number;
  reference: number;
  count: number;
  planned: number;
};

export function projectEmissions(
  target: Target,
  records: readonly Action[],
  { firstYear, scope }: ScenarioOptions,
) {
  const { targetYear, baselineEmissions } = target;
  if (
    !Number.isInteger(firstYear) ||
    firstYear < 1900 ||
    !Number.isInteger(targetYear) ||
    targetYear > 2200 ||
    targetYear <= firstYear ||
    !["all", "started"].includes(scope)
  )
    throw new RangeError(
      "Choose a target year after the first scenario year and a valid scope.",
    );
  // Reuse validation and precision rules for the public report, including excluded records.
  const totals = summarizePlan(target, records);
  const starts = new Map<number, Action[]>();
  let overdue = 0;
  for (const a of records) {
    if (a.status === "planned" && a.startYear < firstYear) overdue++;
    if (
      a.startYear > targetYear ||
      (scope === "started" && a.status === "planned")
    )
      continue;
    const firstEffect = Math.max(firstYear, a.startYear);
    if (!starts.has(firstEffect)) starts.set(firstEffect, []);
    starts.get(firstEffect)!.push(a);
  }
  // Each reduction enters the annual run rate once. Accumulate integer kilograms.
  let lowCut = 0,
    highCut = 0,
    count = 0,
    planned = 0;
  const base = Math.round(baselineEmissions * 1000);
  const points: AnnualPoint[] = [];
  for (let year = firstYear; year <= targetYear; year++) {
    const added = starts.get(year);
    if (added) {
      const group = summarizePlan(target, added);
      lowCut += Math.round(group.potential * 1000);
      highCut += Math.round(group.upper.potential * 1000);
      count += group.eligibleCount;
      planned += group.counts.planned;
    }
    points.push({
      year,
      count,
      planned,
      low: Math.max(0, base - highCut) / 1000,
      high: Math.max(0, base - lowCut) / 1000,
      reference:
        Math.round((base * (targetYear - year)) / (targetYear - firstYear)) /
        1000,
    });
  }
  return {
    points,
    overdue,
    excluded: records.length - totals.eligibleCount,
    atFloor: highCut > base,
    hasRange: points.some((p) => p.low !== p.high),
  };
}
