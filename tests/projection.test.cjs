const { test } = require("node:test");
const { buildSync } = require("esbuild");
const assert = require("node:assert/strict");
const { localDraft } = load("src/local.js");
function load(entry) {
  const code = buildSync({
    entryPoints: [entry],
    bundle: true,
    platform: "node",
    format: "cjs",
    write: false,
    packages: "external",
  }).outputFiles[0].text;
  const mod = { exports: {} };
  new Function("module", "exports", "require", code)(mod, mod.exports, require);
  return mod.exports;
}
const { projectEmissions } = load("src/projection.ts");
const { summarizePlan } = load("src/coverage.ts");
const { toAction, examples } = load("ui/model.jsx");
const { demoActions } = load("scripts/demo.mjs");
const target = { baselineEmissions: 500000, targetYear: 2035 };
const all = { scope: "all", firstYear: 2026 },
  started = { ...all, scope: "started" };
const action = (year, amount, status = "planned") => ({
  title: "Example",
  status,
  sector: "transport",
  annualReduction: amount,
  startYear: year,
});
const list = demoActions.map(toAction);
test("Greenville stays flat until another start date. The policy line is independent.", () => {
  const result = projectEmissions(target, list, all);
  assert.equal(result.points.length, 10);
  assert.equal(result.overdue, 1);
  assert.ok(
    result.points.every(
      (p) =>
        p.low === 372000 &&
        p.high === 372000 &&
        p.count === 6 &&
        p.planned === 3,
    ),
  );
  assert.equal(result.points[0].reference, 500000);
  assert.equal(result.points[3].reference, 333333.333);
  assert.equal(result.points.at(-1).reference, 0);
  assert.ok(
    projectEmissions(target, list, started).points.every(
      (p) => p.low === 435000 && p.count === 3 && p.planned === 0,
    ),
  );
});
test("Full annual effect is applied once, persists and never compounds", () => {
  const items = [
    action(2019, 100),
    action(2029, 4000),
    action(2035, 600),
    action(2036, 900),
  ];
  const { points, excluded } = projectEmissions(target, items, all);
  assert.equal(excluded, 1);
  assert.deepEqual(
    [points[0].low, points[2].low, points[3].low, points[8].low, points[9].low],
    [499900, 499900, 495900, 495900, 495300],
  );
  assert.deepEqual(
    projectEmissions(target, items.slice().reverse(), all).points,
    points,
  );
});
test("The future tram sample lowers emissions only from the reviewed start year. Bounds invert.", () => {
  const d = localDraft(examples[3]).data;
  assert.deepEqual(d.range, { low: 18000, high: 26000 });
  const rows = [...list, toAction({ ...d, year: +d.year })];
  const { points, hasRange } = projectEmissions(target, rows, all);
  assert.equal(hasRange, true);
  assert.equal(points[2].high, 372000);
  assert.deepEqual([points[3].low, points[3].high], [346000, 354000]);
  for (const p of points) {
    const summary = summarizePlan({ ...target, targetYear: p.year }, rows);
    assert.deepEqual([p.low, p.high], [summary.upper.gap, summary.gap]);
  }
});
test("Planned projects never enter Started only and the chart stops at zero", () => {
  const items = [action(2026, { low: 499999.999, high: 510000 })];
  const m = projectEmissions(target, items, all);
  assert.equal(m.atFloor, true);
  assert.deepEqual([m.points[0].low, m.points[0].high], [0, 0.001]);
  const s = projectEmissions(target, items, started);
  assert.ok(s.points.every((p) => p.low === 500000 && p.planned === 0));
});
test("Sub-tonne precision, no actions and short horizons", () => {
  const city = { baselineEmissions: 0.3, targetYear: 2027 };
  const points = projectEmissions(
    city,
    [action(2026, 0.1), action(2027, 0.2)],
    all,
  ).points;
  assert.deepEqual(
    points.map((p) => p.high),
    [0.2, 0],
  );
  assert.ok(
    projectEmissions(target, [], all).points.every(
      (p) => p.high === 500000 && p.count === 0,
    ),
  );
});
test("Reject invalid horizons, unrecognized scopes and invalid ranges", () => {
  for (const year of [2025, 2026, 2030.4, 2222])
    assert.throws(() =>
      projectEmissions({ ...target, targetYear: year }, [], all),
    );
  assert.throws(() =>
    projectEmissions(target, [], { ...all, scope: "unverified" }),
  );
  assert.throws(() =>
    projectEmissions(target, [action(2032, { low: 55, high: 45 })], all),
  );
});
test("Each year reconciles with a city report across 3,000 mixed actions", () => {
  const many = Array.from({ length: 3000 }, (_, i) =>
    action(
      2020 + (i % 20),
      i % 2 ? { low: i / 1000, high: (i + 50) / 1000 } : 17.123,
      ["planned", "in progress", "completed"][i % 3],
    ),
  );
  for (const opts of [all, started]) {
    const eligible =
      opts === all ? many : many.filter((a) => a.status !== "planned");
    for (const p of projectEmissions(target, many, opts).points) {
      const ref = summarizePlan({ ...target, targetYear: p.year }, eligible);
      assert.deepEqual(
        [p.low, p.high, p.count],
        [ref.upper.gap, ref.gap, ref.eligibleCount],
      );
    }
  }
});
