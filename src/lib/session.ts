import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "./db";
import { newId } from "./ids";
import { cupoDe, type CuentaEstado, type PlanId } from "./plans";

export const CUENTA_COOKIE = "arista_cuenta";
export const SESSION_COOKIE = "arista_sesion";

export type Role = "admin" | "owner";

export type Usuario = {
  id: string;
  identity_sub: string | null;
  email: string;
  nombre: string;
  role: Role;
};

export type Cuenta = {
  id: string;
  usuario_id: string;
  plan: PlanId;
  trial_ends_at: string | null;
  estado: CuentaEstado;
  nombre_profesional: string;
  whatsapp: string;
  es_demo: boolean;
  medio_pago: string | null;
};

const SESSION_DAYS = 30;

export async function createSession(usuarioId: string): Promise<string> {
  const id = newId() + newId();
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString();
  await sql("insert into sesiones (id, usuario_id, expires_at) values ($1, $2, $3)", [
    id,
    usuarioId,
    expires,
  ]);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, signSession(id), cookieOptions(SESSION_DAYS * 86_400));
  return id;
}

export async function destroySession() {
  const jar = await cookies();
  const token = readSessionId(jar.get(SESSION_COOKIE)?.value);
  if (token) await sql("delete from sesiones where id = $1", [token]);
  jar.delete(SESSION_COOKIE);
  jar.delete(CUENTA_COOKIE);
}

export async function userFromRequest(request: Request): Promise<Usuario | null> {
  const token = readSessionId(readCookie(request, SESSION_COOKIE) ?? undefined);
  if (!token) return null;
  return userFromToken(token);
}

export async function userFromCookies(): Promise<Usuario | null> {
  const jar = await cookies();
  const token = readSessionId(jar.get(SESSION_COOKIE)?.value);
  if (!token) return null;
  return userFromToken(token);
}

async function userFromToken(token: string): Promise<Usuario | null> {
  const rows = await sql<Usuario>(
    `select u.id, u.identity_sub, u.email, u.nombre, u.role
     from sesiones s
     join usuarios u on u.id = s.usuario_id
     where s.id = $1 and s.expires_at > now()`,
    [token],
  );
  const user = rows[0];
  if (!user) return null;
  return { ...user, role: user.role === "admin" ? "admin" : "owner" };
}

export async function requireUser(request: Request): Promise<Usuario | Response> {
  const user = await userFromRequest(request);
  if (!user) return jsonError("Tenés que iniciar sesión.", 401);
  return user;
}

export async function refreshTrial(cuenta: Cuenta): Promise<Cuenta> {
  if (cuenta.plan !== "trial" || !cuenta.trial_ends_at) return cuenta;
  if (cuenta.estado !== "activa") return cuenta;
  if (new Date(cuenta.trial_ends_at).getTime() > Date.now()) return cuenta;
  await sql("update cuentas set estado = 'solo_lectura' where id = $1", [cuenta.id]);
  return { ...cuenta, estado: "solo_lectura" };
}

export async function listCuentas(usuarioId: string): Promise<Cuenta[]> {
  const rows = await sql<Cuenta>(
    `select id, usuario_id, plan, trial_ends_at, estado, nombre_profesional, whatsapp, es_demo, medio_pago
     from cuentas where usuario_id = $1 order by created_at asc`,
    [usuarioId],
  );
  return Promise.all(rows.map((row) => refreshTrial(normalizeCuenta(row))));
}

export async function getCuentaForUser(user: Usuario, cuentaId: string): Promise<Cuenta | null> {
  const rows = await sql<Cuenta>(
    `select id, usuario_id, plan, trial_ends_at, estado, nombre_profesional, whatsapp, es_demo, medio_pago
     from cuentas where id = $1`,
    [cuentaId],
  );
  const cuenta = rows[0] ? normalizeCuenta(rows[0]) : null;
  if (!cuenta) return null;
  if (user.role !== "admin" && cuenta.usuario_id !== user.id) return null;
  return refreshTrial(cuenta);
}

export async function currentCuenta(user: Usuario): Promise<{
  usuario: Usuario;
  cuenta: Cuenta | null;
  cuentas: Cuenta[];
}> {
  const cuentas =
    user.role === "admin"
      ? await listAllCuentas()
      : await listCuentas(user.id);
  const jar = await cookies();
  const cookieId = jar.get(CUENTA_COOKIE)?.value;
  const cuenta =
    cuentas.find((c) => c.id === cookieId) ??
    (user.role === "admin" ? null : cuentas.find((c) => c.es_demo) ?? cuentas[0] ?? null);
  if (cuenta && cookieId !== cuenta.id) {
    await setCuentaCookie(cuenta.id);
  }
  return { usuario: user, cuenta, cuentas };
}

async function listAllCuentas(): Promise<Cuenta[]> {
  const rows = await sql<Cuenta>(
    `select id, usuario_id, plan, trial_ends_at, estado, nombre_profesional, whatsapp, es_demo, medio_pago
     from cuentas order by created_at asc`,
  );
  return Promise.all(rows.map((row) => refreshTrial(normalizeCuenta(row))));
}

export async function setCuentaCookie(cuentaId: string) {
  const jar = await cookies();
  jar.set(CUENTA_COOKIE, cuentaId, cookieOptions(60 * 60 * 24 * 90));
}

export async function obrasActivas(cuentaId: string): Promise<number> {
  const rows = await sql<{ n: string | number }>(
    "select count(*)::int as n from obras where cuenta_id = $1 and estado = 'activa'",
    [cuentaId],
  );
  return Number(rows[0]?.n ?? 0);
}

export function puedeEscribir(cuenta: Cuenta): boolean {
  return cuenta.estado === "activa";
}

export async function assertCupo(cuenta: Cuenta): Promise<string | null> {
  const activas = await obrasActivas(cuenta.id);
  const cupo = cupoDe(cuenta.plan);
  if (activas >= cupo) {
    return `Llegaste al tope de ${cupo} obra${cupo === 1 ? "" : "s"} activa${cupo === 1 ? "" : "s"} de tu plan. Finalizá una obra para liberar cupo.`;
  }
  return null;
}

function normalizeCuenta(row: Cuenta): Cuenta {
  return {
    ...row,
    es_demo: Boolean(row.es_demo),
    trial_ends_at: row.trial_ends_at ? new Date(row.trial_ends_at).toISOString() : null,
  };
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production" || process.env.VERCEL === "1",
    maxAge,
  };
}

function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim() ?? "";
  if (secret) return secret;
  if (process.env.NODE_ENV === "production" || process.env.VERCEL === "1") {
    throw new Error("SESSION_SECRET is required in production");
  }
  const cache = globalThis as unknown as { devSessionSecret?: string };
  cache.devSessionSecret ??= randomBytes(32).toString("hex");
  return cache.devSessionSecret;
}

function signSession(id: string): string {
  const mac = createHmac("sha256", sessionSecret()).update(id).digest("base64url");
  return `${id}.${mac}`;
}

function readSessionId(raw: string | undefined): string | null {
  if (!raw) return null;
  const dot = raw.lastIndexOf(".");
  if (dot <= 0) return null;
  const id = raw.slice(0, dot);
  const mac = raw.slice(dot + 1);
  const expected = createHmac("sha256", sessionSecret()).update(id).digest("base64url");
  const left = Buffer.from(mac);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  return id;
}

function readCookie(request: Request, name: string): string | null {
  const raw = request.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: noStore() });
}

export function noStore(): HeadersInit {
  return { "cache-control": "private, no-store" };
}
