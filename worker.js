import { proxyApiRequest } from "./functions/_shared/api-proxy.js";
import { handleNeonProfileMedia } from "./functions/_shared/neon-profile-media.js";
import { handleNeonAuth } from "./functions/_shared/neon-auth.js";
import { handleNeonData } from "./functions/_shared/neon-data.js";
import { proxyMoviesRequest } from "./functions/_shared/movies-proxy.js";

const WISP_UPSTREAM = "https://lunaar.org/wisp/";
const APP_ORIGINS = new Set([
  "https://vaultedd.pages.dev",
  "https://google.maplewoodpublicschools.org",
  "https://studygeometry.cfd",
  "https://xanderis.online",
  "https://vaulted.xjc-notgalaxy.workers.dev",
  "https://cdn.jsdelivr.net",
]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/neon-auth/")) return handleNeonAuth(request);
    if (url.pathname.startsWith("/api/neon-data/")) return handleNeonData(request);
    if (url.pathname === "/api/profile-media") return handleNeonProfileMedia(request, env);
    if (url.pathname.startsWith("/movies-api/")) return proxyMoviesRequest(request, env);
    if (url.pathname.startsWith("/api/")) {
      return proxyApiRequest(request);
    }

    if (url.pathname === "/wisp/" || url.pathname.startsWith("/wisp/")) {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("WebSocket upgrade required", {
          status: 426,
          headers: { "Cache-Control": "no-store" },
        });
      }

      // Accept known Vaulted entry points. Browser scripts cannot forge Origin.
      const origin = request.headers.get("Origin");
      if (origin !== new URL(request.url).origin && !APP_ORIGINS.has(origin)) {
        return new Response("Forbidden", {
          status: 403,
          headers: { "Cache-Control": "no-store" },
        });
      }

      const headers = new Headers({ Upgrade: "websocket" });
      const protocol = request.headers.get("Sec-WebSocket-Protocol");
      // This is the same Wisp endpoint used by Xander's Arcade. It accepts
      // Vaulted's allowed origins, so preserve the validated browser Origin.
      if (origin) headers.set("Origin", origin);
      if (protocol) headers.set("Sec-WebSocket-Protocol", protocol);

      // Cloudflare establishes the upstream WebSocket and passes the upgraded
      // response back to the browser. The Wisp data stays end-to-end framed.
      try {
        const response = await fetch(WISP_UPSTREAM, { method: "GET", headers });
        if (response.status !== 101 || !response.webSocket) {
          return new Response("Wisp upstream refused the WebSocket upgrade", {
            status: 502,
            headers: { "Cache-Control": "no-store" },
          });
        }
        return response;
      } catch {
        return new Response("Wisp upstream is unavailable", {
          status: 502,
          headers: { "Cache-Control": "no-store" },
        });
      }
    }

    return env.ASSETS.fetch(request);
  },
};
