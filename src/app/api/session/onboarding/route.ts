export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { newId, newPublicToken } from "@/lib/ids";
import { estadoEtapa } from "@/lib/payroll";
import { PLANTILLAS, type PlantillaId } from "@/lib/plans";
import { jsonError, noStore, requireUser, setCuentaCookie } from "@/lib/session";

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const body = (await request.json().catch(() => null)) as {
    nombre_profesional?: string;
    whatsapp?: string;
    obra_nombre?: string;
    cliente_nombre?: string;
    direccion?: string;
    plantilla?: PlantillaId;
    etapas?: string[];
  } | null;

  const nombre = body?.nombre_profesional?.trim() ?? "";
  const whatsapp = body?.whatsapp?.trim() ?? "";
  const obraNombre = body?.obra_nombre?.trim() ?? "";
  const cliente = body?.cliente_nombre?.trim() ?? "";
  const direccion = body?.direccion?.trim() ?? "";
  if (!nombre || !whatsapp) return jsonError("Completá tu nombre y WhatsApp.", 400);
  if (!obraNombre || !cliente) return jsonError("Completá el nombre de la obra y del dueño.", 400);

  const plantilla = body?.plantilla && PLANTILLAS[body.plantilla] ? body.plantilla : "obra_nueva";
  const etapas = (body?.etapas?.map((e) => e.trim()).filter(Boolean) ??
    [...PLANTILLAS[plantilla].etapas]).slice(0, 12);
  if (etapas.length === 0) return jsonError("Dejá al menos una etapa.", 400);

  const cuentaId = newId();
  const obraId = newId();
  const token = newPublicToken();
  const trialEnds = new Date(Date.now() + 14 * 86_400_000).toISOString();

  await sql(
    `insert into cuentas (id, usuario_id, plan, trial_ends_at, estado, nombre_profesional, whatsapp, es_demo)
     values ($1, $2, 'trial', $3, 'activa', $4, $5, false)`,
    [cuentaId, user.id, trialEnds, nombre, whatsapp],
  );
  await sql(
    `insert into obras (id, cuenta_id, nombre, cliente_nombre, direccion, estado, public_token, public_enabled)
     values ($1, $2, $3, $4, $5, 'activa', $6, true)`,
    [obraId, cuentaId, obraNombre, cliente, direccion, token],
  );
  for (let i = 0; i < etapas.length; i++) {
    await sql(
      `insert into etapas (id, obra_id, nombre, orden, porcentaje, estado)
       values ($1, $2, $3, $4, 0, $5)`,
      [newId(), obraId, etapas[i], i + 1, estadoEtapa(0)],
    );
  }
  await setCuentaCookie(cuentaId);
  return Response.json(
    { ok: true, cuenta_id: cuentaId, obra_id: obraId, public_token: token },
    { headers: noStore() },
  );
}
