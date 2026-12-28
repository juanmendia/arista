import { sql } from "./db";
import { avanceGlobal } from "./payroll";

export type PublicObraDTO = {
  nombre: string;
  profesional_nombre: string;
  whatsapp: string;
  avance_global: number;
  etapas: {
    nombre: string;
    orden: number;
    porcentaje: number;
    estado: string;
  }[];
  novedades: {
    fecha: string;
    texto: string;
    etapa_nombre: string | null;
    fotos: string[];
  }[];
};

const FORBIDDEN_KEYS = [
  "trabajador",
  "trabajadores",
  "asistencia",
  "asistencias",
  "jornal",
  "jornales",
  "adelanto",
  "adelantos",
  "liquidacion",
  "liquidaciones",
  "valor_aplicado",
  "valor_vigente",
  "nota",
  "notas",
  "modalidad",
  "pago",
  "pagos",
  "movimiento",
  "cuenta_id",
  "obra_id",
  "public_token",
  "visible_cliente",
];

export function assertPublicShape(payload: unknown): string[] {
  const found: string[] = [];
  walk(payload, found);
  return found;
}

function walk(value: unknown, found: string[]) {
  if (Array.isArray(value)) {
    for (const item of value) walk(item, found);
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      const lower = key.toLowerCase();
      if (FORBIDDEN_KEYS.some((bad) => lower.includes(bad))) found.push(key);
      walk(child, found);
    }
  }
}

export async function loadPublicObra(token: string): Promise<PublicObraDTO | null> {
  if (!token || token.length < 20) return null;

  const obras = await sql<{
    id: string;
    nombre: string;
    profesional_nombre: string;
    whatsapp: string;
  }>(
    `select o.id, o.nombre, c.nombre_profesional as profesional_nombre, c.whatsapp
     from obras o
     join cuentas c on c.id = o.cuenta_id
     where o.public_token = $1 and o.public_enabled = true`,
    [token],
  );
  const obra = obras[0];
  if (!obra) return null;

  const etapas = await sql<{
    nombre: string;
    orden: number;
    porcentaje: number;
    estado: string;
  }>(
    `select nombre, orden, porcentaje, estado
     from etapas where obra_id = $1 order by orden asc`,
    [obra.id],
  );

  const novedades = await sql<{
    id: string;
    fecha: string;
    texto: string;
    etapa_nombre: string | null;
  }>(
    `select n.id, n.fecha::text as fecha, n.texto, e.nombre as etapa_nombre
     from novedades n
     left join etapas e on e.id = n.etapa_id
     where n.obra_id = $1 and n.visible_cliente = true
     order by n.fecha desc, n.created_at desc`,
    [obra.id],
  );

  const novedadesDto = [];
  for (const novedad of novedades) {
    const fotos = await sql<{ data_url: string }>(
      "select data_url from novedad_fotos where novedad_id = $1 order by orden asc",
      [novedad.id],
    );
    novedadesDto.push({
      fecha: String(novedad.fecha).slice(0, 10),
      texto: novedad.texto,
      etapa_nombre: novedad.etapa_nombre,
      fotos: fotos.map((f) => f.data_url),
    });
  }

  return {
    nombre: obra.nombre,
    profesional_nombre: obra.profesional_nombre,
    whatsapp: obra.whatsapp,
    avance_global: avanceGlobal(etapas.map((e) => Number(e.porcentaje))),
    etapas: etapas.map((e) => ({
      nombre: e.nombre,
      orden: Number(e.orden),
      porcentaje: Number(e.porcentaje),
      estado: e.estado,
    })),
    novedades: novedadesDto,
  };
}
