const APP_ORIGINS = new Set([
  "https://vaultedd.pages.dev",
  "https://google.maplewoodpublicschools.org",
  "https://studygeometry.cfd",
  "https://xanderis.online",
  "https://vaulted.xjc-notgalaxy.workers.dev",
]);

export async function proxyMoviesRequest(request, env) {
  const incoming = new URL(request.url);
  const origin = request.headers.get("Origin");
  if (origin && origin !== "null" && origin !== incoming.origin && !APP_ORIGINS.has(origin)) {
    return new Response("Forbidden", { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  const base = String(env.MOVIES_API_URL || "").trim().replace(/\/+$/, "");
  if (!base) {
    return new Response("Movies service is not configured", {
      status: 503,
      headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  if (!/^https:\/\//i.test(base)) {
    return new Response("Movies service URL must use HTTPS", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD", "Cache-Control": "no-store" },
    });
  }

  const path = incoming.pathname.slice("/movies-api".length) || "/";
  const target = `${base}${path}${incoming.search}`;
  const headers = new Headers(request.headers);
  for (const header of ["Host", "Origin", "Referer", "Cookie", "Authorization"]) headers.delete(header);
  try {
    const upstream = await fetch(target, { method: request.method, headers, redirect: "follow" });
    const responseHeaders = new Headers(upstream.headers);
    responseHeaders.delete("Set-Cookie");
    responseHeaders.set("Access-Control-Allow-Origin", "*");
    responseHeaders.set("Cache-Control", "no-store");
    return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: responseHeaders });
  } catch {
    return new Response("Movies service is temporarily unavailable", {
      status: 502,
      headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
