import { proxyMoviesRequest } from "../_shared/movies-proxy.js";

export function onRequest({ request, env }) {
  return proxyMoviesRequest(request, env);
}
