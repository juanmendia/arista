import { readdir, readFile } from "node:fs/promises";
import type { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { pgClientConfig, pgPoolConfig } from "./pg-config";
import {
  databaseUrl,
  isBuildPhase,
  isProductionRuntime,
  migrationDatabaseUrl,
  requireDatabaseUrl,
} from "./runtime";

type Queryable = {
  query: <T>(text: string, params?: unknown[]) => Promise<{ rows: T[] }>;
};

const cache = globalThis as unknown as {
  dbPool?: pg.Pool;
  dbPoolUrl?: string;
  dbLocal?: Promise<PGlite>;
  dbReady?: Promise<void>;
  dbQueue?: Promise<unknown>;
};

async function migrationFiles(): Promise<string[]> {
  return (await readdir("migrations").catch(() => []))
    .filter((f) => f.endsWith(".sql") && f !== "supabase.sql")
    .sort();
}

function runtimePool(): pg.Pool {
  const url = requireDatabaseUrl();
  if (!cache.dbPool || cache.dbPoolUrl !== url) {
    cache.dbPool = new pg.Pool(pgPoolConfig(url));
    cache.dbPoolUrl = url;
  }
  return cache.dbPool;
}

async function ensurePostgresSchema(): Promise<void> {
  const url = migrationDatabaseUrl();
  if (!url) requireDatabaseUrl();
  const client = new pg.Client(pgClientConfig(url));
  await client.connect();
  try {
    await client.query("set lock_timeout = '60s'");
    await client.query("select pg_advisory_lock(7272741)");
    await client.query(
      "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
    );
    const done = new Set(
      (await client.query<{ name: string }>("select name from schema_migrations")).rows.map(
        (r) => r.name,
      ),
    );
    for (const file of (await migrationFiles()).filter((f) => !done.has(f))) {
      await client.query("begin");
      try {
        await client.query(await readFile(`migrations/${file}`, "utf8"));
        await client.query("insert into schema_migrations (name) values ($1)", [file]);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
  } finally {
    await client.query("select pg_advisory_unlock(7272741)").catch(() => undefined);
    await client.end().catch(() => undefined);
  }
}

async function ready(): Promise<void> {
  if (databaseUrl() === "") return;
  cache.dbReady ??= ensurePostgresSchema().catch((error: unknown) => {
    cache.dbReady = undefined;
    throw error;
  });
  await cache.dbReady;
}

function enqueueLocal<T>(work: () => Promise<T>): Promise<T> {
  const previous = cache.dbQueue ?? Promise.resolve();
  const next = previous.then(work, work);
  cache.dbQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function assertDatabaseAvailable(): void {
  if (databaseUrl() !== "") return;
  if (isProductionRuntime() && !isBuildPhase()) {
    requireDatabaseUrl();
  }
  if (isProductionRuntime() && isBuildPhase()) {
    throw new Error(
      "DATABASE_URL es obligatoria en producción/Vercel. El build no usa PGlite ni escribe .pglite.",
    );
  }
}

export async function sqlCore<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl() !== "") {
    await ready();
    return (await runtimePool().query(text, params)).rows as T[];
  }
  assertDatabaseAvailable();
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  const db = await cache.dbLocal;
  return enqueueLocal(async () => (await db.query<T>(text, params)).rows);
}

export async function withTxCore<T>(fn: (q: typeof sqlCore) => Promise<T>): Promise<T> {
  if (databaseUrl() !== "") {
    await ready();
    const client = await runtimePool().connect();
    const q = (async <R>(text: string, params: unknown[] = []) =>
      (await client.query(text, params)).rows as R[]) as typeof sqlCore;
    try {
      await client.query("begin");
      const result = await fn(q);
      await client.query("commit");
      return result;
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  }
  assertDatabaseAvailable();
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  const db = await cache.dbLocal;
  return enqueueLocal(() =>
    db.transaction(async (tx) => {
      const q = (async <R>(text: string, params: unknown[] = []) =>
        (await (tx as unknown as Queryable).query<R>(text, params)).rows) as typeof sqlCore;
      return fn(q);
    }),
  );
}

async function startLocal(): Promise<PGlite> {
  if (isProductionRuntime()) {
    throw new Error(
      "DATABASE_URL es obligatoria en producción/Vercel. PGlite y .pglite solo se usan en desarrollo local y tests.",
    );
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite(".pglite");
  try {
    await db.exec("create table if not exists schema_migrations (name text primary key)");
    const done = new Set(
      (await db.query<{ name: string }>("select name from schema_migrations")).rows.map(
        (r) => r.name,
      ),
    );
    const files = await migrationFiles();
    for (const file of files.filter((f) => !done.has(f))) {
      const migration = await readFile(`migrations/${file}`, "utf8");
      await db.transaction(async (tx) => {
        await tx.exec(migration);
        await tx.query("insert into schema_migrations (name) values ($1)", [file]);
      });
    }
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}
