"use server";
import { cookies } from "next/headers";
import { updateTag, revalidatePath } from "next/cache";
import { sql } from "drizzle-orm";
import { z } from "zod";
import {
  actionInput,
  citySchema,
  cityID,
  extractInput,
  staffSchema,
} from "../src/contracts";
import { access, checked, consume, UserError } from "../src/repository";
import { hashPassword } from "../src/password";
import { extract } from "../src/extraction";
import { verify, sign } from "../src/proof";
import { sectorKeys, stageKeys } from "../src/coverage";

async function ticket() {
  const token = (await cookies()).get("oef-session")?.value;
  if (!token) throw new UserError("Sign in again to continue.");
  return token;
}
async function handle<T>(fn: () => Promise<T>) {
  try {
    return { ok: true as const, value: await fn() };
  } catch (e) {
    const error = e as { cause?: { code?: string }; code?: string };
    const code = error.cause?.code ?? error.code;
    return {
      ok: false as const,
      error:
        e instanceof UserError
          ? e.message
          : e instanceof z.ZodError
            ? "Check the required fields and numeric limits."
            : code === "23505"
              ? "This record already exists."
              : "Unable to complete the request. Please try again.",
    };
  }
}
function refresh(city = false) {
  updateTag("reports");
  if (city) updateTag("cities");
  revalidatePath("/");
  revalidatePath("/admin");
}
export async function reviewAction(raw: unknown) {
  return handle(async () => {
    const { text, city, confirmation } = extractInput.parse(raw);
    const token = await ticket();
    const actor = await access(token, city, async (tx, user) => {
      await checked(tx, sql`select id from city where id=${city}`);
      return user;
    });
    if (!(await consume("extract:" + actor.actor_id, 30)))
      throw new UserError("Import limit reached. Please wait ten minutes.");
    const d = await extract(text);
    const proof = sign(
      token,
      city,
      confirmation,
      text,
      d.inferred ? Number(d.data.year) : null,
    );
    const missing = Object.entries({
      title: d.data.title,
      sector: d.data.sector,
      status: d.data.status,
      startYear: d.data.year,
      annualReduction:
        ("range" in d.data ? d.data.range : null) ?? d.data.amount,
    })
      .filter(([, v]) => v === "" || v == null)
      .map(([name]) => name);
    return { ...d, missing, confirmation, proof };
  });
}
export async function publish(cityId: number, input: unknown) {
  return handle(async () => {
    const city = cityID.parse(cityId),
      d = actionInput.parse(input),
      token = await ticket();
    if (
      d.source &&
      !d.id &&
      !verify(
        token,
        city,
        d.confirmation,
        d.source,
        d.proof,
        d.year,
        d.confirmed,
      )
    )
      throw new UserError(
        "Recheck the source and start year before publishing.",
      );
    await access(token, city, async (tx) => {
      const sector = sectorKeys[d.sector],
        status = stageKeys[d.status];
      const low = d.range?.low ?? null,
        high = d.range?.high ?? null,
        icon = d.iconKey ?? null;
      if (d.id)
        await checked(
          tx,
          sql`update climate_action set title=${d.title},sector=${sector},status=${status},annual_reduction=${d.amount},reduction_low=${low},reduction_high=${high},icon_key=${icon},start_year=${d.year} where id=${d.id} and city_id=${city} returning id`,
        );
      else
        await tx.execute(
          sql`insert into climate_action(city_id,title,sector,status,annual_reduction,reduction_low,reduction_high,start_year,icon_key,confirmation_id,source_text) values(${city},${d.title},${sector},${status},${d.amount},${low},${high},${d.year},${icon},${d.confirmation},${d.source || null}) on conflict(city_id,confirmation_id) do nothing`,
        );
    });
    refresh();
  });
}
export async function removeAction(cityId: number, actionId: number) {
  return handle(async () => {
    const city = cityID.parse(cityId),
      id = cityID.parse(actionId);
    await access(await ticket(), city, (tx) =>
      checked(
        tx,
        sql`delete from climate_action where city_id=${city} and id=${id} returning id`,
      ),
    );
    refresh();
  });
}
export async function saveCity(id: number | null, input: unknown) {
  return handle(async () => {
    const c = citySchema.parse(input),
      city = cityID.nullable().parse(id);
    const newId = await access(await ticket(), city, async (tx, actor) => {
      if (city === null) {
        if (!actor.is_super)
          throw new UserError("Only a super admin can create cities.");
        return checked(
          tx,
          sql`insert into city(name,region,baseline_emissions,target_year) values(${c.name},${c.region},${c.baseline},${c.year}) returning id`,
        );
      }
      const location = actor.is_super
        ? sql`name=${c.name},region=${c.region},`
        : sql``;
      return checked(
        tx,
        sql`update city set ${location}baseline_emissions=${c.baseline},target_year=${c.year} where id=${city} returning id`,
      );
    });
    refresh(true);
    return newId;
  });
}
export async function manageStaff(raw: unknown) {
  return handle(async () => {
    const a = staffSchema.parse(raw);
    await access(await ticket(), null, async (tx, actor) => {
      if (!actor.is_super)
        throw new UserError("Only a super admin can manage accounts.");
      const hash = a.password ? await hashPassword(a.password) : null;
      if (a.id) {
        const password = hash ? sql`,password_hash=${hash}` : sql``;
        await checked(
          tx,
          sql`update staff_account set email=${a.email},city_id=${a.city},active=${a.active} ${password} where id=${a.id} and role='city_admin' returning id`,
        );
      } else
        await checked(
          tx,
          sql`insert into staff_account(email,city_id,active,password_hash) values(${a.email},${a.city},${a.active},${hash}) returning id`,
        );
    });
    revalidatePath("/admin");
  });
}
