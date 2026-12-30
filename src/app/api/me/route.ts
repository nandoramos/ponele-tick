import { getAuthenticatedUser } from "@/lib/auth-session";

export async function GET() {
  const user = await getAuthenticatedUser();
  const headers = { "Cache-Control": "private, no-store" };
  if (!user) return Response.json({ error: "No autorizado." }, { status: 401, headers });
  // Never accept a user id from a query parameter or a request body.
  return Response.json(user, { headers });
}
