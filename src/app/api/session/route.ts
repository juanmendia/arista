export const runtime = "nodejs";

import { currentCuenta, noStore, obrasActivas, requireUser } from "@/lib/session";
import { cupoDe, PLANES } from "@/lib/plans";
import { daysUntil } from "@/lib/dates";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { cuenta, cuentas } = await currentCuenta(user);
  if (!cuenta) {
    return Response.json(
      {
        usuario: { id: user.id, email: user.email, role: user.role, nombre: user.nombre },
        viewer: { name: user.nombre, email: user.email, role: user.role },
        cuenta: null,
        cuentas: [],
      },
      { headers: noStore() },
    );
  }
  const activas = await obrasActivas(cuenta.id);
  const demoObra = await sql<{ public_token: string; public_enabled: boolean }>(
    `select public_token, public_enabled from obras
     where cuenta_id = $1 order by created_at asc limit 1`,
    [cuenta.id],
  );
  return Response.json(
    {
      usuario: { id: user.id, email: user.email, role: user.role, nombre: user.nombre },
      viewer: { name: user.nombre, email: user.email, role: user.role },
      cuenta: {
        ...cuenta,
        cupo: cupoDe(cuenta.plan),
        obras_activas: activas,
        plan_nombre: PLANES[cuenta.plan].nombre,
        trial_dias: daysUntil(cuenta.trial_ends_at),
        demo_token: demoObra[0]?.public_enabled ? demoObra[0].public_token : null,
      },
      cuentas: cuentas.map((c) => ({
        id: c.id,
        nombre_profesional: c.nombre_profesional,
        es_demo: c.es_demo,
        plan: c.plan,
      })),
    },
    { headers: noStore() },
  );
}
