export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/guard";
import { noStore } from "@/lib/session";

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;
  const cuentas = await sql(
    `select c.id, c.nombre_profesional, c.whatsapp, c.plan, c.estado, c.es_demo,
            u.email, u.role,
            (select count(*)::int from obras o where o.cuenta_id = c.id) as obras
     from cuentas c
     join usuarios u on u.id = c.usuario_id
     order by c.created_at asc`,
  );
  const obras = await sql(
    `select o.id, o.cuenta_id, o.nombre, o.cliente_nombre, o.estado, o.public_enabled
     from obras o
     order by o.created_at desc`,
  );
  return Response.json({ cuentas, obras }, { headers: noStore() });
}
