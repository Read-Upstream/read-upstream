// Applies supabase/migrations/*.sql to the production database during the
// Vercel production build, so nobody has to paste SQL into Supabase.
// It runs only when VERCEL_ENV=production and a Postgres URL is present (the
// Vercel <-> Supabase integration sets POSTGRES_URL_NON_POOLING). Elsewhere
// (local, CI, previews) it does nothing.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const url = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
if (process.env.VERCEL_ENV !== "production" || !url) {
  console.log("migrate: skipped (not a production build with a database URL)");
  process.exit(0);
}

const dir = path.join(process.cwd(), "supabase", "migrations");
const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();

// Supabase's certificate chain isn't in Node's store; the connection is still encrypted.
const conn = new URL(url);
conn.searchParams.delete("sslmode");
conn.searchParams.delete("supa");
const client = new pg.Client({ connectionString: conn.toString(), ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(
    "create table if not exists public._migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  await client.query("alter table public._migrations enable row level security");
  await client.query("revoke all on public._migrations from anon, authenticated");
  const done = new Set((await client.query("select name from public._migrations")).rows.map((r) => r.name));
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = await readFile(path.join(dir, f), "utf8");
    console.log(`migrate: applying ${f}`);
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query("insert into public._migrations (name) values ($1)", [f]);
      await client.query("commit");
    } catch (e) {
      await client.query("rollback");
      throw new Error(`migrate: ${f} failed: ${e.message}`);
    }
  }
  console.log("migrate: up to date");
} finally {
  await client.end();
}
