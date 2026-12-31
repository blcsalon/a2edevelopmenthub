/**
 * Helpers for the OAuth callback route. Kept out of route.ts so they can be
 * tested directly: the white-screen bug lived here, and a redirect that goes
 * nowhere visible is exactly the kind of thing a test should catch.
 */

import type { EmailOtpType } from "@supabase/supabase-js";

/** How long the code exchange may take before we give up and say so. */
export const EXCHANGE_TIMEOUT_MS = 8000;

/**
 * Email-link types the callback finishes in-process.
 *
 * Supabase's PKCE flow hands the browser a `code` and expects the matching
 * `code_verifier` cookie, which only exists in the browser that *requested* the
 * link. Email is not browser-bound: people open the mail on a phone, or in a
 * webmail in-app browser, and the verifier is simply not there — the exchange
 * dies with "PKCE code verifier not found in storage". A token-hash link
 * (`?token_hash=…&type=…`) carries the proof of possession in the URL itself,
 * so it verifies in whatever browser opened it. These are the types we accept.
 */
const EMAIL_OTP_TYPES = [
  "magiclink",
  "signup",
  "email",
  "recovery",
  "invite",
  "email_change",
] as const satisfies readonly EmailOtpType[];

/** Accept only the token types above; anything else is refused, not forwarded. */
export function parseEmailOtpType(raw: string | null): EmailOtpType | null {
  const value = (raw ?? "").trim().toLowerCase();
  return (EMAIL_OTP_TYPES as readonly string[]).includes(value)
    ? (value as EmailOtpType)
    : null;
}

const PKCE_HINT =
  "That sign-in link belongs to another browser. Request a new link and open it in the same browser you asked from.";
const EXPIRED_HINT =
  "That sign-in link has expired or was already used. Request a new link to continue.";

/**
 * Turn provider boilerplate into something a person can act on.
 *
 * The callback used to print Supabase's error verbatim, so a link opened in the
 * wrong browser surfaced as "PKCE code verifier not found in storage. This can
 * happen if the auth flow was initiated in a different browser or device…" —
 * accurate, but it reads like a stack trace and suggests no next step.
 */
export function friendlyAuthError(detail?: string): string | undefined {
  const raw = (detail ?? "").trim();
  if (!raw) return undefined;
  const lower = raw.toLowerCase();
  if (lower.includes("code verifier") || lower.includes("pkce")) return PKCE_HINT;
  if (
    lower.includes("expired") ||
    lower.includes("already been used") ||
    lower.includes("already used") ||
    lower.includes("invalid or has expired")
  ) {
    return EXPIRED_HINT;
  }
  return raw.slice(0, 200);
}

/**
 * Post-login destination. Only same-site relative paths are allowed —
 * `next` comes from the query string, and an absolute URL there is an
 * open redirect ("sign in, get sent to an attacker's site").
 */
export function safeNextPath(next: string | null): string {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return "/dashboard";
}

/** Where to send the user when sign-in fails, with a reason worth showing. */
export function loginFailureUrl(origin: string, detail?: string): string {
  const url = new URL("/login", origin);
  url.searchParams.set("error", "auth_failed");
  const message = (friendlyAuthError(detail) ?? "").trim().slice(0, 200);
  if (message) url.searchParams.set("detail", message);
  return url.toString();
}

/**
 * True when an OAuth return landed on the wrong path.
 *
 * When a Supabase redirect URL is missing from the allow-list — or when the
 * flow fails and Supabase falls back to the Site URL — the return arrives at
 * the root as `/?code=…` (success) or `/?error=…&error_code=…&error_description=…`
 * (failure), where nothing reads it. The result was a stuck, blank page
 * ("white screen upon signing in"). Sending the return to /auth/callback
 * recovers both: a live code still exchanges (the PKCE verifier cookie is
 * still there), and an error becomes a visible message on /login.
 */
export function isMisroutedAuthReturn(pathname: string, search: string): boolean {
  if (pathname === "/auth/callback" || pathname.startsWith("/auth/callback/")) return false;
  if (pathname.startsWith("/api/")) return false;
  const query = search.startsWith("?") ? search.slice(1) : search;
  if (!query) return false;
  const params = new URLSearchParams(query);
  return (
    params.get("code") !== null ||
    // A token-hash link is also finished at /auth/callback; if a template or a
    // Site-URL fallback drops it on the root, it must not be ignored.
    params.get("token_hash") !== null ||
    params.get("error_code") !== null ||
    params.get("error_description") !== null
  );
}

/** Reject after `ms` instead of waiting forever. */
export function withTimeout<T>(promise: Promise<T>, ms: number, what: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${what} timed out after ${ms / 1000}s`)), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      }
    );
  });
}
