/**
 * Node's fetch decompresses gzip/deflate bodies but may still expose Content-Encoding
 * on the Response. Returning that Response from a Next.js route handler makes the
 * browser try to decode again → net::ERR_CONTENT_DECODING_FAILED.
 */
export async function proxyUpstreamResponse(upstream: Response): Promise<Response> {
  const body = await upstream.arrayBuffer();
  const headers = new Headers();
  upstream.headers.forEach((value, key) => {
    const lk = key.toLowerCase();
    if (lk === "content-encoding" || lk === "content-length" || lk === "transfer-encoding") {
      return;
    }
    headers.set(key, value);
  });
  return new Response(body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers,
  });
}
