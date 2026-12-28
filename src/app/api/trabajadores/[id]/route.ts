export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { requireCuenta } from "@/lib/guard";
import { jsonError, noStore } from "@/lib/session";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCuenta(request, { write: true });
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const existing = await sql("select id from trabajadores where id = $1 and cuenta_id = $2", [
    id,
    auth.cuenta.id,
  ]);
  if (!existing[0]) return jsonError("No encontramos ese operario.", 404);
  const body = (await request.json().catch(() => null)) as {
    nombre?: string;
    oficio?: string;
    modalidad?: string;
    valor_vigente?: number;
    activo?: boolean;
  } | null;
  if (body?.modalidad && !["jornal", "hora", "semanal"].includes(body.modalidad)) {
    return jsonError("Modalidad inválida.", 400);
  }
  await sql(
    `update trabajadores set
      nombre = coalesce($1, nombre),
      oficio = coalesce($2, oficio),
      modalidad = coalesce($3, modalidad),
      valor_vigente = coalesce($4, valor_vigente),
      activo = coalesce($5, activo)
     where id = $6`,
    [
      body?.nombre?.trim() || null,
      body?.oficio?.trim() || null,
      body?.modalidad ?? null,
      body?.valor_vigente != null ? Math.round(Number(body.valor_vigente)) : null,
      body?.activo ?? null,
      id,
    ],
  );
  return Response.json({ ok: true }, { headers: noStore() });
}
