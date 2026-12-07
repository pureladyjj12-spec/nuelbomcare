import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const { PGlite } = await import(
  process.env.PGLITE_MODULE || "@electric-sql/pglite"
);
const db = new PGlite();
await db.exec(
  await readFile(new URL("../database/setup.sql", import.meta.url), "utf8"),
);
await db.exec(
  "SET ROLE nuelbom_member; SET app.firebase_uid='demo-a'; INSERT INTO nuelbom.profiles VALUES ('demo-a','A'); INSERT INTO nuelbom.favorites VALUES ('demo-a','hands'); INSERT INTO nuelbom.user_preferences VALUES ('demo-a',2); INSERT INTO nuelbom.activity_logs VALUES ('demo-a','2026-12-03.mood','2026-12-03','mood',null,3,1);",
);
await db.exec(
  "SET app.firebase_uid='demo-b'; INSERT INTO nuelbom.profiles VALUES ('demo-b','B');",
);
for (const t of [
  "profiles",
  "favorites",
  "user_preferences",
  "activity_logs",
]) {
  assert.deepEqual(
    (await db.query("SELECT * FROM nuelbom." + t + " WHERE uid='demo-a'")).rows,
    [],
  );
  assert.equal(
    (
      await db.query(
        "UPDATE nuelbom." + t + " SET uid='demo-b' WHERE uid='demo-a'",
      )
    ).affectedRows,
    0,
  );
  assert.equal(
    (await db.query("DELETE FROM nuelbom." + t + " WHERE uid='demo-a'"))
      .affectedRows,
    0,
  );
}
await assert.rejects(
  db.exec("INSERT INTO nuelbom.favorites VALUES ('demo-a','chair')"),
);
await db.exec(
  "SET app.firebase_uid='demo-a'; DELETE FROM nuelbom.profiles WHERE uid='demo-a'; RESET ROLE;",
);
for (const t of ["profiles", "favorites", "user_preferences", "activity_logs"])
  assert.deepEqual(
    (await db.query("SELECT * FROM nuelbom." + t + " WHERE uid='demo-a'")).rows,
    [],
  );
assert.equal(
  (await db.query("SELECT count(*) AS count FROM nuelbom.profiles")).rows[0]
    .count,
  1,
);
await db.close();
console.log("PASS PostgreSQL DDL, four RLS policies and cascade delete");
