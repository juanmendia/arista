import {
  currentCuenta,
  jsonError,
  puedeEscribir,
  requireUser,
  type Cuenta,
  type Usuario,
} from "./session";
import { sql } from "./db";

export async function requireCuenta(
  request: Request,
  opts?: { write?: boolean },
): Promise<{ user: Usuario; cuenta: Cuenta } | Response> {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { cuenta } = await currentCuenta(user);
  if (!cuenta) {
    return jsonError(
      user.role === "admin"
        ? "Elegí una cuenta desde Administración."
        : "Todavía no armaste tu cuenta.",
      409,
    );
  }
  if (user.role !== "admin" && cuenta.usuario_id !== user.id) {
    return jsonError("No tenés acceso a esa cuenta.", 403);
  }
  if (opts?.write && user.role !== "admin" && !puedeEscribir(cuenta)) {
    return jsonError(
      "La cuenta está en solo lectura. Reactivala desde Plan para seguir cargando.",
      403,
    );
  }
  return { user, cuenta };
}

export async function requireAdmin(request: Request): Promise<Usuario | Response> {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  if (user.role !== "admin") return jsonError("Solo administración.", 403);
  return user;
}

export async function requireObra(cuentaId: string, obraId: string) {
  const rows = await sql<{
    id: string;
    cuenta_id: string;
    nombre: string;
    cliente_nombre: string;
    direccion: string;
    estado: string;
    public_token: string;
    public_enabled: boolean;
  }>(
    `select id, cuenta_id, nombre, cliente_nombre, direccion, estado, public_token, public_enabled
     from obras where id = $1 and cuenta_id = $2`,
    [obraId, cuentaId],
  );
  return rows[0] ?? null;
}
