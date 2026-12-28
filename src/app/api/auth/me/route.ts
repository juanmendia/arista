export const runtime = "nodejs";

import { jsonError, noStore, userFromRequest } from "@/lib/session";

export async function GET(request: Request) {
  const user = await userFromRequest(request);
  if (!user) return jsonError("Tenés que iniciar sesión.", 401);
  return Response.json(
    { id: user.id, email: user.email, nombre: user.nombre, role: user.role },
    { headers: noStore() },
  );
}
