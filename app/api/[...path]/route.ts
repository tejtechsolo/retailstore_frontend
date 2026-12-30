import { isIP } from "node:net";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const inbound = ["content-type", "cookie", "origin", "x-store", "x-razorpay-signature", "x-shipment-signature"];
const outbound = ["content-type", "cache-control", "content-disposition", "retry-after", "ratelimit", "ratelimit-policy", "x-ratelimit-limit", "x-ratelimit-remaining", "x-ratelimit-reset"];
const jsonError = (error: string, status: number) =>
  Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

async function proxy(request: Request, context: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await context.params;
    if (path.some(part => part === "." || part === ".." || /[/\\]/.test(part))) return jsonError("Invalid path", 400);
    const backend = new URL(process.env.API_ORIGIN || "http://127.0.0.1:4000");
    if (backend.username || backend.password || backend.pathname !== "/" || backend.search || backend.hash ||
      (backend.protocol !== "https:" && !(backend.protocol === "http:" && !process.env.VERCEL))) {
      return jsonError("Service unavailable", 503);
    }
    const secret = process.env.API_PROXY_SECRET;
    if (process.env.VERCEL && (!secret || secret.length < 32)) return jsonError("Service unavailable", 503);

    const headers = new Headers();
    for (const key of inbound) {
      const value = request.headers.get(key);
      if (value) headers.set(key, value);
    }
    if (secret) headers.set("x-stock-proxy-secret", secret);
    // Backend Vercel Authentication stays enabled. Only the server supplies its automation bypass.
    const protectionBypass = process.env.API_PROTECTION_BYPASS;
    if (protectionBypass) headers.set("x-vercel-protection-bypass", protectionBypass);
    // On Vercel this header is overwritten by the platform, not supplied by the visitor.
    const ip = process.env.VERCEL ? request.headers.get("x-vercel-forwarded-for") : null;
    if (ip && isIP(ip)) headers.set("x-stock-client-ip", ip);

    let body: ArrayBuffer | undefined;
    if (!["GET", "HEAD"].includes(request.method)) {
      if (Number(request.headers.get("content-length")) > 1024 * 1024) return jsonError("Request too large", 413);
      const reader = request.body?.getReader();
      if (reader) {
        const chunks: Uint8Array[] = [];
        let size = 0;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > 1024 * 1024) {
              await reader.cancel();
              return jsonError("Request too large", 413);
            }
            chunks.push(value);
          }
        } finally {
          reader.releaseLock();
        }
        const joined = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) { joined.set(chunk, offset); offset += chunk.byteLength; }
        body = joined.buffer;
      }
    }
    const url = new URL("/api/" + path.map(encodeURIComponent).join("/"), backend);
    url.search = new URL(request.url).search;
    const upstream = await fetch(url, { method: request.method, headers, body, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(55000) });
    if (upstream.status >= 300 && upstream.status < 400 && upstream.status !== 304) return jsonError("Unexpected API redirect", 502);
    const responseHeaders = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    for (const key of outbound) {
      const value = upstream.headers.get(key);
      if (value) responseHeaders.set(key, value);
    }
    for (const cookie of upstream.headers.getSetCookie()) responseHeaders.append("Set-Cookie", cookie);
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return jsonError("Service unavailable", 503);
  }
}
export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE, proxy as HEAD };
