import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hashPassword(password: string, saltHex = randomBytes(16).toString("hex")): string {
  const derived = scryptSync(password, saltHex, 64).toString("hex");
  return `scrypt$${saltHex}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltHex, expectedHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !expectedHex) return false;
  const derivedHex = scryptSync(password, saltHex, 64).toString("hex");
  const left = Buffer.from(derivedHex);
  const right = Buffer.from(expectedHex);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
