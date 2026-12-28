import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  databaseUrl,
  isBuildPhase,
  isProductionRuntime,
  migrationDatabaseUrl,
  requireDatabaseUrl,
} from "./runtime";

describe("runtime", () => {
  it("treats Vercel and production as hosted runtimes", () => {
    assert.equal(isProductionRuntime({ NODE_ENV: "development" }), false);
    assert.equal(isProductionRuntime({ NODE_ENV: "production" }), true);
    assert.equal(isProductionRuntime({ NODE_ENV: "development", VERCEL: "1" }), true);
  });

  it("detects the Next.js build phase", () => {
    assert.equal(isBuildPhase({ NEXT_PHASE: "phase-production-build" }), true);
    assert.equal(isBuildPhase({ npm_lifecycle_event: "build" }), true);
    assert.equal(isBuildPhase({ npm_lifecycle_event: "dev" }), false);
  });

  it("prefers the unpooled URL for migrations", () => {
    const env = {
      DATABASE_URL: "postgresql://pooler.example:6543/postgres",
      DATABASE_URL_UNPOOLED: "postgresql://db.example:5432/postgres",
    };
    assert.equal(databaseUrl(env), env.DATABASE_URL);
    assert.equal(migrationDatabaseUrl(env), env.DATABASE_URL_UNPOOLED);
  });

  it("requires DATABASE_URL with a clear message", () => {
    assert.throws(() => requireDatabaseUrl({}), /DATABASE_URL es obligatoria/);
  });
});
