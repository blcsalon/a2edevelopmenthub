import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  EXCHANGE_TIMEOUT_MS,
  loginFailureUrl,
  parseEmailOtpType,
  safeNextPath,
  withTimeout,
} from "@/lib/auth/callback";

/**
 * OAuth / email-link return point. Turns the one-time credential into a session
 * cookie, then sends the user on to wherever they were headed.
 *
 * This route is the "white screen upon signing in" spot: it renders no HTML of
 * its own, so if the exchange hangs the browser sits on a blank page at
 * /auth/callback, and if it threw, the user got a bare 500. Now every failure
 * — timeout, network, bad code, thrown error — redirects to /login with a
 * reason the login page actually displays.
 *
 * Two kinds of return arrive here:
 *
 *  - `?code=…` from Google OAuth, and from email links sent while the project
 *    used the default PKCE template. The code is bound to a `code_verifier`
 *    cookie, so it only works in the browser that started the flow.
 *  - `?token_hash=…&type=…` from the token-hash email templates. The proof is
 *    in the URL, so a link opened on a phone or in a webmail in-app browser
 *    still signs in — that flow used to die with "PKCE code verifier not found
 *    in storage" whenever mail was opened somewhere other than where it was
 *    requested.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = parseEmailOtpType(searchParams.get("type"));
  const next = safeNextPath(searchParams.get("next"));

  // Supabase sends error details back in the query string on provider failures
  // (e.g. the user cancelled Google's consent screen). Surface them.
  if (!code && !tokenHash) {
    const detail =
      searchParams.get("error_description") ?? searchParams.get("error") ?? undefined;
    return NextResponse.redirect(loginFailureUrl(origin, detail));
  }

  // A token hash without a type we recognise cannot be verified, and guessing
  // the type would just turn into a confusing provider error.
  if (!code && !otpType) {
    return NextResponse.redirect(
      loginFailureUrl(origin, "That sign-in link is not supported. Request a new one.")
    );
  }

  try {
    const supabase = await createClient();
    const { error } = await withTimeout(
      tokenHash && otpType
        ? supabase.auth.verifyOtp({ type: otpType, token_hash: tokenHash })
        : supabase.auth.exchangeCodeForSession(code as string),
      EXCHANGE_TIMEOUT_MS,
      "sign-in"
    );
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
    return NextResponse.redirect(loginFailureUrl(origin, error.message));
  } catch (e) {
    return NextResponse.redirect(
      loginFailureUrl(origin, e instanceof Error ? e.message : String(e))
    );
  }
}
