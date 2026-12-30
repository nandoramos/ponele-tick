import type { NextRequest } from "next/server";
import { handlers, isAuthConfigured } from "@/auth";

function unavailable() {
  return Response.json({ error: "Inicio de sesión aún no configurado." }, { status: 503, headers: { "Cache-Control": "no-store" } });
}

export function GET(request: NextRequest) {
  if (!isAuthConfigured()) return unavailable();
  return handlers.GET(request);
}

export function POST(request: NextRequest) {
  if (!isAuthConfigured()) return unavailable();
  return handlers.POST(request);
}
