export const blank = { s: "", st: "", q: "" };
const format = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
});
export const num = (n) => format.format(n);
export const span = (low, high, render = num) =>
  low === high
    ? render(low)
    : render(low) === render(high)
      ? render(low).match(/^[<>]/)
        ? render(low)
        : "about " + render(low)
      : render(low) + "–" + render(high);
export const estimate = (a) =>
  a.range ? span(a.range.low, a.range.high) : num(a.amount);
export const figure = (m, key) =>
  key === "gap"
    ? span(m.upper.gap, m.gap)
    : span(m[key], m.upper[key], key === "coverage" ? pct : num);
export const pct = (v) =>
  v > 0 && v < 0.001
    ? "< 0.1%"
    : v >= 0.9995 && v < 1
      ? "> 99.9%"
      : percent.format(v);
