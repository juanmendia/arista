import { jsonError } from "@/lib/session";

export async function POST() {
  return jsonError("Entrá con tu correo y contraseña.", 401);
}
