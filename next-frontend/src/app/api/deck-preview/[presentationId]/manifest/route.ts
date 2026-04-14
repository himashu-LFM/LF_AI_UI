import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { proxyBackendOrigin } from "@/lib/proxyBackendOrigin";

/**
 * Proxies deck preview manifest JSON (PNG dimensions + cache) from agent-core.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ presentationId: string }> },
) {
  const { presentationId } = await context.params;
  const force = request.nextUrl.searchParams.get("force");
  const qs = force ? `?force=${encodeURIComponent(force)}` : "";
  const url = `${proxyBackendOrigin()}/api/v1/presentations/${encodeURIComponent(presentationId)}/deck-preview/manifest${qs}`;

  let upstream: Response;
  try {
    upstream = await fetch(url, { method: "GET", cache: "no-store" });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return Response.json(
      { error: `Cannot reach backend: ${msg}` },
      { status: 502 },
    );
  }

  const text = await upstream.text();
  const headers = new Headers();
  const ct = upstream.headers.get("Content-Type");
  if (ct) headers.set("Content-Type", ct);
  return new Response(text, { status: upstream.status, headers });
}
