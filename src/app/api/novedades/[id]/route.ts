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
  const rows = await sql<{ id: string }>(
    `select n.id from novedades n
     join obras o on o.id = n.obra_id
     where n.id = $1 and o.cuenta_id = $2`,
    [id, auth.cuenta.id],
  );
  if (!rows[0]) return jsonError("No encontramos esa novedad.", 404);
  const body = (await request.json().catch(() => null)) as {
    visible_cliente?: boolean;
    texto?: string;
  } | null;
  await sql(
    `update novedades set
      visible_cliente = coalesce($1, visible_cliente),
      texto = coalesce($2, texto)
     where id = $3`,
    [
      body?.visible_cliente ?? null,
      body?.texto?.trim() || null,
      id,
    ],
  );
  return Response.json({ ok: true }, { headers: noStore() });
}
