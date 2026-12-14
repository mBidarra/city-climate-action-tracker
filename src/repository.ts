import "server-only";
import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql, type SQL } from "drizzle-orm";
import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { sectorKeys, stageKeys, summarizePlan } from "./coverage";
import { actionRead, reportRead, ticket as ticketSchema } from "./contracts";
import { matches } from "./password";

const globalDb = globalThis as typeof globalThis & { oefPool?: Pool };
const pool = (globalDb.oefPool ??= new Pool({
  connectionString: process.env.DATABASE_URL?.replace(
    "sslmode=require",
    "sslmode=verify-full",
  ),
  max: 4,
  idleTimeoutMillis: 8000,
  connectionTimeoutMillis: 8000,
  allowExitOnIdle: true,
}));
if (pool.listenerCount("error") === 0) {
  pool.on("error", () => console.warn("Idle database connection closed"));
  if (process.env.VERCEL) attachDatabasePool(pool);
}
const db = drizzle(pool);
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export class UserError extends Error {}
export type Actor = {
  actor_id: string;
  is_super: boolean;
  home_city: number | null;
};

export async function access<T>(
  token: string | undefined,
  city: number | null,
  callback: (tx: Tx, actor: Actor) => Promise<T>,
) {
  if (!ticketSchema.safeParse(token).success)
    throw new UserError("Sign in again to continue.");
  return db.transaction(async (tx) => {
    await tx.execute(sql`set local role tracker_staff`);
    await tx.execute(sql`select set_config('tracker.ticket',${token},true)`);
    const [actor] = (
      await tx.execute<Actor>(sql`select * from tracker_private.actor()`)
    ).rows;
    if (!actor)
      throw new UserError("Session expired. Sign in again to continue.");
    if (city !== null && !actor.is_super && city !== actor.home_city)
      throw new UserError("City unavailable.");
    return callback(tx, actor);
  });
}
function identity<T>(work: (tx: Tx) => Promise<T>) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`set local role tracker_identity`);
    return work(tx);
  });
}
export async function consume(key: string, limit: number) {
  const hash = createHash("sha256").update(key).digest("hex");
  return identity(async (tx) => {
    await tx.execute(
      sql`delete from tracker_private.usage_window where started < now()-interval '1 day'`,
    );
    const r =
      await tx.execute(sql`insert into tracker_private.usage_window as u(bucket) values (${hash})
     on conflict (bucket) do update set
     hits=case when u.started<now()-interval '10 minutes' then 1 else u.hits+1 end,
     started=case when u.started<now()-interval '10 minutes' then now() else u.started end
     returning hits`);
    return Number(r.rows[0].hits) <= limit;
  });
}
export async function authenticate(email: string, password: string) {
  const hash = await identity(
    async (tx) =>
      (
        await tx.execute<{ password_hash: string }>(
          sql`select password_hash from staff_account where email=${email} and active`,
        )
      ).rows[0]?.password_hash,
  );
  if (!(await matches(password, hash))) return null;
  return identity(async (tx) => {
    await tx.execute(
      sql`delete from tracker_private.sign_in where expires_at<=now()`,
    );
    const r = await tx.execute<{ token: string }>(
      sql`select tracker_private.issue_session(email) as token from staff_account where email=${email} and password_hash=${hash} and active`,
    );
    return r.rows[0]?.token ?? null;
  });
}
export async function revoke(token?: string) {
  if (ticketSchema.safeParse(token).success)
    await identity((tx) =>
      tx.execute(sql`select tracker_private.revoke_session(${token}::uuid)`),
    );
}

type City = {
  id: number;
  name: string;
  region: string;
  baseline: number;
  year: number;
};
type Account = {
  id: string;
  email: string;
  city: number | null;
  super: boolean;
  active: boolean;
};
type ActionRow = {
  id: number;
  title: string;
  sector: (typeof sectorKeys)[number];
  status: (typeof stageKeys)[number];
  year: number;
  amount: number | null;
  low: number | null;
  high: number | null;
  iconKey: string | null;
  source?: string;
};
async function listCities(tx: Tx, staff: boolean) {
  const table = staff ? sql`city` : sql`published_city`;
  return (
    await tx.execute<City>(
      sql`select id,name,region,baseline_emissions::float8 as baseline,target_year as year from ${table} order by name,region`,
    )
  ).rows;
}
async function actions(tx: Tx, id: number, staff: boolean) {
  const table = staff ? sql`climate_action` : sql`published_action`;
  const priv = staff ? sql`,source_text as source` : sql``;
  const rows = (
    await tx.execute<ActionRow>(sql`select id,title,sector,status,start_year as year,icon_key as "iconKey",
  annual_reduction::float8 as amount,reduction_low::float8 as low,reduction_high::float8 as high ${priv} from ${table} where city_id=${id} order by id desc`)
  ).rows;
  return rows.map((r) => {
    const view = actionRead.parse({
      ...r,
      sector: sectorKeys.indexOf(r.sector),
      status: stageKeys.indexOf(r.status),
      range: r.low === null ? null : { low: r.low, high: r.high },
    });
    return staff ? { ...view, source: r.source ?? "" } : view;
  });
}
export const publicCities = unstable_cache(
  () =>
    db.transaction(async (tx) => {
      await tx.execute(sql`set local role tracker_reader`);
      return listCities(tx, false);
    }),
  ["city-index"],
  { tags: ["cities"], revalidate: 300 },
);
export const publicReport = unstable_cache(
  (id: number) =>
    db.transaction(async (tx) => {
      await tx.execute(sql`set local role tracker_reader`);
      const city = (
        await tx.execute<City>(
          sql`select id,name,region,baseline_emissions::float8 as baseline,target_year as year from published_city where id=${id}`,
        )
      ).rows[0];
      if (!city) return null;
      const report = reportRead.parse({
        ...city,
        actions: await actions(tx, id, false),
      });
      const summary = summarizePlan(
        { baselineEmissions: city.baseline, targetYear: city.year },
        report.actions.map((a) => ({
          title: a.title,
          sector: sectorKeys[a.sector],
          status: stageKeys[a.status],
          startYear: a.year,
          annualReduction: a.range ?? a.amount!,
        })),
      );
      return { ...report, summary };
    }),
  ["city-report"],
  { tags: ["reports"], revalidate: 300 },
);

export async function teamState(
  token: string | undefined,
  selected: number | null,
) {
  return access(token, null, async (tx, actor) => {
    const cities = await listCities(tx, true);
    const city = cities.find((c) => c.id === selected) ?? cities[0] ?? null;
    const accounts = actor.is_super
      ? (
          await tx.execute<Account>(
            sql`select id,email,city_id as city,role='super_admin' as "super",active from staff_account order by email`,
          )
        ).rows
      : [];
    return {
      cities,
      accounts,
      superAdmin: actor.is_super,
      actorId: actor.actor_id,
      city,
      records: city ? await actions(tx, city.id, true) : [],
    };
  });
}
export async function checked(tx: Tx, statement: SQL) {
  const r = await tx.execute(statement);
  if (!r.rowCount)
    throw new UserError("Record unavailable. Refresh and try again.");
  return r.rows[0]?.id as number;
}
