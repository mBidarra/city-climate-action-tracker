const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const audit = require("./axe.cjs");
const base = process.env.TEST_ORIGIN || "http://127.0.0.1:3498";
const local = ["127.0.0.1", "localhost"].includes(new URL(base).hostname);
if (local && !process.env.ADMIN_EMAIL) process.loadEnvFile(".env");
const inspect = process.env.TEST_PREVIEW === "true";
const run = async () => {
  const b = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
  });
  const errors = [];
  const page = async () => {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
    p.setDefaultTimeout(local ? 8500 : 20000);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message.slice(0, 125));
    });
    return p;
  };
  const snapshot = async (p, id) => {
    for (const width of [390, 1366]) {
      await p.setViewportSize({ width, height: 900 });
      await p.waitForTimeout(140);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        id + " overflow",
      );
      if (inspect) {
        fs.mkdirSync("test-results", { recursive: true });
        await p.screenshot({
          path: "test-results/" + id + width + ".png",
          fullPage: true,
        });
      }
    }
  };
  const login = async (p, lead) => {
    await p.goto(base + "/login", { waitUntil: "networkidle" });
    await p.fill(
      "[name=email]",
      lead ? process.env.ADMIN_EMAIL : "team@climate.example",
    );
    await p.fill(
      "[name=password]",
      lead ? process.env.ADMIN_PASSWORD : process.env.CITY_ADMIN_PASSWORD,
    );
    await p.click(".signIn");
    await p.locator(".tab-projection").waitFor();
  };
  const pick = async (p, text) => {
    await p.locator(".select2-selection").first().click();
    await p.fill(".select2-search__field", text);
    await p
      .locator(".select2-results__option[aria-selected]")
      .filter({ hasText: text })
      .first()
      .click();
  };
  const report = await page(),
    city = await page(),
    lead = await page();
  try {
    const home = await report.goto(base);
    assert.equal(home.status(), 200);
    await report.waitForSelector(".select2-selection");
    await snapshot(report, "home");
    await report.locator('a[href="#climate-actions"]').first().click();
    await report.locator('a[href="#home"]').first().click();
    await pick(report, "North Valley");
    await report.waitForURL(/city=1/);
    await report.click(".viewReport");
    await report.waitForSelector(".keyNumbers");
    await snapshot(report, "report");
    assert.equal(await report.locator(".tab-projection").count(), 0);
    await city.goto(base + "/admin");
    await city.waitForURL(/login/);
    await login(city, false);
    assert.equal(await city.locator(".accountsLink").count(), 0);
    await city.goto(base + "/admin?city=2&view=accounts", {
      waitUntil: "networkidle",
    });
    assert.equal(await city.locator(".accounts").count(), 0);
    assert.match(await city.innerText("header"), /Greenville/);
    assert.doesNotMatch(await city.innerText("body"), /Riverside/);
    await snapshot(city, "team");
    await city.click(".tab-projection");
    await city.waitForSelector(".projectionCard");
    await snapshot(city, "projection");
    console.log(
      "Public report, staff login, city scope, projection and layout passed.",
    );
    if (local) {
      const label = "Temporary tram " + Date.now();
      await city.click(".tab-actions");
      await city.selectOption(".samples select", "3");
      await city.click(".paste .primary");
      await city.waitForSelector(".reviewDialog");
      await city.fill("[name=title]", label);
      assert.match(await city.innerText(".impactTable"), /346,000–354,000/);
      await audit(city, "Range impact");
      await city.click("dialog .primary");
      await city.getByText(label, { exact: true }).first().waitFor();
      await city.reload({ waitUntil: "networkidle" });
      await city.getByText(label, { exact: true }).first().click();
      assert.match(await city.innerText(".srcQuote"), /tram line/);
      assert.equal(await city.innerText(".delta"), "No change");
      await city.fill("[name=title]", label + " edited");
      await city.click("dialog .primary");
      await city
        .getByText(label + " edited", { exact: true })
        .first()
        .waitFor();
      const result = await report.reload({ waitUntil: "networkidle" });
      const html = await result.text();
      assert(
        !html.includes("The city plans a new tram line starting in 2029."),
      );
      assert(!html.includes("team@climate.example"));
      assert.match(await report.innerText(".keyNumbers"), /346,000–354,000/);
      await city
        .getByText(label + " edited", { exact: true })
        .first()
        .click();
      await city.click(".dangerLink");
      await city.click("dialog .red");
      await city
        .getByText(label + " edited", { exact: true })
        .waitFor({ state: "detached" });
      await report.reload({ waitUntil: "networkidle" });
      assert.match(await report.innerText(".keyNumbers"), /372,000/);
      console.log(
        "Review, range, persistence after reload, private source, update, cache refresh and delete passed.",
      );
    }
    await login(lead, true);
    await pick(lead, "Riverside");
    await lead.waitForSelector(".trow");
    await lead.waitForURL(/city=2/);
    if (local) {
      await lead.selectOption(".samples select", "2");
      await lead.click(".paste .primary");
      await lead.waitForSelector(".impactTable");
      assert.equal(await lead.innerText(".impactAmount"), "1,200");
      assert.match(await lead.innerText(".delta"), /\+0\.5 percentage points/);
      assert.deepEqual(
        await lead.locator(".coverageRow strong").allTextContents(),
        ["10%", "10.5%"],
      );
      assert.deepEqual(
        await lead.locator(".impactTable td").allTextContents(),
        ["24,000", "25,200", "216,000", "214,800"],
      );
      await audit(lead, "Action impact");
      await snapshot(lead, "impact");
      await lead.setViewportSize({ width: 320, height: 680 });
      assert.ok(
        await lead
          .locator(".reviewDialog")
          .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
      );
      await lead.setViewportSize({ width: 1366, height: 900 });
      await lead.selectOption(".reviewDialog [name=status]", "0");
      assert.equal(await lead.innerText(".proposed strong"), "10.5%");
      await lead.fill(".reviewDialog [name=year]", "2041");
      await lead.waitForSelector(".afterDeadline");
      assert.equal(await lead.innerText(".delta"), "No change");
      assert.equal(await lead.innerText(".proposed strong"), "10%");
      await lead.fill(".reviewDialog [name=year]", "");
      assert.equal(await lead.locator(".impactTable").count(), 0);
      await lead.keyboard.press("Escape");
      await lead.waitForSelector(".reviewDialog", { state: "detached" });
      console.log(
        "Impact card, annual figures, status and target-year boundary passed.",
      );
    }
    await lead.click(".tab-projection");
    assert.match(await lead.innerText(".projTotal"), /216,000/);
    await pick(lead, "South Valley");
    await lead.waitForSelector(".noProjection");
    await lead.click(".accountsLink");
    await lead.waitForSelector(".accountPanel");
    await snapshot(lead, "accounts");
    if (local) {
      async function reassign(region) {
        await lead.locator(".editAdmin").first().click();
        await pick(lead, region);
        await lead.click("dialog .primary");
        await lead.waitForSelector("dialog", { state: "detached" });
      }
      try {
        await reassign("Riverside");
        await city.reload();
        await city.waitForURL(/login/);
      } finally {
        await reassign("North Valley");
      }
    } else await city.click(".signOut");
    await lead.click(".exitAccount");
    await lead.waitForURL(/login/);
    assert.deepEqual(errors, []);
    console.log(
      "City switch, empty state, account directory and sign out passed.",
    );
  } catch (e) {
    for (const p of [report, city, lead])
      console.log(
        new URL(p.url()).pathname,
        (
          await p
            .locator(".formError,.badLogin,h1")
            .allTextContents()
            .catch(() => [])
        )
          .join(",")
          .slice(0, 180),
      );
    throw e;
  } finally {
    await b.close();
  }
};
run().catch((e) => {
  console.error(
    e.message.slice(0, 400),
    e.stack?.split("\n").find((l) => l.includes("flows.cjs")),
  );
  process.exitCode = 1;
});
