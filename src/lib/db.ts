import { sqlCore, withTxCore } from "./db-core";
import { ensureOptionalSeed } from "./optional-seed";

const cache = globalThis as unknown as {
  optionalSeeded?: Promise<void>;
};

async function seedOptional(): Promise<void> {
  cache.optionalSeeded ??= ensureOptionalSeed().catch((error: unknown) => {
    cache.optionalSeeded = undefined;
    throw error;
  });
  await cache.optionalSeeded;
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  await seedOptional();
  return sqlCore<T>(text, params);
}

export async function withTx<T>(fn: (q: typeof sql) => Promise<T>): Promise<T> {
  await seedOptional();
  return withTxCore(fn);
}
