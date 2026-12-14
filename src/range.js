// Conservative fallback. Both limits must describe one annual CO₂ estimate.
const magnitude = String.raw`(\d+(?:[.,]\d+)*(?:[ \u00a0]\d{3})*)`;
const units = String.raw`(kt|kilotonnes?|mil\s+t(?:oneladas)?|mil|ton(?:eladas?|nes?|s)?|t)`;
const interval = new RegExp(
  magnitude +
    String.raw`\s*` +
    units +
    String.raw`?(?:\s*(?:of|de)?\s*CO[2₂])?\s*(?:[-–—]|\b(?:a|e|to|and|até)\b)\s*` +
    magnitude +
    String.raw`\s*` +
    units +
    String.raw`(?=\b|CO)`,
  "i",
);
function asTonnes(value, unit) {
  const k = /^(kt|kilo|mil)/i.test(unit);
  let digits = value.replace(/\s/g, "");
  if (!k && /^\d{1,3}([.,]\d{3})+$/.test(digits))
    digits = digits.replace(/[.,]/g, "");
  else if (digits.includes(",") && digits.includes("."))
    digits = digits.replace(
      digits.lastIndexOf(",") > digits.lastIndexOf(".") ? /\./g : /,/g,
      "",
    );
  const scaled = Number(digits.replace(",", ".")) * (k ? 1000 : 1);
  if (
    !Number.isFinite(scaled) ||
    scaled > 999999999 ||
    Math.abs(Math.round(scaled * 1000) - scaled * 1000) > 0.00001
  )
    return "";
  return Math.round(scaled * 1000) / 1000;
}
export function draftRange(text) {
  const hit = text.match(interval);
  if (!hit) return null;
  const [quote, l, u, h, v] = hit;
  return {
    quote,
    low: asTonnes(l, u || v),
    high: asTonnes(h, v),
    scaled: /kt|kilo|mil/i.test(quote),
    multiple: interval.test(text.slice(hit.index + quote.length)),
  };
}
