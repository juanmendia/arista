import { headers } from "next/headers";
import {
  getIdentity,
  requireIdentity,
} from "../../cursor/identity.js";

export type Viewer = {
  verified: true;
  sub: string;
  email: string;
  name: string;
  kind: "person" | "key";
  simulated?: boolean;
};

export async function viewerFromRequest(request: Request): Promise<Viewer | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  return identity as Viewer;
}

export async function viewerFromHeaders(): Promise<Viewer | null> {
  const identity = await getIdentity(await headers());
  if (!identity.verified) return null;
  return identity as Viewer;
}
