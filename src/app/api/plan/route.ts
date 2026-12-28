export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { daysUntil } from "@/lib/dates";
import { requireCuenta } from "@/lib/guard";
import { PLANES, type PlanId } from "@/lib/plans";
import { jsonError, noStore, obrasActivas } from "@/lib/session";

export async function GET(request: Request) {
  const auth = await requireCuenta(request);
  if (auth instanceof Response) return auth;
  const activas = await obrasActivas(auth.cuenta.id);
  return Response.json(
    {
      cuenta: auth.cuenta,
      plan: PLANES[auth.cuenta.plan],
      obras_activas: activas,
      trial_dias: daysUntil(auth.cuenta.trial_ends_at),
    },
    { headers: noStore() },
  );
}

export async function POST(request: Request) {
  const auth = await requireCuenta(request);
  if (auth instanceof Response) return auth;
  const body = (await request.json().catch(() => null)) as {
    action?: "cambiar_plan" | "vencer_trial" | "reactivar";
    plan?: PlanId;
    medio_pago?: string;
  } | null;

  if (body?.action === "cambiar_plan") {
    if (body.plan !== "base_3" && body.plan !== "pro_8") {
      return jsonError("Elegí Plan Inicial o Plan Crecimiento.", 400);
    }
    const medio =
      body.medio_pago === "transferencia" ? "transferencia" : "mercado_pago";
    await sql(
      `update cuentas set plan = $1, estado = 'activa', medio_pago = $2 where id = $3`,
      [body.plan, medio, auth.cuenta.id],
    );
    return Response.json({ ok: true }, { headers: noStore() });
  }

  if (body?.action === "vencer_trial") {
    const ayer = new Date(Date.now() - 86_400_000).toISOString();
    await sql(
      `update cuentas set estado = 'solo_lectura', trial_ends_at = $1 where id = $2`,
      [ayer, auth.cuenta.id],
    );
    return Response.json({ ok: true }, { headers: noStore() });
  }

  if (body?.action === "reactivar") {
    const trialEnds =
      auth.cuenta.plan === "trial"
        ? new Date(Date.now() + 14 * 86_400_000).toISOString()
        : auth.cuenta.trial_ends_at;
    await sql(
      `update cuentas set estado = 'activa', trial_ends_at = $1 where id = $2`,
      [trialEnds, auth.cuenta.id],
    );
    return Response.json({ ok: true }, { headers: noStore() });
  }

  return jsonError("Acción inválida.", 400);
}
