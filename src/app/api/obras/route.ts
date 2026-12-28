export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { requireCuenta } from "@/lib/guard";
import { newId, newPublicToken } from "@/lib/ids";
import { avanceGlobal, estadoEtapa } from "@/lib/payroll";
import { PLANTILLAS, type PlantillaId } from "@/lib/plans";
import { assertCupo, jsonError, noStore, obrasActivas } from "@/lib/session";
import { cupoDe } from "@/lib/plans";

export async function GET(request: Request) {
  const auth = await requireCuenta(request);
  if (auth instanceof Response) return auth;
  const obras = await sql<{
    id: string;
    nombre: string;
    cliente_nombre: string;
    direccion: string;
    estado: string;
    public_token: string;
    public_enabled: boolean;
  }>(
    `select id, nombre, cliente_nombre, direccion, estado, public_token, public_enabled
     from obras where cuenta_id = $1 order by estado asc, created_at desc`,
    [auth.cuenta.id],
  );
  const result = [];
  for (const obra of obras) {
    const etapas = await sql<{ porcentaje: number }>(
      "select porcentaje from etapas where obra_id = $1",
      [obra.id],
    );
    result.push({
      ...obra,
      public_enabled: Boolean(obra.public_enabled),
      avance_global: avanceGlobal(etapas.map((e) => Number(e.porcentaje))),
    });
  }
  const activas = await obrasActivas(auth.cuenta.id);
  return Response.json(
    {
      obras: result,
      cupo: cupoDe(auth.cuenta.plan),
      obras_activas: activas,
      plan: auth.cuenta.plan,
      estado: auth.cuenta.estado,
    },
    { headers: noStore() },
  );
}

export async function POST(request: Request) {
  const auth = await requireCuenta(request, { write: true });
  if (auth instanceof Response) return auth;
  const cupoError = await assertCupo(auth.cuenta);
  if (cupoError) return jsonError(cupoError, 409);
  const body = (await request.json().catch(() => null)) as {
    nombre?: string;
    cliente_nombre?: string;
    direccion?: string;
    plantilla?: PlantillaId;
    etapas?: string[];
  } | null;
  const nombre = body?.nombre?.trim() ?? "";
  const cliente = body?.cliente_nombre?.trim() ?? "";
  if (!nombre || !cliente) return jsonError("Completá obra y dueño.", 400);
  const plantilla =
    body?.plantilla && PLANTILLAS[body.plantilla] ? body.plantilla : "obra_nueva";
  const etapas = (
    body?.etapas?.map((e) => e.trim()).filter(Boolean) ?? [...PLANTILLAS[plantilla].etapas]
  ).slice(0, 12);
  const obraId = newId();
  const token = newPublicToken();
  await sql(
    `insert into obras (id, cuenta_id, nombre, cliente_nombre, direccion, estado, public_token, public_enabled)
     values ($1, $2, $3, $4, $5, 'activa', $6, true)`,
    [obraId, auth.cuenta.id, nombre, cliente, body?.direccion?.trim() ?? "", token],
  );
  for (let i = 0; i < etapas.length; i++) {
    await sql(
      `insert into etapas (id, obra_id, nombre, orden, porcentaje, estado)
       values ($1, $2, $3, $4, 0, $5)`,
      [newId(), obraId, etapas[i], i + 1, estadoEtapa(0)],
    );
  }
  return Response.json({ id: obraId, public_token: token }, { headers: noStore() });
}
