// Isolated example records for the opt-in demo.
export const demoCity = { name: "Greenville", baseline: 500000, year: 2035 };
export const demoActions = /* @__PURE__ */ [
  ["Cycle network expansion", 0, 12000, 1, 2024],
  ["Solar panel incentives", 1, 45000, 1, 2023],
  ["Municipal building retrofits", 2, 18000, 0, 2026],
  ["Organic waste composting", 3, 8000, 2, 2022],
  ["Urban reforestation", 4, 15000, 0, 2025],
  ["Electric public transit fleet", 0, 30000, 0, 2026],
].map(([title, sector, amount, status, year], i) => ({
  id: i + 1,
  title,
  sector,
  amount,
  status,
  year,
}));
