import { sqlCore as sql } from "./db-core";
import { newId } from "./ids";
import { hashPassword } from "./password";
import { ensureDemoCuenta } from "./seed";

const DEMO_IDENTITY = "demo:local";

async function ensureDemoSeed(): Promise<void> {
  if ((process.env.SEED_DEMO ?? "").trim().toLowerCase() !== "true") return;

  const existing = await sql<{ id: string; identity_sub: string | null; email: string; nombre: string; role: string }>(
    "select id, identity_sub, email, nombre, role from usuarios where identity_sub = $1",
    [DEMO_IDENTITY],
  );
  let usuario = existing[0];
  if (!usuario) {
    const id = newId();
    await sql(
      `insert into usuarios (id, identity_sub, email, nombre, password_hash, role)
       values ($1, $2, '', $3, null, 'owner')`,
      [id, DEMO_IDENTITY, "Cuenta demo"],
    );
    usuario = { id, identity_sub: DEMO_IDENTITY, email: "", nombre: "Cuenta demo", role: "owner" };
  }

  await ensureDemoCuenta({
    id: usuario.id,
    identity_sub: usuario.identity_sub,
    email: usuario.email,
    nombre: usuario.nombre,
    role: "owner",
  });
}

async function ensureAdminSeed(): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const password = process.env.SEED_ADMIN_PASSWORD ?? "";
  if (!email || !password) return;
  if (!email.includes("@") || password.length < 8) {
    throw new Error("SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD tienen que ser un correo válido y una clave de al menos 8 caracteres.");
  }

  const existing = await sql<{ id: string }>("select id from usuarios where email = $1", [email]);
  if (existing[0]) {
    await sql("update usuarios set role = 'admin', nombre = $1 where id = $2", [
      "Administrador",
      existing[0].id,
    ]);
    return;
  }

  await sql(
    `insert into usuarios (id, identity_sub, email, nombre, password_hash, role)
     values ($1, $2, $3, $4, $5, 'admin')`,
    [newId(), `seed:${email}`, email, "Administrador", hashPassword(password)],
  );
}

export async function ensureOptionalSeed(): Promise<void> {
  await ensureDemoSeed();
  await ensureAdminSeed();
}
