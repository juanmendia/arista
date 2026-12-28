import { sqlCore as sql } from "./db-core";
import { newId } from "./ids";
import { isInlineDataUrl, signedFotoUrl, storeFotoBytes } from "./storage";

export type FotoRow = {
  id: string;
  data_url: string;
  storage_path: string | null;
};

export type FotoAudience =
  | { kind: "app" }
  | { kind: "public"; token: string };

export async function persistNovedadFotos(novedadId: string, dataUrls: string[]): Promise<void> {
  for (let i = 0; i < dataUrls.length; i++) {
    const fotoId = newId();
    const stored = await storeFotoBytes({
      novedadId,
      fotoId,
      dataUrl: dataUrls[i],
    });
    await sql(
      "insert into novedad_fotos (id, novedad_id, data_url, storage_path, orden) values ($1, $2, $3, $4, $5)",
      [fotoId, novedadId, stored.dataUrl, stored.storagePath, i],
    );
  }
}

export async function loadNovedadFotos(novedadId: string): Promise<FotoRow[]> {
  return sql<FotoRow>(
    "select id, data_url, storage_path from novedad_fotos where novedad_id = $1 order by orden asc",
    [novedadId],
  );
}

export async function resolveFotoUrl(foto: FotoRow, audience: FotoAudience): Promise<string> {
  if (isInlineDataUrl(foto.data_url)) return foto.data_url;
  if (foto.storage_path) {
    const signed = await signedFotoUrl(foto.storage_path);
    if (signed) return signed;
    if (audience.kind === "public") {
      return `/api/public/obras/${audience.token}/fotos/${foto.id}`;
    }
    return `/api/fotos/${foto.id}`;
  }
  if (foto.data_url.startsWith("http://") || foto.data_url.startsWith("https://") || foto.data_url.startsWith("/")) {
    return foto.data_url;
  }
  return foto.data_url;
}

export async function resolveNovedadFotos(
  novedadId: string,
  audience: FotoAudience,
): Promise<string[]> {
  const rows = await loadNovedadFotos(novedadId);
  const urls: string[] = [];
  for (const row of rows) {
    urls.push(await resolveFotoUrl(row, audience));
  }
  return urls;
}

export async function loadFotoForCuenta(fotoId: string, cuentaId: string): Promise<FotoRow | null> {
  const rows = await sql<FotoRow>(
    `select f.id, f.data_url, f.storage_path
     from novedad_fotos f
     join novedades n on n.id = f.novedad_id
     join obras o on o.id = n.obra_id
     where f.id = $1 and o.cuenta_id = $2`,
    [fotoId, cuentaId],
  );
  return rows[0] ?? null;
}

export async function loadPublicFoto(fotoId: string, token: string): Promise<FotoRow | null> {
  const rows = await sql<FotoRow>(
    `select f.id, f.data_url, f.storage_path
     from novedad_fotos f
     join novedades n on n.id = f.novedad_id
     join obras o on o.id = n.obra_id
     where f.id = $1
       and o.public_token = $2
       and o.public_enabled = true
       and n.visible_cliente = true`,
    [fotoId, token],
  );
  return rows[0] ?? null;
}
