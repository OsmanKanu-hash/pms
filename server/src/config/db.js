// PostgreSQL connection pool (Supabase). All SQL in the app goes through
// query() or withTransaction(); only *.repository.js files should call them.
import pg from "pg";
import { env } from "./env.js";

// Return DATE columns as "YYYY-MM-DD" strings (not JS Dates, which shift with
// the time zone) and NUMERIC columns as numbers (not strings).
pg.types.setTypeParser(1082, (value) => value);
pg.types.setTypeParser(1700, (value) => Number(value));

let pool;

export function isDatabaseConfigured() {
  return Boolean(env.databaseUrl);
}

function getPool() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is not set. Copy server/.env.example to server/.env and fill it in.");
  }
  if (!pool) {
    pool = new pg.Pool({
      connectionString: env.databaseUrl,
      // Supabase requires TLS. Its certificate is signed by Supabase's own CA,
      // which Node does not trust by default; to verify it, download the CA from
      // the Supabase dashboard (Database -> Settings -> SSL) and pass it as `ca`.
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30_000,
      // Without these, a connection that stalls on a slow or dropped link would
      // leave the request (and the page waiting on it) hanging forever.
      connectionTimeoutMillis: 10_000,
      query_timeout: 20_000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10_000,
    });
    pool.on("error", (error) => console.error("Database pool error:", error.message));
  }
  return pool;
}

export function query(text, params) {
  return getPool().query(text, params);
}

// Default executor for repositories. Inside withTransaction, pass the
// transaction's client instead so the queries share the transaction.
export const db = { query };

// Runs fn(client) inside BEGIN/COMMIT, rolling back if it throws.
export async function withTransaction(fn) {
  const client = await getPool().connect();
  let isBroken = false;
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      isBroken = true; // the connection itself failed; do not reuse it
    }
    throw error;
  } finally {
    client.release(isBroken); // true closes the connection instead of returning it to the pool
  }
}

export async function closePool() {
  if (pool) await pool.end();
  pool = undefined;
}
