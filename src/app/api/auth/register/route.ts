export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { newId } from "@/lib/ids";
import { hashPassword } from "@/lib/password";
import { createSession, jsonError, noStore } from "@/lib/session";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    password?: string;
    nombre?: string;
  } | null;
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  const nombre = body?.nombre?.trim() || email;
  if (!email || !email.includes("@")) return jsonError("Ingresá un correo válido.", 400);
  if (password.length < 8) return jsonError("La contraseña tiene que tener al menos 8 caracteres.", 400);

  const existing = await sql("select id from usuarios where email = $1", [email]);
  if (existing[0]) return jsonError("Ese correo ya está registrado.", 409);

  const id = newId();
  await sql(
    `insert into usuarios (id, identity_sub, email, nombre, password_hash, role)
     values ($1, $2, $3, $4, $5, 'owner')`,
    [id, `local:${id}`, email, nombre, hashPassword(password)],
  );
  await createSession(id);
  return Response.json({ ok: true, role: "owner" }, { headers: noStore() });
}
