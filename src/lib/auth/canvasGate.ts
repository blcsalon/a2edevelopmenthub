export type CanvasGateDestination = { pathname: "/login" | "/setup"; next: string };

/**
 * `/dashboard` is the historical name for the canvas: every sign-in path still names it. A page
 * that calls `redirect()` answers 200 with a one-second meta refresh, so forwarded links used to
 * sit on a blank page before the canvas loaded. Forwarding it from middleware is a real 307.
 */
export function legacyWorkspaceRedirect(pathname: string): "/canvas" | null {
  return pathname === "/dashboard" ? "/canvas" : null;
}

/** Main workspace routes require a configured, authenticated account. */
export function canvasGateDestination(
  pathname: string,
  search: string,
  configured: boolean,
  authenticated: boolean,
): CanvasGateDestination | null {
  const gated = pathname === "/dashboard" || pathname.startsWith("/dashboard/") || pathname === "/canvas" || pathname.startsWith("/canvas/");
  if (!gated) return null;
  const next = `${pathname}${search}`;
  // Self-hosted installs without Supabase run as a local-first app; account
  // sign-in is only enforced when the deployment explicitly configures it.
  if (!configured) return null;
  if (!authenticated) return { pathname: "/login", next };
  return null;
}
