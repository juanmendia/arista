export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { requireCuenta } from "@/lib/guard";
import { estadoEtapa } from "@/lib/payroll";
import { jsonError, noStore } from "@/lib/session";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCuenta(request, { write: true });
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const rows = await sql<{ id: string; obra_id: string }>(
    `select e.id, e.obra_id from etapas e
     join obras o on o.id = e.obra_id
     where e.id = $1 and o.cuenta_id = $2`,
    [id, auth.cuenta.id],
  );
  if (!rows[0]) return jsonError("No encontramos esa etapa.", 404);
  const body = (await request.json().catch(() => null)) as {
    porcentaje?: number;
    nombre?: string;
  } | null;
  const porcentaje =
    body?.porcentaje == null
      ? null
      : Math.max(0, Math.min(100, Math.round(Number(body.porcentaje))));
  await sql(
    `update etapas set
      porcentaje = coalesce($1, porcentaje),
      estado = coalesce($2, estado),
      nombre = coalesce($3, nombre)
     where id = $4`,
    [
      porcentaje,
      porcentaje == null ? null : estadoEtapa(porcentaje),
      body?.nombre?.trim() || null,
      id,
    ],
  );
  return Response.json({ ok: true }, { headers: noStore() });
}
