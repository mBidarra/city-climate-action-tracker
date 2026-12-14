const { test } = require("node:test");
const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const { localDraft } = load("src/local.js");
function load(entry) {
  const code = buildSync({
    entryPoints: [entry],
    bundle: true,
    format: "cjs",
    platform: "node",
    packages: "external",
    write: false,
  }).outputFiles[0].text;
  const mod = { exports: {} };
  new Function("module", "exports", "require", code)(mod, mod.exports, require);
  return mod.exports;
}
const { summarizePlan } = load("src/coverage.ts");
const { demoActions, demoCity } = load("scripts/demo.mjs");
const { metrics, toAction } = load("ui/model.jsx");
const city = { baselineEmissions: 500000, targetYear: 2035 };
const bike = toAction(demoActions[0]);
const action = (amount, fields = {}) => ({
  ...bike,
  annualReduction: amount,
  ...fields,
});
test("Greenville: counts, coverage and sector totals reconcile", () => {
  const m = metrics(demoActions, demoCity);
  assert.deepEqual(m.stages, [3, 2, 1]);
  assert.equal(m.potential, 128000);
  assert.equal(m.completedPotential, 8000);
  assert.equal(m.gap, 372000);
  assert.equal(m.coversTarget, false);
  assert.equal(m.coverage, 0.256);
  assert.equal(m.deliveryPace, "unknown");
  assert.deepEqual(
    m.bySector.map((x) => x.amount),
    [42000, 45000, 18000, 8000, 15000],
  );
  assert.equal(
    m.bySector.reduce((a, b) => a + b.amount, 0),
    m.potential,
  );
});
test("20 planned actions covering the full baseline do not establish progress or pace", () => {
  const actions = Array.from({ length: 20 }, (_, i) =>
    action(25000, {
      title: "Sample " + (i + 1),
      startYear: 2028,
      status: "planned",
    }),
  );
  const m = summarizePlan(city, actions);
  assert.equal(m.coversTarget, true);
  assert.equal(m.coverage, 1);
  assert.equal(m.completedPotential, 0);
  assert.deepEqual(m.counts, { planned: 20, "in progress": 0, completed: 0 });
  assert.equal(m.deliveryPace, "unknown");
  assert.equal("onTrack" in m, false);
});
test("Status changes move the count without changing the estimated target cut", () => {
  for (const status of ["planned", "in progress", "completed"]) {
    const m = summarizePlan(city, [action(12000, { status })]);
    assert.equal(m.potential, 12000);
    assert.equal(m.coverage, 0.024);
    assert.equal(m.counts[status], 1);
    assert.equal(m.completedPotential, status === "completed" ? 12000 : 0);
    assert.equal(m.deliveryPace, "unknown");
  }
});
test("Start in target year counts once. Later starts stay visible and do not count toward this target", () => {
  const a = [
    action(4000, { startYear: 2035, status: "planned" }),
    action(499000, { startYear: 2036, status: "planned" }),
  ];
  const m = summarizePlan(city, a);
  assert.equal(m.eligibleCount, 1);
  assert.equal(m.counts.planned, 2);
  assert.equal(m.potential, 4000);
  assert.equal(m.bySector[0].amount, 4000);
  assert.equal(m.gap, 496000);
  assert.equal(
    summarizePlan({ ...city, targetYear: 2036 }, a).potential,
    503000,
  );
});
test("No actions and zero estimates", () => {
  const m = summarizePlan(city, []);
  assert.equal(m.gap, 500000);
  assert.equal(m.coverage, 0);
  assert.equal(m.coversTarget, false);
  assert.equal(summarizePlan(city, [action(0)]).potential, 0);
});
test("Coverage stops at 100% without hiding potential above baseline", () => {
  const m = summarizePlan(city, [action(530000)]);
  assert.equal(m.gap, 0);
  assert.equal(m.surplus, 30000);
  assert.equal(m.coverage, 1);
  assert.equal(m.potential, 530000);
  assert.equal(m.bySector[0].amount, 530000);
});
test("Precision at the one kilogram boundary", () => {
  for (const [amount, covered, gap] of [
    [499999.999, false, 0.001],
    [500000, true, 0],
    [500000.001, true, 0],
  ]) {
    const m = summarizePlan(city, [action(amount)]);
    assert.equal(m.coversTarget, covered);
    assert.equal(m.gap, gap);
  }
  const m = summarizePlan({ ...city, baselineEmissions: 0.3 }, [
    action(0.1),
    action(0.2),
  ]);
  assert.equal(m.coversTarget, true);
  assert.equal(m.gap, 0);
});
test("Reject invalid baseline, invalid quantities, unsupported status, sector and invalid dates", () => {
  for (const baselineEmissions of [0, -1, NaN, Infinity, 0.0004])
    assert.throws(() => summarizePlan({ ...city, baselineEmissions }, []));
  for (const fields of [
    { status: "50%" },
    { sector: "unknown" },
    { startYear: 2030.5 },
    { annualReduction: 0.0001 },
    { annualReduction: -1 },
    { annualReduction: NaN },
    { annualReduction: null },
  ])
    assert.throws(() => summarizePlan(city, [action(1, fields)]));
});
test("Ranges are endpoints, not averages. A target may fall between them.", () => {
  const m = summarizePlan(city, [
    action(496000),
    action({ low: 3000, high: 5000 }, { sector: "waste", status: "completed" }),
    action({ low: 2000, high: 9000 }, { startYear: 2038 }),
  ]);
  assert.equal(m.potential, 499000);
  assert.equal(m.upper.potential, 501000);
  assert.deepEqual([m.upper.gap, m.gap], [0, 1000]);
  assert.equal(m.crossesTarget, true);
  assert.equal(m.coversTarget, false);
  assert.equal(m.upper.coversTarget, true);
  assert.deepEqual(
    [m.completedPotential, m.upper.completedPotential],
    [3000, 5000],
  );
  assert.deepEqual(
    [m.bySector[3].amount, m.upper.bySector[3].amount],
    [3000, 5000],
  );
  assert.equal(m.upper.coverage, 1);
  for (const invalid of [
    { low: 3, high: 2 },
    { low: 0, high: 0 },
    { low: -1, high: 1 },
    { low: 0.0001, high: 5 },
    { low: 3 },
    { low: 5, high: Infinity },
  ])
    assert.throws(() => summarizePlan(city, [action(invalid)]));
});
test("Range parser supports annual units, dashes, tonnes and kt and keeps missing values blank", () => {
  for (const text of [
    "The annual cut is 3–5 kt.",
    "3,000 to 5,000 tonnes per year",
    "3.000 a 5.000 toneladas por ano",
    "between 3 kt and 5 kt a year",
    "3,000–5,000 tCO2/year",
  ])
    assert.deepEqual(
      localDraft(text).data.range,
      { low: 3000, high: 5000 },
      text,
    );
  for (const text of [
    "between 3,000 and 5,000 tonnes in total",
    "3,000 to 5,000 tonnes cumulative over 20 years",
    "The project started in 2025.",
  ]) {
    assert.equal(localDraft(text).data.amount, "");
    assert.equal(localDraft(text).data.range, undefined);
  }
});
test("Local extraction flags deadlines, preserves both bounds of a range and converts kt", () => {
  assert.equal(
    localDraft("2,000 to 2,500 tonnes over 5 years").data.range,
    undefined,
  );
  assert.equal(localDraft("2000–2100 tonnes per year").data.year, "");
  const led = localDraft(
    "LED lighting is planned by 2027. Estimated annual savings are 9,500 t CO2.",
  );
  assert.equal(led.inferred, true);
  assert.equal(led.data.amount, 9500);
  assert.deepEqual(
    localDraft(
      "Composting could save between 3,000 and 5,000 tonnes each year.",
    ).data.range,
    { low: 3000, high: 5000 },
  );
  assert.equal(
    localDraft(
      "Composting could save between 3,000 and 5,000 tonnes each year.",
    ).data.amount,
    "",
  );
  assert.equal(
    localDraft("Solar power started in 2026. The annual cut is 1.2 kt.").data
      .amount,
    1200,
  );
});
