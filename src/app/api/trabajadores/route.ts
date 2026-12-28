export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { requireCuenta } from "@/lib/guard";
import { newId } from "@/lib/ids";
import { jsonError, noStore } from "@/lib/session";

export async function GET(request: Request) {
  const auth = await requireCuenta(request);
  if (auth instanceof Response) return auth;
  const rows = await sql(
    `select id, nombre, oficio, modalidad, valor_vigente, activo
     from trabajadores where cuenta_id = $1 order by activo desc, nombre`,
    [auth.cuenta.id],
  );
  return Response.json(
    { trabajadores: rows, solo_lectura: auth.cuenta.estado !== "activa" },
    { headers: noStore() },
  );
}

export async function POST(request: Request) {
  const auth = await requireCuenta(request, { write: true });
  if (auth instanceof Response) return auth;
  const body = (await request.json().catch(() => null)) as {
    nombre?: string;
    oficio?: string;
    modalidad?: string;
    valor_vigente?: number;
  } | null;
  const nombre = body?.nombre?.trim() ?? "";
  const oficio = body?.oficio?.trim() ?? "";
  const modalidad = body?.modalidad ?? "jornal";
  const valor = Number(body?.valor_vigente ?? 0);
  if (!nombre || !oficio) return jsonError("Completá nombre y oficio.", 400);
  if (!["jornal", "hora", "semanal"].includes(modalidad)) {
    return jsonError("Modalidad inválida.", 400);
  }
  if (!Number.isFinite(valor) || valor <= 0) return jsonError("Cargá un valor en pesos.", 400);
  const id = newId();
  await sql(
    `insert into trabajadores (id, cuenta_id, nombre, oficio, modalidad, valor_vigente, activo)
     values ($1, $2, $3, $4, $5, $6, true)`,
    [id, auth.cuenta.id, nombre, oficio, modalidad, Math.round(valor)],
  );
  return Response.json({ id }, { headers: noStore() });
}
