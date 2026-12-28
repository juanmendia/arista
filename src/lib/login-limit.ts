import { sql } from "./db";
import { newId } from "./ids";

const WINDOW_MINUTES = 15;
const MAX_EMAIL_FAILURES = 5;
const MAX_IP_FAILURES = 20;

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  return forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim() || "";
}

export async function loginBlocked(email: string, ip: string): Promise<boolean> {
  await sql("delete from login_intentos where created_at < now() - ($1 || ' minutes')::interval", [
    String(WINDOW_MINUTES),
  ]);
  const emailRows = await sql<{ n: string | number }>(
    `select count(*)::int as n from login_intentos
     where email = $1 and created_at >= now() - ($2 || ' minutes')::interval`,
    [email, String(WINDOW_MINUTES)],
  );
  if (Number(emailRows[0]?.n ?? 0) >= MAX_EMAIL_FAILURES) return true;
  if (!ip) return false;
  const ipRows = await sql<{ n: string | number }>(
    `select count(*)::int as n from login_intentos
     where ip = $1 and created_at >= now() - ($2 || ' minutes')::interval`,
    [ip, String(WINDOW_MINUTES)],
  );
  return Number(ipRows[0]?.n ?? 0) >= MAX_IP_FAILURES;
}

export async function recordLoginFailure(email: string, ip: string): Promise<void> {
  await sql("insert into login_intentos (id, email, ip) values ($1, $2, $3)", [newId(), email, ip]);
}

export async function clearLoginFailures(email: string): Promise<void> {
  await sql("delete from login_intentos where email = $1", [email]);
}
