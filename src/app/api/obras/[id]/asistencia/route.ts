export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { todayAR } from "@/lib/dates";
import { requireCuenta, requireObra } from "@/lib/guard";
import { newId } from "@/lib/ids";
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
  const url = new URL(request.url);
  const fecha = url.searchParams.get("fecha") || todayAR();
  const trabajadores = await sql<{
    id: string;
    nombre: string;
    oficio: string;
    modalidad: string;
    valor_vigente: number;
  }>(
    `select id, nombre, oficio, modalidad, valor_vigente
     from trabajadores where cuenta_id = $1 and activo = true order by nombre`,
    [auth.cuenta.id],
  );
  const marcas = await sql<{
    trabajador_id: string;
    estado: string;
    nota: string;
    valor_aplicado: number;
  }>(
    `select trabajador_id, estado, nota, valor_aplicado
     from asistencias where obra_id = $1 and fecha = $2`,
    [id, fecha],
  );
  const byId = new Map(marcas.map((m) => [m.trabajador_id, m]));
  return Response.json(
    {
      fecha,
      obra: { id: obra.id, nombre: obra.nombre },
      solo_lectura: auth.cuenta.estado !== "activa",
      trabajadores: trabajadores.map((t) => ({
        ...t,
        estado: byId.get(t.id)?.estado ?? null,
        nota: byId.get(t.id)?.nota ?? "",
        valor_aplicado: byId.get(t.id)?.valor_aplicado ?? t.valor_vigente,
      })),
    },
    { headers: noStore() },
  );
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCuenta(request, { write: true });
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const obra = await requireObra(auth.cuenta.id, id);
  if (!obra) return jsonError("No encontramos esa obra.", 404);
  const body = (await request.json().catch(() => null)) as {
    fecha?: string;
    items?: { trabajador_id: string; estado: string; nota?: string }[];
  } | null;
  const fecha = body?.fecha || todayAR();
  if (!body?.items?.length) return jsonError("No hay marcas para guardar.", 400);

  for (const item of body.items) {
    if (!["presente", "medio_dia", "ausente"].includes(item.estado)) {
      return jsonError("Estado de asistencia inválido.", 400);
    }
    const workers = await sql<{ id: string; valor_vigente: number }>(
      "select id, valor_vigente from trabajadores where id = $1 and cuenta_id = $2",
      [item.trabajador_id, auth.cuenta.id],
    );
    if (!workers[0]) return jsonError("Hay un operario que no es de tu cuenta.", 403);
    const existing = await sql<{ id: string; valor_aplicado: number }>(
      "select id, valor_aplicado from asistencias where obra_id = $1 and trabajador_id = $2 and fecha = $3",
      [id, item.trabajador_id, fecha],
    );
    if (existing[0]) {
      await sql(
        "update asistencias set estado = $1, nota = $2 where id = $3",
        [item.estado, item.nota?.trim() ?? "", existing[0].id],
      );
    } else {
      await sql(
        `insert into asistencias (id, obra_id, trabajador_id, fecha, estado, valor_aplicado, nota)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [
          newId(),
          id,
          item.trabajador_id,
          fecha,
          item.estado,
          workers[0].valor_vigente,
          item.nota?.trim() ?? "",
        ],
      );
    }
  }
  return Response.json({ ok: true }, { headers: noStore() });
}
