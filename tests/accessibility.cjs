const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const audit = require("./axe.cjs");
const base = process.env.TEST_ORIGIN || "http://127.0.0.1:3498";

async function run() {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1280, height: 900 },
      locale: "en-US",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(15000);
    const press = (key) => p.keyboard.press(key);
    const go = async (path, ready) => {
      await p.goto(base + "/" + path);
      await p.locator(ready).first().waitFor();
      await p.evaluate(() => document.fonts.ready);
    };
    const focus = async (selector) =>
      p.waitForFunction((s) => document.activeElement.matches(s), selector);
    const enter = async (selector) => {
      await p.locator(selector).first().focus();
      await press("Enter");
    };
    const title = async (startsWith) => {
      await p.waitForFunction((s) => document.title.startsWith(s), startsWith);
      // A previous route must not remain in the accessible tree.
      await p.waitForFunction(() => {
        const text = document.querySelector("next-route-announcer")?.shadowRoot
          ?.textContent;
        return !text || text === document.title;
      });
    };
    const reflow = async (name) => {
      for (const width of [640, 320]) {
        await p.setViewportSize({ width, height: 680 });
        const overflow = await p.evaluate(() => {
          const node =
            document.querySelector("dialog[open]") || document.documentElement;
          return node.scrollWidth - node.clientWidth;
        });
        assert.ok(
          overflow <= 1,
          name + " overflows by " + overflow + "px at " + width,
        );
      }
      await p.setViewportSize({ width: 1280, height: 900 });
    };

    await go("", ".select2-selection");
    await audit(p, "Welcome");
    await reflow("Welcome");
    await press("Tab");
    await focus(".skipLink");
    await press("Enter");
    await focus("main");
    for (const topic of ["climate-actions", "greenhouse-gases"]) {
      await enter('.welcomeCopy a[href="#' + topic + '"]');
      await p.waitForSelector(".crumbs");
      await focus("main");
      await title("What are");
      await audit(p, topic);
      await reflow(topic);
      await p.goBack();
      await p.waitForSelector(".welcomeCopy");
      await title("Home");
    }

    const picker = p.getByRole("combobox", { name: "Choose your city" });
    await picker.focus();
    await press("Enter");
    await focus(".select2-search__field");
    const input = p.getByRole("searchbox", {
      name: "Search by city or region",
    });
    await audit(p, "Open city search");
    await input.fill("NoCityXYZ");
    await p.waitForSelector(".select2-results__message");
    assert.match(
      await p.locator(".finder [role=status]").textContent(),
      /No matching city/,
    );
    await audit(p, "No matching city");
    await press("Escape");
    await focus(".select2-selection");
    assert.equal(await picker.getAttribute("aria-expanded"), "false");
    await press("Enter");
    await input.fill("North Valley");
    await p.getByRole("option", { name: /Greenville.*North Valley/ }).waitFor();
    await press("Enter");
    await p.waitForURL(/city=1/);
    await title("Home · Greenville");
    await focus(".select2-selection");
    await press("Tab");
    await focus(".viewReport");
    await press("Enter");
    await p.waitForSelector(".keyNumbers");
    await title("Climate report · Greenville");
    await focus("main");
    await p.getByRole("img", { name: /25\.6%.*74\.4%/ }).waitFor();
    await audit(p, "Climate report");
    await reflow("Report");

    await enter(".heroContent .link");
    await p.getByRole("dialog").waitFor();
    await audit(p, "Calculation dialog");
    await reflow("Calculation dialog");
    await press("Escape");
    await focus(".heroContent .link");

    assert.ok(
      (await p
        .getByRole("button", {
          name: /tonnes of carbon dioxide per year.*View actions/,
        })
        .count()) > 0,
    );
    await enter(".sectorline");
    await focus(".publicCat");
    await p.waitForSelector(".results");
    await enter(".results button");
    await focus(".stageFilter:first-child");
    await enter(".stageFilter:nth-child(2)");
    await p.waitForSelector(".stageFilter:nth-child(2)[aria-pressed=true]");
    assert.match(
      await p.locator(".publicCat [role=status]").textContent(),
      /Matching actions/,
    );
    await audit(p, "Filtered actions");
    await enter(".results button");
    await focus(".stageFilter:first-child");
    await enter(".inspect");
    await p.waitForSelector(".inspect[aria-expanded=true]");
    await audit(p, "Expanded action");
    await reflow("Expanded action");
    await p.emulateMedia({ forcedColors: "active" });
    await p.waitForFunction(
      () => matchMedia("(forced-colors: active)").matches,
    );
    await p.getByRole("img", { name: /25\.6%.*74\.4%/ }).waitFor();
    assert.ok(
      await p
        .locator(".track > div")
        .first()
        .evaluate(
          (e) => getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)",
        ),
    );
    await enter(".publicCat .expanded:not([hidden]) button");
    await p.getByRole("dialog").waitFor();
    await press("Escape");
    await focus(".expanded button");
    await p.emulateMedia({ forcedColors: "none" });
    await go("?city=3#report", ".emptyPublic");
    await title("Climate report");
    await audit(p, "City with no actions");
    await reflow("City with no actions");
    await go("#report", ".awaitCity");
    await audit(p, "Report awaiting city selection");
    await reflow("Report awaiting city selection");
    assert.deepEqual(errors, []);
    console.log(
      "Keyboard, accessible names, page changes, forced colors and reflow checks passed.",
    );
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
