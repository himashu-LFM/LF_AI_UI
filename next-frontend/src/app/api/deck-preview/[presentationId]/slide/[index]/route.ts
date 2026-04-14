import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { proxyBackendOrigin } from "@/lib/proxyBackendOrigin";

/**
 * Proxies a single slide PNG for deck preview (same-origin for <img src>).
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ presentationId: string; index: string }> },
) {
  const { presentationId, index } = await context.params;
  const url = `${proxyBackendOrigin()}/api/v1/presentations/${encodeURIComponent(presentationId)}/deck-preview/slide/${encodeURIComponent(index)}`;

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

  if (!upstream.ok) {
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
      },
    });
  }

  const headers = new Headers();
  const ct = upstream.headers.get("Content-Type");
  if (ct) headers.set("Content-Type", ct);
  headers.set("Cache-Control", "private, max-age=60");
  return new Response(upstream.body, { status: 200, headers });
}
