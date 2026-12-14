import { Client } from "pg";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { hashPassword } from "../src/password";
import { sectorKeys, stageKeys } from "../src/coverage";
import { demoActions, demoCity } from "./demo.mjs";

async function setup() {
  if (!process.env.DATABASE_URL && !process.env.DATABASE_URL_UNPOOLED)
    process.loadEnvFile(".env");
  const connectionString = (
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
  )?.replace("sslmode=require", "sslmode=verify-full");
  if (!connectionString) throw new Error("Set DATABASE_URL first");
  const db = new Client({ connectionString });
  await db.connect();
  try {
    await db.query("begin");
    await db.query("select pg_advisory_xact_lock(106391)");
    await db.query(
      "create table if not exists oef_migration (version int primary key, applied_at timestamptz default now())",
    );
    if (
      !(await db.query("select 1 from oef_migration where version=1")).rowCount
    ) {
      await db.query(readFileSync("db/001.sql", "utf8"));
      await db.query("insert into oef_migration(version) values(1)");
    }
    if (
      !(await db.query("select id from staff_account where role='super_admin'"))
        .rowCount
    ) {
      const email = z
        .email()
        .parse(process.env.ADMIN_EMAIL?.trim().toLowerCase());
      const hash = await hashPassword(
        z.string().min(14).max(128).parse(process.env.ADMIN_PASSWORD),
      );
      await db.query(
        "insert into staff_account(email,role,password_hash) values($1,'super_admin',$2)",
        [email, hash],
      );
    }
    if (
      process.env.SEED_DEMO === "true" &&
      !(await db.query("select id from city limit 1")).rowCount
    ) {
      for (const c of [
        { ...demoCity, region: "North Valley", actions: demoActions },
        {
          name: "Riverside",
          region: "East District",
          baseline: 240000,
          year: 2040,
          actions: [
            {
              title: "Electric school buses",
              sector: 0,
              status: 2,
              amount: 9000,
              year: 2024,
            },
            {
              title: "Solar roofs on schools",
              sector: 1,
              status: 1,
              amount: 15000,
              year: 2026,
            },
          ],
        },
        {
          name: "Greenville",
          region: "South Valley",
          baseline: 150000,
          year: 2045,
          actions: [],
        },
      ]) {
        const id = (
          await db.query(
            "insert into city(name,region,baseline_emissions,target_year) values($1,$2,$3,$4) returning id",
            [c.name, c.region, c.baseline, c.year],
          )
        ).rows[0].id;
        for (const a of [...c.actions].reverse())
          await db.query(
            "insert into climate_action(city_id,title,sector,status,start_year,annual_reduction,confirmation_id) values($1,$2,$3,$4,$5,$6,gen_random_uuid())",
            [
              id,
              a.title,
              sectorKeys[Number(a.sector)],
              stageKeys[Number(a.status)],
              a.year,
              a.amount,
            ],
          );
        if (c.region === "North Valley" && process.env.CITY_ADMIN_PASSWORD) {
          const hash = await hashPassword(
            z.string().min(14).max(128).parse(process.env.CITY_ADMIN_PASSWORD),
          );
          await db.query(
            "insert into staff_account(email,city_id,password_hash) values('team@climate.example',$1,$2)",
            [id, hash],
          );
        }
      }
    }
    await db.query("commit");
    console.log(
      "Database initialized. Existing data and credentials preserved.",
    );
  } catch (e) {
    await db.query("rollback");
    throw e;
  } finally {
    await db.end();
  }
}
setup().catch((e) => {
  console.error(
    "Setup failed",
    e.code ?? e.name,
    e instanceof z.ZodError
      ? "Check bootstrap email and password requirements."
      : e.message?.slice(0, 130),
  );
  process.exitCode = 1;
});
