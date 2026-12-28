export type EnvMap = Record<string, string | undefined>;

export function isBuildPhase(env: EnvMap = process.env): boolean {
  return env.npm_lifecycle_event === "build" || env.NEXT_PHASE === "phase-production-build";
}

export function isVercel(env: EnvMap = process.env): boolean {
  return env.VERCEL === "1";
}

export function isPublishedApp(env: EnvMap = process.env): boolean {
  return (env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

/** Production, Vercel, or a published host: no local disk database or uploads. */
export function isProductionRuntime(env: EnvMap = process.env): boolean {
  return env.NODE_ENV === "production" || isVercel(env) || isPublishedApp(env);
}

export function databaseUrl(env: EnvMap = process.env): string {
  return env.DATABASE_URL?.trim() ?? "";
}

export function migrationDatabaseUrl(env: EnvMap = process.env): string {
  return env.DATABASE_URL_UNPOOLED?.trim() || databaseUrl(env);
}

export function requireDatabaseUrl(env: EnvMap = process.env): string {
  const url = databaseUrl(env);
  if (url) return url;
  throw new Error(
    "DATABASE_URL es obligatoria en producción/Vercel. Configurá la cadena de Postgres de Supabase (pooler, puerto 6543).",
  );
}
