import { randomBytes, randomUUID } from "node:crypto";

export function newId(): string {
  return randomUUID();
}

export function newPublicToken(): string {
  return randomBytes(32).toString("base64url");
}
