// Applies every .sql file in db/migrations that has not been applied yet, in
// file-name order, each inside its own transaction. Run with "npm run migrate".
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { closePool, query, withTransaction } from "../src/config/db.js";

const MIGRATIONS_DIR = fileURLToPath(new URL("./migrations", import.meta.url));

async function main() {
  await query(`
    create table if not exists schema_migrations (
      name       text primary key,
      applied_at timestamptz not null default now()
    )
  `);
  await query("alter table schema_migrations enable row level security");

  const applied = new Set((await query("select name from schema_migrations")).rows.map((row) => row.name));
  const files = (await readdir(MIGRATIONS_DIR)).filter((file) => file.endsWith(".sql")).sort();

  let count = 0;
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(`${MIGRATIONS_DIR}/${file}`, "utf8");
    await withTransaction(async (client) => {
      await client.query(sql);
      await client.query("insert into schema_migrations (name) values ($1)", [file]);
    });
    console.log(`Applied ${file}`);
    count += 1;
  }
  console.log(count ? `Done: ${count} migration(s) applied.` : "Database is already up to date.");
}

main()
  .catch((error) => {
    console.error("Migration failed:", error.message);
    process.exitCode = 1;
  })
  .finally(closePool);
