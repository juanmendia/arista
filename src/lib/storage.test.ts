import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extensionFor,
  hasSupabaseStorageConfig,
  parseDataUrl,
  requireStorageBackend,
  storageBackend,
  supabaseBucket,
} from "./storage";

describe("storage", () => {
  it("uses local fallback in development without Supabase credentials", () => {
    const env = { NODE_ENV: "development" };
    assert.equal(hasSupabaseStorageConfig(env), false);
    assert.equal(storageBackend(env), "local");
    assert.equal(requireStorageBackend(env), "local");
  });

  it("requires Supabase Storage on Vercel and production", () => {
    assert.equal(storageBackend({ NODE_ENV: "production" }), "missing");
    assert.equal(storageBackend({ NODE_ENV: "development", VERCEL: "1" }), "missing");
    assert.throws(
      () => requireStorageBackend({ VERCEL: "1" }),
      /SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY/,
    );
  });

  it("selects Supabase when URL and service role are present", () => {
    const env = {
      NODE_ENV: "production",
      VERCEL: "1",
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-placeholder",
    };
    assert.equal(storageBackend(env), "supabase");
    assert.equal(supabaseBucket({}), "arista-fotos");
    assert.equal(supabaseBucket({ SUPABASE_STORAGE_BUCKET: "obra-fotos" }), "obra-fotos");
  });

  it("parses compressed data URLs", () => {
    const parsed = parseDataUrl("data:image/webp;base64,UklGRg==");
    assert.equal(parsed.contentType, "image/webp");
    assert.equal(parsed.bytes.length > 0, true);
    assert.equal(extensionFor("image/svg+xml"), "svg");
    assert.throws(() => parseDataUrl("https://example.com/foto.jpg"), /comprimida/);
  });
});
