export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { jsonError, noStore } from "@/lib/session";

export async function GET() {
  const obras = await sql<{ public_token: string; public_enabled: boolean }>(
    `select o.public_token, o.public_enabled
     from obras o
     join cuentas c on c.id = o.cuenta_id
     where c.es_demo = true and o.nombre = $1
     order by o.created_at asc
     limit 1`,
    ["Vivienda Familia Gómez"],
  );
  const obra = obras[0];
  if (!obra || !obra.public_enabled) {
    return jsonError("El link de la obra demo no está disponible.", 404);
  }
  return Response.json({ token: obra.public_token }, { headers: noStore() });
}
