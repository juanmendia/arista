export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { requireCuenta, requireObra } from "@/lib/guard";
import { avanceGlobal } from "@/lib/payroll";
import { jsonError, noStore } from "@/lib/session";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCuenta(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const obra = await requireObra(auth.cuenta.id, id);
  if (!obra) return jsonError("No encontramos esa obra.", 404);
  const etapas = await sql<{
    id: string;
    nombre: string;
    orden: number;
    porcentaje: number;
    estado: string;
  }>("select id, nombre, orden, porcentaje, estado from etapas where obra_id = $1 order by orden", [
    id,
  ]);
  return Response.json(
    {
      obra: { ...obra, public_enabled: Boolean(obra.public_enabled) },
      etapas,
      avance_global: avanceGlobal(etapas.map((e) => Number(e.porcentaje))),
      profesional: {
        nombre: auth.cuenta.nombre_profesional,
        whatsapp: auth.cuenta.whatsapp,
      },
      solo_lectura: auth.cuenta.estado !== "activa",
    },
    { headers: noStore() },
  );
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCuenta(request, { write: true });
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const obra = await requireObra(auth.cuenta.id, id);
  if (!obra) return jsonError("No encontramos esa obra.", 404);
  const body = (await request.json().catch(() => null)) as {
    nombre?: string;
    cliente_nombre?: string;
    direccion?: string;
    estado?: "activa" | "finalizada";
  } | null;
  if (body?.estado === "activa" && obra.estado !== "activa") {
    const { assertCupo } = await import("@/lib/session");
    const cupoError = await assertCupo(auth.cuenta);
    if (cupoError) return jsonError(cupoError, 409);
  }
  await sql(
    `update obras set
      nombre = coalesce($1, nombre),
      cliente_nombre = coalesce($2, cliente_nombre),
      direccion = coalesce($3, direccion),
      estado = coalesce($4, estado)
     where id = $5`,
    [
      body?.nombre?.trim() || null,
      body?.cliente_nombre?.trim() || null,
      body?.direccion?.trim() ?? null,
      body?.estado ?? null,
      id,
    ],
  );
  return Response.json({ ok: true }, { headers: noStore() });
}
