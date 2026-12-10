import "server-only";

/**
 * The origin the server may call back into (the eve agent at /eve/v1/*) with its own credentials.
 * Never trust the request's Host header blindly: a forged Host would send the OIDC token elsewhere.
 * The request origin is only used when its host is on this allowlist.
 */
function allowedHosts(): Set<string> {
  const hosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
  for (const value of [
    process.env.APP_ORIGIN,
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    if (!value) continue;
    try {
      hosts.add(new URL(value.startsWith("http") ? value : `https://${value}`).hostname);
    } catch {}
  }
  return hosts;
}

export function trustedOrigin(request: Request): string {
  const url = new URL(request.url);
  if (allowedHosts().has(url.hostname)) return url.origin;
  throw new Error(`Refusing to call back to untrusted host ${url.hostname}. Set APP_ORIGIN to allow it.`);
}
