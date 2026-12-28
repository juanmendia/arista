export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { requireCuenta } from "@/lib/guard";
import { noStore } from "@/lib/session";

export async function GET(request: Request) {
  const auth = await requireCuenta(request);
  if (auth instanceof Response) return auth;
  const rows = await sql(
    `select a.id, a.obra_id, a.trabajador_id, a.fecha::text as fecha, a.estado, a.nota
     from asistencias a
     join obras o on o.id = a.obra_id
     where o.cuenta_id = $1
     order by a.fecha desc`,
    [auth.cuenta.id],
  );
  return Response.json({ asistencias: rows }, { headers: noStore() });
}
