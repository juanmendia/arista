import { requireCuenta } from "@/lib/guard";
import { loadFotoForCuenta } from "@/lib/fotos";
import { jsonError } from "@/lib/session";
import { isInlineDataUrl, parseDataUrl, readStoredFoto } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireCuenta(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const foto = await loadFotoForCuenta(id, auth.cuenta.id);
  if (!foto) return jsonError("No encontramos esa foto.", 404);

  try {
    if (foto.storage_path) {
      const stored = await readStoredFoto(foto.storage_path);
      return new Response(Uint8Array.from(stored.bytes), {
        headers: {
          "content-type": stored.contentType,
          "cache-control": "private, max-age=300",
        },
      });
    }
    if (isInlineDataUrl(foto.data_url)) {
      const parsed = parseDataUrl(foto.data_url);
      return new Response(Uint8Array.from(parsed.bytes), {
        headers: {
          "content-type": parsed.contentType,
          "cache-control": "private, max-age=300",
        },
      });
    }
    return jsonError("No encontramos esa foto.", 404);
  } catch {
    return jsonError("No encontramos esa foto.", 404);
  }
}
