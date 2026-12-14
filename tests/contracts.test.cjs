const { test } = require("node:test");
const assert = require("node:assert/strict");
require("tsx/cjs");
const {
  actionInput,
  actionRead,
  staffSchema,
  reportRead,
} = require("../src/contracts.ts");
const { sign, verify } = require("../src/proof.ts");
const { hashPassword, matches } = require("../src/password.ts");
const { extract, reconcile } = require("../src/extraction.ts");
const confirmation = crypto.randomUUID(),
  token = crypto.randomUUID();
const row = {
  title: "New bus route",
  status: 0,
  year: 2028,
  sector: 0,
  amount: 250,
  confirmation,
};
test("A point estimate and a range are mutually exclusive", () => {
  assert(actionInput.safeParse(row).success);
  assert(
    !actionInput.safeParse({ ...row, range: { low: 200, high: 300 } }).success,
  );
  assert(!actionInput.safeParse({ ...row, amount: null }).success);
  assert(!actionInput.safeParse({ ...row, year: 2198, status: 1 }).success);
  assert(!actionInput.safeParse({ ...row, iconKey: "unknown" }).success);
  assert(
    staffSchema.safeParse({
      city: 3,
      email: "new@city.example",
      password: crypto.randomUUID(),
      active: true,
      super: true,
    }).data.super === undefined,
  );
});
test("Public DTO removes the source, session and confirmation ID", () => {
  const a = actionRead.parse({ ...row, id: 22, source: "Private" });
  const data = reportRead.parse({
    id: 1,
    name: "City",
    region: "Region",
    year: 2031,
    baseline: 500,
    actions: [a],
    session: "private",
  });
  assert(
    !("source" in data.actions[0] || "confirmation" in a || "session" in data),
  );
});
test("Import proof binds the source, session, city, draft and deadline", () => {
  const proof = sign(token, 1, confirmation, "original", 2027);
  assert(verify(token, 1, confirmation, "original", proof, 2027, true));
  assert(!verify(token, 1, confirmation, "original", proof, 2027, false));
  assert(verify(token, 1, confirmation, "original", proof, 2026, false));
  assert(!verify(token, 1, confirmation, "edited", proof, 2026, true));
  assert(!verify(token, 2, confirmation, "original", proof, 2026, true));
  assert(!verify(token, 1, crypto.randomUUID(), "original", proof, 2026, true));
  assert(
    !verify(
      crypto.randomUUID(),
      1,
      confirmation,
      "original",
      proof,
      2026,
      true,
    ),
  );
});
test("Password digests use separate salts and match only the correct input", async () => {
  const password = crypto.randomUUID();
  const a = await hashPassword(password);
  assert.notEqual(a, await hashPassword(password));
  assert(await matches(password, a));
  assert(!(await matches(crypto.randomUUID(), a)));
});
const text = "Solar panels by 2027. Estimated cut of 1.2 kt CO2/year.";
const proposal = {
  title: "Solar panels",
  status: "planned",
  sector: "energy",
  startYear: 2027,
  deadline: true,
  multiple: false,
  unit: "kt",
  amount: 1.2,
  low: null,
  high: null,
  annualQuote: "1.2 kt CO2/year",
  yearQuote: "by 2027",
  notes: [],
};
test("Unquoted numbers and dates stay missing", () => {
  const r = reconcile(text, { ...proposal, amount: 500, startYear: 2028 });
  assert.equal(r.data.amount, "");
  assert.equal(r.data.year, "");
});
test("Structured OpenRouter request handles valid JSON and reports a fallback on errors", async (t) => {
  process.env.OPENROUTER_API_KEY = crypto.randomUUID();
  delete process.env.OPENROUTER_MODEL;
  const stub = t.mock.method(global, "fetch", async () =>
    Response.json({
      choices: [{ message: { content: JSON.stringify(proposal) } }],
    }),
  );
  const result = await extract(text);
  assert.equal(result.mode, "ai");
  assert.equal(result.inferred, true);
  assert.equal(result.data.amount, 1200);
  const [url, opts] = stub.mock.calls[0].arguments;
  assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
  assert.equal(JSON.parse(opts.body).model, "z-ai/glm-5.3-flash");
  stub.mock.mockImplementation(async () => new Response("", { status: 429 }));
  assert.equal((await extract(text)).mode, "fallback");
});
