import { sql } from "@/lib/db";
import { todayAR } from "@/lib/dates";
import { requireCuenta, requireObra } from "@/lib/guard";
import { newId } from "@/lib/ids";
import { jsonError, noStore } from "@/lib/session";

const MAX_FOTO = 450_000;

function fotosValidas(fotos: unknown): string[] | string {
  if (!Array.isArray(fotos)) return [];
  if (fotos.length > 4) return "Hasta 4 fotos por novedad.";
  const out: string[] = [];
  for (const foto of fotos) {
    if (typeof foto !== "string") return "Foto inválida.";
    if (!foto.startsWith("data:image/")) return "La foto tiene que venir comprimida.";
    if (foto.length > MAX_FOTO) return "Una foto quedó demasiado pesada. Probá de nuevo.";
    out.push(foto);
  }
  return out;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCuenta(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const obra = await requireObra(auth.cuenta.id, id);
  if (!obra) return jsonError("No encontramos esa obra.", 404);
  const novedades = await sql<{
    id: string;
    etapa_id: string | null;
    fecha: string;
    texto: string;
    visible_cliente: boolean;
    etapa_nombre: string | null;
  }>(
    `select n.id, n.etapa_id, n.fecha::text as fecha, n.texto, n.visible_cliente, e.nombre as etapa_nombre
     from novedades n
     left join etapas e on e.id = n.etapa_id
     where n.obra_id = $1
     order by n.fecha desc, n.created_at desc`,
    [id],
  );
  const result = [];
  for (const n of novedades) {
    const fotos = await sql<{ data_url: string }>(
      "select data_url from novedad_fotos where novedad_id = $1 order by orden",
      [n.id],
    );
    result.push({
      ...n,
      fecha: String(n.fecha).slice(0, 10),
      visible_cliente: Boolean(n.visible_cliente),
      fotos: fotos.map((f) => f.data_url),
    });
  }
  return Response.json(
    { novedades: result, solo_lectura: auth.cuenta.estado !== "activa" },
    { headers: noStore() },
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCuenta(request, { write: true });
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const obra = await requireObra(auth.cuenta.id, id);
  if (!obra) return jsonError("No encontramos esa obra.", 404);
  const body = (await request.json().catch(() => null)) as {
    texto?: string;
    etapa_id?: string | null;
    fecha?: string;
    visible_cliente?: boolean;
    fotos?: string[];
  } | null;
  const texto = body?.texto?.trim() ?? "";
  if (!texto) return jsonError("Escribí la novedad.", 400);
  const fotos = fotosValidas(body?.fotos ?? []);
  if (typeof fotos === "string") return jsonError(fotos, 400);
  if (body?.etapa_id) {
    const etapa = await sql("select id from etapas where id = $1 and obra_id = $2", [
      body.etapa_id,
      id,
    ]);
    if (!etapa[0]) return jsonError("Esa etapa no es de esta obra.", 400);
  }
  const novedadId = newId();
  await sql(
    `insert into novedades (id, obra_id, etapa_id, fecha, texto, visible_cliente)
     values ($1, $2, $3, $4, $5, $6)`,
    [
      novedadId,
      id,
      body?.etapa_id || null,
      body?.fecha || todayAR(),
      texto,
      Boolean(body?.visible_cliente),
    ],
  );
  for (let i = 0; i < fotos.length; i++) {
    await sql(
      "insert into novedad_fotos (id, novedad_id, data_url, orden) values ($1, $2, $3, $4)",
      [newId(), novedadId, fotos[i], i],
    );
  }
  return Response.json({ id: novedadId }, { headers: noStore() });
}
