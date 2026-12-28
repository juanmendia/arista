export const runtime = "nodejs";

import { getCuentaForUser, jsonError, noStore, requireUser, setCuentaCookie } from "@/lib/session";

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const body = (await request.json().catch(() => null)) as { cuenta_id?: string } | null;
  if (!body?.cuenta_id) return jsonError("Falta la cuenta.", 400);
  const cuenta = await getCuentaForUser(user, body.cuenta_id);
  if (!cuenta) return jsonError("Esa cuenta no es tuya.", 403);
  await setCuentaCookie(cuenta.id);
  return Response.json({ ok: true }, { headers: noStore() });
}
