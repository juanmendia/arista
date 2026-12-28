export const runtime = "nodejs";

import { sql } from "@/lib/db";
import {
  clearLoginFailures,
  clientIp,
  loginBlocked,
  recordLoginFailure,
} from "@/lib/login-limit";
import { verifyPassword } from "@/lib/password";
import { createSession, jsonError, noStore } from "@/lib/session";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    password?: string;
  } | null;
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  if (!email || !password) return jsonError("Completá correo y contraseña.", 400);

  const ip = clientIp(request);
  if (await loginBlocked(email, ip)) {
    return jsonError("Demasiados intentos. Esperá unos minutos y volvé a probar.", 429);
  }

  const rows = await sql<{ id: string; password_hash: string | null; role: string }>(
    "select id, password_hash, role from usuarios where email = $1",
    [email],
  );
  const user = rows[0];
  if (!user?.password_hash || !verifyPassword(password, user.password_hash)) {
    await recordLoginFailure(email, ip);
    return jsonError("Correo o contraseña incorrectos.", 401);
  }
  await clearLoginFailures(email);
  await createSession(user.id);
  return Response.json({ ok: true, role: user.role }, { headers: noStore() });
}
