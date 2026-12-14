import { extract } from "../src/extraction";
import { readFileSync } from "node:fs";
import { stageKeys, sectorKeys } from "../src/coverage";
async function run() {
  const live = process.argv.includes("--live");
  if (!live) delete process.env.OPENROUTER_API_KEY;
  if (live && !process.env.OPENROUTER_API_KEY)
    throw new Error("Set OPENROUTER_API_KEY for the live evaluation");
  const inputs = JSON.parse(readFileSync("evals/cases.json", "utf-8"));
  const predictions = [];
  for (const c of inputs) {
    const draft = await extract(c.text);
    const d = draft.data;
    const range = "range" in d ? d.range : undefined;
    predictions.push({
      id: c.id,
      mode: draft.mode,
      title: d.title,
      notes: [
        draft.multi ? "multiple" : "",
        draft.inferred ? "deadline" : "",
        range ? "range" : "",
        draft.amountNote,
        ...draft.notes,
      ].join(" "),
      sector: d.sector === "" ? null : sectorKeys[Number(d.sector)],
      status: d.status === "" ? null : stageKeys[Number(d.status)],
      startYear: d.year ? Number(d.year) : null,
      annualReduction: range ?? (d.amount === "" ? null : d.amount),
    });
  }
  console.log(JSON.stringify(predictions));
}
run();
