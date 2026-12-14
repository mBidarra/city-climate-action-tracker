import { z } from "zod";
import { sectorKeys, stageKeys } from "./coverage";
export const cityID = z.number().int().positive().max(2147483647);
export const ticket = z.uuid();
const year = z.number().int().min(1900).max(2200);
export const tonnes = z
  .number()
  .nonnegative()
  .max(999999999)
  .refine((v) => Math.round(v * 1000) / 1000 === v);
const estimate = z
  .object({ low: tonnes, high: tonnes })
  .refine((r) => r.high > r.low);
export const citySchema = z.object({
  name: z.string().trim().min(1).max(80),
  region: z.string().trim().min(1).max(100),
  year: year.refine((y) => y > new Date().getUTCFullYear()),
  baseline: tonnes.refine((n) => n > 0),
});
export const staffSchema = z
  .object({
    id: z.uuid().optional(),
    city: cityID,
    email: z.email().max(254).toLowerCase(),
    active: z.boolean(),
    password: z.string().min(14).max(128).optional(),
  })
  .refine((a) => !!a.id || !!a.password);
export const credentials = z.object({
  email: z.email().max(254).toLowerCase(),
  password: z.string().min(1).max(128),
});
export const source = z
  .string()
  .max(12000)
  .refine((s) => !!s.trim() && !s.includes("\0"));
const actionBase = z.object({
  title: z.string().trim().min(1).max(120),
  status: z
    .number()
    .int()
    .min(0)
    .max(stageKeys.length - 1),
  sector: z
    .number()
    .int()
    .min(0)
    .max(sectorKeys.length - 1),
  amount: tonnes.nullable(),
  range: estimate.nullish(),
  year,
  iconKey: z
    .enum([
      "bike",
      "bus",
      "tram",
      "car",
      "walk",
      "sun",
      "light",
      "wind",
      "charging",
      "power",
      "building",
      "home",
      "school",
      "industry",
      "public",
      "recycle",
      "waste",
      "compost",
      "water",
      "package",
      "trees",
      "seedling",
      "forest",
      "garden",
      "wetland",
    ])
    .nullish(),
});
const oneEstimate = (x: z.infer<typeof actionBase>) =>
  (x.amount === null) === !!x.range;
export const actionInput = actionBase
  .extend({
    id: cityID.optional(),
    source: z.string().max(12000).default(""),
    confirmation: z.uuid(),
    proof: z.string().max(200).optional(),
    confirmed: z.boolean().default(false),
  })
  .refine(oneEstimate)
  .refine((a) => !a.status || a.year <= new Date().getUTCFullYear());
export const actionRead = actionBase.extend({ id: cityID }).refine(oneEstimate);
export const reportRead = z.object({
  id: cityID,
  name: z.string(),
  region: z.string(),
  baseline: tonnes,
  year,
  actions: z.array(actionRead),
});
export const extractInput = z.object({
  city: cityID,
  text: source,
  confirmation: z.uuid(),
});
export const draft = z.strictObject({
  title: z.string().nullable(),
  sector: z.enum(sectorKeys).nullable(),
  status: z.enum(stageKeys).nullable(),
  startYear: z.number().int().nullable(),
  deadline: z.boolean(),
  multiple: z.boolean(),
  unit: z.enum(["t", "kt"]).nullable(),
  amount: z.number().nullable(),
  low: z.number().nullable(),
  high: z.number().nullable(),
  annualQuote: z.string().nullable(),
  yearQuote: z.string().nullable(),
  notes: z.array(z.string()),
});
export type Draft = z.infer<typeof draft>;
