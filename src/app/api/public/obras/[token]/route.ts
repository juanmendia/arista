import { loadPublicObra } from "@/lib/public-obra";
import { noStore } from "@/lib/session";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const obra = await loadPublicObra(token);
  if (!obra) {
    return Response.json(
      { error: "No encontramos esa obra." },
      { status: 404, headers: noStore() },
    );
  }
  return Response.json(obra, { headers: noStore() });
}
