/**
 * LLM / heavy native routes can exceed default serverless or idle limits.
 * Set `export const maxDuration = 300` on Route Handlers when deploying to Vercel.
 * `AI_UPSTREAM_TIMEOUT_MS`: Node fetch to Python agent-core must not hang forever.
 */

/** Allow slow OpenAI / image / chart work on the Python side (4 minutes). */
export const AI_UPSTREAM_TIMEOUT_MS = 240_000;

export async function fetchBackendWithAiTimeout(
  url: string,
  init: RequestInit,
): Promise<Response> {
  return fetch(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(AI_UPSTREAM_TIMEOUT_MS),
  });
}

/** FastAPI often returns `{ "detail": "..." }` or `{ detail: [...] }`. */
export function messageFromApiErrorBody(text: string, status: number): string {
  const t = text.trim();
  if (!t) return `Request failed (${status})`;
  try {
    const j = JSON.parse(t) as { detail?: unknown; message?: string };
    if (typeof j.detail === "string") return j.detail;
    if (Array.isArray(j.detail)) {
      return j.detail
        .map((item) => {
          if (item && typeof item === "object" && "msg" in item) {
            return String((item as { msg?: string }).msg ?? "");
          }
          return typeof item === "string" ? item : JSON.stringify(item);
        })
        .filter(Boolean)
        .join("; ");
    }
    if (typeof j.message === "string") return j.message;
  } catch {
    return t;
  }
  return t;
}
