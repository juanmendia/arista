export const runtime = "nodejs";

import { destroySession, noStore } from "@/lib/session";

export async function POST() {
  await destroySession();
  return Response.json({ ok: true }, { headers: noStore() });
}
