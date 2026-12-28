export const runtime = "nodejs";

import { sql } from "@/lib/db";
import { requireCuenta, requireObra } from "@/lib/guard";
import { newPublicToken } from "@/lib/ids";
import { jsonError, noStore } from "@/lib/session";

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
    action?: "pausar" | "reactivar" | "regenerar";
  } | null;
  if (body?.action === "pausar") {
    await sql("update obras set public_enabled = false where id = $1", [id]);
    return Response.json({ ok: true, public_enabled: false, public_token: obra.public_token }, { headers: noStore() });
  }
  if (body?.action === "reactivar") {
    await sql("update obras set public_enabled = true where id = $1", [id]);
    return Response.json({ ok: true, public_enabled: true, public_token: obra.public_token }, { headers: noStore() });
  }
  if (body?.action === "regenerar") {
    const token = newPublicToken();
    await sql("update obras set public_token = $1, public_enabled = true where id = $2", [
      token,
      id,
    ]);
    return Response.json({ ok: true, public_enabled: true, public_token: token }, { headers: noStore() });
  }
  return jsonError("Acción inválida.", 400);
}
