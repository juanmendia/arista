import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, normalize, sep } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isProductionRuntime, type EnvMap } from "./runtime";

export type StoredFoto = {
  dataUrl: string;
  storagePath: string | null;
  contentType: string;
  bytes: Buffer;
};

export type FotoBytes = {
  bytes: Buffer;
  contentType: string;
};

const LOCAL_PREFIX = "local:";
const SUPABASE_PREFIX = "supabase:";
const UPLOAD_ROOT = "uploads";

const cache = globalThis as unknown as {
  supabaseAdmin?: SupabaseClient;
  supabaseBucketReady?: Promise<void>;
};

export function supabaseUrl(env: EnvMap = process.env): string {
  return env.SUPABASE_URL?.trim().replace(/\/$/, "") ?? "";
}

export function supabaseServiceRoleKey(env: EnvMap = process.env): string {
  return env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
}

export function supabaseBucket(env: EnvMap = process.env): string {
  return env.SUPABASE_STORAGE_BUCKET?.trim() || "arista-fotos";
}

export function hasSupabaseStorageConfig(env: EnvMap = process.env): boolean {
  return supabaseUrl(env) !== "" && supabaseServiceRoleKey(env) !== "";
}

export function storageBackend(
  env: EnvMap = process.env,
): "supabase" | "local" | "missing" {
  if (hasSupabaseStorageConfig(env)) return "supabase";
  if (isProductionRuntime(env)) return "missing";
  return "local";
}

export function requireStorageBackend(env: EnvMap = process.env): "supabase" | "local" {
  const backend = storageBackend(env);
  if (backend === "missing") {
    throw new Error(
      "En producción/Vercel hacen falta SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY para guardar las fotos de obra en Supabase Storage.",
    );
  }
  return backend;
}

export function parseDataUrl(dataUrl: string): { contentType: string; bytes: Buffer } {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl);
  if (!match) throw new Error("La foto tiene que venir comprimida.");
  return {
    contentType: match[1].toLowerCase(),
    bytes: Buffer.from(match[2].replace(/\s+/g, ""), "base64"),
  };
}

export function extensionFor(contentType: string): string {
  if (contentType === "image/png") return "png";
  if (contentType === "image/webp") return "webp";
  if (contentType === "image/svg+xml") return "svg";
  if (contentType === "image/gif") return "gif";
  return "jpg";
}

function supabaseAdmin(): SupabaseClient {
  cache.supabaseAdmin ??= createClient(supabaseUrl(), supabaseServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cache.supabaseAdmin;
}

async function ensureBucket(): Promise<void> {
  cache.supabaseBucketReady ??= (async () => {
    const bucket = supabaseBucket();
    const client = supabaseAdmin();
    const existing = await client.storage.getBucket(bucket);
    if (existing.data) return;
    const created = await client.storage.createBucket(bucket, {
      public: false,
      fileSizeLimit: 2_000_000,
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"],
    });
    if (created.error && !/already exists|duplicate/i.test(created.error.message)) {
      throw new Error(`No se pudo crear el bucket de fotos: ${created.error.message}`);
    }
  })().catch((error: unknown) => {
    cache.supabaseBucketReady = undefined;
    throw error;
  });
  await cache.supabaseBucketReady;
}

function localAbsolutePath(storagePath: string): string {
  const relative = storagePath.startsWith(LOCAL_PREFIX)
    ? storagePath.slice(LOCAL_PREFIX.length)
    : storagePath;
  const resolved = normalize(join(UPLOAD_ROOT, relative));
  const root = normalize(UPLOAD_ROOT) + sep;
  if (resolved !== normalize(UPLOAD_ROOT) && !resolved.startsWith(root)) {
    throw new Error("Ruta de foto inválida.");
  }
  return resolved;
}

export async function storeFotoBytes(opts: {
  novedadId: string;
  fotoId: string;
  dataUrl: string;
}): Promise<StoredFoto> {
  const parsed = parseDataUrl(opts.dataUrl);
  const backend = requireStorageBackend();
  const objectPath = `novedades/${opts.novedadId}/${opts.fotoId}.${extensionFor(parsed.contentType)}`;

  if (backend === "supabase") {
    await ensureBucket();
    const uploaded = await supabaseAdmin()
      .storage.from(supabaseBucket())
      .upload(objectPath, parsed.bytes, {
        contentType: parsed.contentType,
        upsert: true,
      });
    if (uploaded.error) {
      throw new Error(`No se pudo guardar la foto: ${uploaded.error.message}`);
    }
    return {
      dataUrl: "",
      storagePath: `${SUPABASE_PREFIX}${objectPath}`,
      contentType: parsed.contentType,
      bytes: parsed.bytes,
    };
  }

  const storagePath = `${LOCAL_PREFIX}${objectPath}`;
  const absolute = localAbsolutePath(storagePath);
  await mkdir(dirname(absolute), { recursive: true });
  await writeFile(absolute, parsed.bytes);
  return {
    dataUrl: "",
    storagePath,
    contentType: parsed.contentType,
    bytes: parsed.bytes,
  };
}

export async function readStoredFoto(storagePath: string): Promise<FotoBytes> {
  if (storagePath.startsWith(SUPABASE_PREFIX) || (!storagePath.startsWith(LOCAL_PREFIX) && hasSupabaseStorageConfig())) {
    const objectPath = storagePath.startsWith(SUPABASE_PREFIX)
      ? storagePath.slice(SUPABASE_PREFIX.length)
      : storagePath;
    if (!hasSupabaseStorageConfig()) {
      throw new Error(
        "En producción/Vercel hacen falta SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY para leer las fotos de obra.",
      );
    }
    const downloaded = await supabaseAdmin().storage.from(supabaseBucket()).download(objectPath);
    if (downloaded.error || !downloaded.data) {
      throw new Error("No encontramos esa foto.");
    }
    const bytes = Buffer.from(await downloaded.data.arrayBuffer());
    return {
      bytes,
      contentType: downloaded.data.type || "image/jpeg",
    };
  }

  const bytes = await readFile(localAbsolutePath(storagePath));
  const lower = storagePath.toLowerCase();
  const contentType = lower.endsWith(".png")
    ? "image/png"
    : lower.endsWith(".webp")
      ? "image/webp"
      : lower.endsWith(".svg")
        ? "image/svg+xml"
        : lower.endsWith(".gif")
          ? "image/gif"
          : "image/jpeg";
  return { bytes, contentType };
}

export async function signedFotoUrl(storagePath: string, expiresIn = 60 * 60): Promise<string | null> {
  if (!storagePath.startsWith(SUPABASE_PREFIX) || !hasSupabaseStorageConfig()) return null;
  const objectPath = storagePath.slice(SUPABASE_PREFIX.length);
  const signed = await supabaseAdmin()
    .storage.from(supabaseBucket())
    .createSignedUrl(objectPath, expiresIn);
  if (signed.error || !signed.data?.signedUrl) return null;
  return signed.data.signedUrl;
}

export function isInlineDataUrl(value: string | null | undefined): boolean {
  return Boolean(value && value.startsWith("data:image/"));
}
