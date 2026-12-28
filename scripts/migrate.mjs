import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

function hostnameOf(connectionString) {
  try {
    return new URL(connectionString).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function isLocalDatabaseHost(connectionString) {
  const host = hostnameOf(connectionString);
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

function isSupabaseHost(connectionString) {
  const host = hostnameOf(connectionString);
  return (
    host.endsWith(".supabase.co") ||
    host.endsWith(".supabase.com") ||
    host.endsWith(".pooler.supabase.com")
  );
}

function wantsSsl(connectionString) {
  if (/sslmode=disable/i.test(connectionString)) return false;
  if (process.env.PGSSLMODE === "disable") return false;
  if (/sslmode=(require|verify-ca|verify-full|prefer)/i.test(connectionString)) return true;
  if (process.env.PGSSLMODE === "require") return true;
  if (isSupabaseHost(connectionString)) return true;
  if (process.env.VERCEL === "1" && !isLocalDatabaseHost(connectionString)) return true;
  if (process.env.NODE_ENV === "production" && !isLocalDatabaseHost(connectionString)) return true;
  return false;
}

const runtimeUrl = process.env.DATABASE_URL?.trim() ?? "";
const url = process.env.DATABASE_URL_UNPOOLED?.trim() || runtimeUrl;
const requireUrl = process.argv.includes("--require-url");
const files = (await readdir("migrations").catch(() => []))
  .filter((f) => f.endsWith(".sql") && f !== "supabase.sql")
  .sort();

if (url === "") {
  if (requireUrl) {
    console.error(
      "db:migrate: falta DATABASE_URL. En Supabase usá la conexión directa o el session pooler (puerto 5432) en DATABASE_URL_UNPOOLED, o DATABASE_URL.",
    );
    process.exit(1);
  }
  console.log("migrate: nothing to do");
  process.exit(0);
}

if (files.length === 0) {
  console.log("migrate: nothing to do");
  process.exit(0);
}

if (/:6543\b/.test(url) && !(process.env.DATABASE_URL_UNPOOLED?.trim())) {
  console.warn(
    "migrate: estás usando el transaction pooler (6543). Para migraciones en Supabase conviene DATABASE_URL_UNPOOLED con puerto 5432.",
  );
}

const client = new pg.Client({
  connectionString: url,
  connectionTimeoutMillis: 15_000,
  ssl: wantsSsl(url) ? { rejectUnauthorized: false } : undefined,
});
await client.connect();
try {
  await client.query("set lock_timeout = '60s'");
  await client.query("select pg_advisory_lock(7272741)");
  await client.query(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const done = new Set(
    (await client.query("select name from schema_migrations")).rows.map((r) => r.name),
  );
  for (const file of files.filter((f) => !done.has(f))) {
    await client.query("begin");
    try {
      await client.query(await readFile(`migrations/${file}`, "utf8"));
      await client.query("insert into schema_migrations (name) values ($1)", [file]);
      await client.query("commit");
      console.log(`migrate: applied ${file}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }
  if (files.every((file) => done.has(file))) {
    console.log("migrate: already up to date");
  }
} finally {
  await client.query("select pg_advisory_unlock(7272741)").catch(() => undefined);
  await client.end();
}
