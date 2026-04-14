import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Allow long OpenAI / native slide work when deployed (Vercel Pro+). */
export const maxDuration = 300;

import { fetchBackendWithAiTimeout } from "@/lib/aiUpstreamProxy";
import { proxyBackendOrigin } from "@/lib/proxyBackendOrigin";
import { proxyUpstreamResponse } from "@/lib/proxyUpstreamResponse";

export async function POST(request: NextRequest, context: { params: Promise<{ slideId: string }> }) {
  const { slideId } = await context.params;

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ errorCode: "INVALID_JSON", message: "Request body must be JSON" }, { status: 400 });
  }

  const url = `${proxyBackendOrigin()}/api/v1/slides/${encodeURIComponent(slideId)}/ai-edit`;
  let upstream: Response;
  try {
    upstream = await fetchBackendWithAiTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return Response.json(
      {
        errorCode: "UPSTREAM_UNREACHABLE",
        message: `Cannot reach backend at ${proxyBackendOrigin()}: ${msg}`,
        detail: msg,
      },
      { status: 502 },
    );
  }

  if (!upstream.ok) {
    const text = await upstream.text().catch(() => "");
    return new Response(text || "Upstream error", { status: upstream.status });
  }

  return proxyUpstreamResponse(upstream);
}

