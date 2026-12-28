import type { PoolConfig } from "pg";
import { isVercel, type EnvMap } from "./runtime";

function hostnameOf(connectionString: string): string {
  try {
    return new URL(connectionString).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function isLocalDatabaseHost(connectionString: string): boolean {
  const host = hostnameOf(connectionString);
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

export function isSupabaseHost(connectionString: string): boolean {
  const host = hostnameOf(connectionString);
  return (
    host.endsWith(".supabase.co") ||
    host.endsWith(".supabase.com") ||
    host.endsWith(".pooler.supabase.com")
  );
}

export function isTransactionPooler(connectionString: string): boolean {
  try {
    const url = new URL(connectionString);
    return url.port === "6543" || url.searchParams.get("pgbouncer") === "true";
  } catch {
    return /:6543\b/.test(connectionString) || /pgbouncer=true/i.test(connectionString);
  }
}

export function wantsSsl(connectionString: string, env: EnvMap = process.env): boolean {
  if (/sslmode=disable/i.test(connectionString)) return false;
  if (env.PGSSLMODE === "disable") return false;
  if (/sslmode=(require|verify-ca|verify-full|prefer)/i.test(connectionString)) return true;
  if (env.PGSSLMODE === "require") return true;
  if (isSupabaseHost(connectionString)) return true;
  if (isVercel(env) && !isLocalDatabaseHost(connectionString)) return true;
  if (env.NODE_ENV === "production" && !isLocalDatabaseHost(connectionString)) return true;
  return false;
}

export function pgPoolConfig(
  connectionString: string,
  env: EnvMap = process.env,
): PoolConfig {
  const serverless = isVercel(env);
  return {
    connectionString,
    max: serverless ? 1 : 5,
    idleTimeoutMillis: serverless ? 10_000 : 30_000,
    connectionTimeoutMillis: 15_000,
    allowExitOnIdle: serverless,
    keepAlive: true,
    ssl: wantsSsl(connectionString, env) ? { rejectUnauthorized: false } : undefined,
  };
}

export function pgClientConfig(
  connectionString: string,
  env: EnvMap = process.env,
): PoolConfig {
  return {
    connectionString,
    connectionTimeoutMillis: 15_000,
    ssl: wantsSsl(connectionString, env) ? { rejectUnauthorized: false } : undefined,
  };
}
