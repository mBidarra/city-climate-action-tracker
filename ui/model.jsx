import { summarizePlan, stageKeys, sectorKeys } from "../src/coverage";
import { BusFront, Zap, Building2, Recycle, Trees } from "lucide-react";

export const now = new Date().getUTCFullYear();
export const sectors = [
  {
    name: "Transport",
    icon: BusFront,
    color: "#3976c7",
    tint: "#eaf2ff",
  },
  {
    name: "Energy",
    icon: Zap,
    color: "#d48b1b",
    tint: "#fff3d7",
  },
  {
    name: "Buildings",
    icon: Building2,
    color: "#8469bd",
    tint: "#f1ecfe",
  },
  {
    name: "Waste",
    icon: Recycle,
    color: "#c76148",
    tint: "#fff0e9",
  },
  {
    name: "Land use",
    icon: Trees,
    color: "#248464",
    tint: "#e3f5e7",
  },
];
export const statusNames = ["Planned", "In progress", "Completed"];
// Keep the five-field domain model independent of the prototype's select indices.
export function toAction(a) {
  return {
    title: a.title,
    sector: sectorKeys[a.sector],
    status: stageKeys[a.status],
    startYear: a.year,
    annualReduction: a.range || a.amount,
  };
}
export function metrics(actions, city, calculated) {
  const summary =
    calculated ??
    summarizePlan(
      { baselineEmissions: city.baseline, targetYear: city.year },
      actions.map(toAction),
    );
  const groups = summary.bySector
    .map(({ amount }, id) => ({
      ...sectors[id],
      id,
      amount,
      max: summary.upper.bySector[id].amount,
    }))
    .sort((a, b) => b.max - a.max);
  return {
    ...city,
    ...summary,
    groups,
    stages: stageKeys.map((key) => summary.counts[key]),
  };
}
export const empty = {
  title: "",
  sector: "",
  status: "",
  amount: "",
  year: "",
};
export const examples = [
  "The city approved a $2 million investment to replace streetlights with LEDs by 2027. The energy team estimates a reduction of 9,500 tonnes of CO₂ per year at full deployment. The initiative is in the planning stage.",
  "The composting project has been in progress since 2025. The team expects to avoid between 3,000 and 5,000 tonnes of CO₂ a year.",
  "The city started installing solar panels in schools in 2026. The estimated reduction is 1.2 kt of CO₂ per year.",
  "The city plans a new tram line starting in 2029. The estimated annual reduction is between 18,000 and 26,000 tonnes of CO₂.",
];
export function fold(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
