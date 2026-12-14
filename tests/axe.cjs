const assert = require("node:assert/strict");

module.exports = async function audit(page, name) {
  if (!(await page.evaluate(() => Boolean(window.axe)))) {
    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  }
  const { issues, manual } = await page.evaluate(async () => {
    await document.fonts.ready;
    const audit = await axe.run(document, {
      runOnly: {
        type: "tag",
        values: [
          "wcag2a",
          "wcag2aa",
          "wcag21a",
          "wcag21aa",
          "wcag22aa",
          "best-practice",
        ],
      },
    });
    return {
      issues: audit.violations.map((rule) => ({
        id: rule.id,
        nodes: rule.nodes
          .slice(0, 3)
          .map((node) => [node.target, node.failureSummary]),
      })),
      manual: audit.incomplete.map((rule) => rule.id),
    };
  });
  assert.deepEqual(issues, [], name + " " + JSON.stringify(issues));
  console.log(
    name +
      " passed" +
      (manual.length ? " (manual review: " + manual.join(", ") + ")" : ""),
  );
};
