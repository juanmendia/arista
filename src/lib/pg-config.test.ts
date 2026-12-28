import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isSupabaseHost,
  isTransactionPooler,
  pgPoolConfig,
  wantsSsl,
} from "./pg-config";

const supabasePooler =
  "postgresql://postgres.project:placeholder@aws-0-sa-east-1.pooler.supabase.com:6543/postgres";
const supabaseDirect =
  "postgresql://postgres.project:placeholder@aws-0-sa-east-1.pooler.supabase.com:5432/postgres";
const local = "postgresql://postgres:placeholder@127.0.0.1:5432/arista";

describe("pg-config", () => {
  it("recognizes Supabase hosts and the transaction pooler", () => {
    assert.equal(isSupabaseHost(supabasePooler), true);
    assert.equal(isTransactionPooler(supabasePooler), true);
    assert.equal(isTransactionPooler(supabaseDirect), false);
    assert.equal(isSupabaseHost(local), false);
  });

  it("enables SSL for Supabase and Vercel, not for local Postgres", () => {
    assert.equal(wantsSsl(supabasePooler, { NODE_ENV: "development" }), true);
    assert.equal(wantsSsl(local, { NODE_ENV: "development" }), false);
    assert.equal(wantsSsl(local, { NODE_ENV: "production" }), false);
    assert.equal(
      wantsSsl("postgresql://db.example:5432/arista", { VERCEL: "1" }),
      true,
    );
  });

  it("reuses a small pool on Vercel serverless", () => {
    const hosted = pgPoolConfig(supabasePooler, { VERCEL: "1", NODE_ENV: "production" });
    assert.equal(hosted.max, 1);
    assert.equal(hosted.allowExitOnIdle, true);
    assert.deepEqual(hosted.ssl, { rejectUnauthorized: false });

    const localPool = pgPoolConfig(local, { NODE_ENV: "development" });
    assert.equal(localPool.max, 5);
    assert.equal(localPool.ssl, undefined);
  });
});
