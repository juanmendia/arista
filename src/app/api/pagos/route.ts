export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { todayAR } from "@/lib/dates";
import { requireCuenta, requireObra } from "@/lib/guard";
import { newId } from "@/lib/ids";
import { jsonError, noStore } from "@/lib/session";

export async function GET(request: Request) {
  const auth = await requireCuenta(request);
  if (auth instanceof Response) return auth;
  const rows = await sql(
    `select m.id, m.trabajador_id, m.obra_id, m.fecha::text as fecha, m.tipo, m.monto, m.nota
     from movimientos_pago m
     join trabajadores t on t.id = m.trabajador_id
     where t.cuenta_id = $1
     order by m.fecha desc, m.created_at desc`,
    [auth.cuenta.id],
  );
  return Response.json({ pagos: rows }, { headers: noStore() });
}

export async function POST(request: Request) {
  const auth = await requireCuenta(request, { write: true });
  if (auth instanceof Response) return auth;
  const body = (await request.json().catch(() => null)) as {
    trabajador_id?: string;
    obra_id?: string | null;
    fecha?: string;
    tipo?: "adelanto" | "liquidacion";
    monto?: number;
    nota?: string;
  } | null;
  if (!body?.trabajador_id) return jsonError("Falta el operario.", 400);
  if (body.tipo !== "adelanto" && body.tipo !== "liquidacion") {
    return jsonError("Tipo de movimiento inválido.", 400);
  }
  const monto = Math.round(Number(body.monto ?? 0));
  if (!Number.isFinite(monto) || monto <= 0) return jsonError("Cargá un monto.", 400);
  const worker = await sql(
    "select id from trabajadores where id = $1 and cuenta_id = $2",
    [body.trabajador_id, auth.cuenta.id],
  );
  if (!worker[0]) return jsonError("Ese operario no es de tu cuenta.", 403);
  if (body.obra_id) {
    const obra = await requireObra(auth.cuenta.id, body.obra_id);
    if (!obra) return jsonError("Esa obra no es tuya.", 403);
  }
  const id = newId();
  await sql(
    `insert into movimientos_pago (id, trabajador_id, obra_id, fecha, tipo, monto, nota)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [
      id,
      body.trabajador_id,
      body.obra_id || null,
      body.fecha || todayAR(),
      body.tipo,
      monto,
      body.nota?.trim() ?? "",
    ],
  );
  return Response.json({ id }, { headers: noStore() });
}
