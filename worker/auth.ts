export type AuthEnv = Env & {
  ADMIN_DEV_BYPASS?: string;
};

function isLocalHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}

export function getAdminEmail(request: Request, env: AuthEnv): string | null {
  const headerEmail = request.headers.get("Cf-Access-Authenticated-User-Email");
  if (headerEmail && headerEmail.trim()) {
    return headerEmail.trim();
  }

  const url = new URL(request.url);
  const localBypass =
    isLocalHost(url.hostname) || String(env.ADMIN_DEV_BYPASS) === "true";

  if (localBypass) {
    return "dev@localhost";
  }

  return null;
}

export function requireAdmin(request: Request, env: AuthEnv): Response | null {
  if (getAdminEmail(request, env)) {
    return null;
  }

  return Response.json(
    {
      error: "Cloudflare Access authentication required.",
      dbConnected: false,
    },
    { status: 401 },
  );
}
