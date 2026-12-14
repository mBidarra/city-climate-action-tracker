const { Client } = require("pg");
const assert = require("node:assert/strict");
if (!process.env.DATABASE_URL) process.loadEnvFile(".env");
const url = new URL(process.env.DATABASE_URL);
if (!["127.0.0.1", "localhost"].includes(url.hostname))
  throw Error("Use a local test database");
const db = new Client({ connectionString: url.toString() });
async function forbidden(query, args = []) {
  await db.query("savepoint check_access");
  await assert.rejects(db.query(query, args), (e) => e.code === "42501");
  await db.query("rollback to savepoint check_access");
}
async function run() {
  await db.connect();
  try {
    await db.query("begin");
    const first = (
      await db.query(
        "insert into city(name,region,target_year,baseline_emissions) values($1,'Test',2035,10000) returning id",
        [crypto.randomUUID()],
      )
    ).rows[0].id;
    const second = (
      await db.query(
        "insert into city(name,region,target_year,baseline_emissions) values($1,'Test',2036,10000) returning id",
        [crypto.randomUUID()],
      )
    ).rows[0].id;
    const email = crypto.randomUUID() + "@test.example";
    const lead = crypto.randomUUID() + "@test.example";
    await db.query(
      "insert into staff_account(email,role,password_hash) values($1,'super_admin','invalid')",
      [lead],
    );
    await db.query("set local role tracker_identity");
    const sign = async (email) =>
      (
        await db.query("select tracker_private.issue_session($1) token", [
          email,
        ])
      ).rows[0].token;
    const t = await sign(lead);
    const bind = async (token) => {
      await db.query("set local role tracker_staff");
      await db.query("select set_config('tracker.ticket',$1,true)", [token]);
    };
    await bind(t);
    await db.query(
      "insert into staff_account(email,city_id,password_hash,active) values($1,$2,'invalid',true)",
      [email, first],
    );
    await db.query("set local role tracker_identity");
    const scoped = await sign(email);
    await bind(scoped);
    const cities = async () =>
      (await db.query("select id from city order by id")).rows.map((r) => r.id);
    assert.deepEqual(await cities(), [first]);
    await forbidden("select password_hash from staff_account");
    await forbidden(
      "insert into city(name,target_year,baseline_emissions) values('Third',2040,50000)",
    );
    await forbidden("update city set name='Renamed' where id=$1", [first]);
    await db.query("update city set target_year=2040 where id=$1", [first]);
    const save =
      "insert into climate_action(city_id,title,sector,status,start_year,annual_reduction,confirmation_id,source_text) values($1,'Trial','waste','planned',2029,10,gen_random_uuid(),'private')";
    await forbidden(save, [second]);
    await db.query(save, [first]);
    await db.query("set local role tracker_reader");
    assert.equal(
      (
        await db.query("select * from published_action where city_id=$1", [
          first,
        ])
      ).rowCount,
      1,
    );
    await forbidden("select source_text from climate_action");
    await forbidden("select email from staff_account");
    await bind(t);
    await db.query("update staff_account set city_id=$1 where email=$2", [
      second,
      email,
    ]);
    await bind(scoped);
    assert.deepEqual(await cities(), []);
    await db.query("set local role tracker_identity");
    const reassigned = await sign(email);
    await bind(reassigned);
    assert.deepEqual(await cities(), [second]);
    await bind(t);
    await db.query("update staff_account set active=false where email=$1", [
      email,
    ]);
    await bind(reassigned);
    assert.deepEqual(await cities(), []);
    console.log(
      "PostgreSQL role, private fields, creation, assignment and revocation checks passed.",
    );
  } finally {
    await db.query("rollback");
    await db.end();
  }
}
run().catch((e) => {
  console.error(e.code || e.name, e.message.slice(0, 128));
  process.exitCode = 1;
});
