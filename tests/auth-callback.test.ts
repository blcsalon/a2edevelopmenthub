import { describe, expect, it } from "vitest";
import {
  EXCHANGE_TIMEOUT_MS,
  friendlyAuthError,
  isMisroutedAuthReturn,
  loginFailureUrl,
  parseEmailOtpType,
  safeNextPath,
  withTimeout,
} from "../src/lib/auth/callback";

/**
 * The OAuth callback rendered no HTML, so every failure mode — a hung code
 * exchange, a thrown error, a missing code — showed the user a blank white
 * page at /auth/callback with no explanation. These pin the three pieces that
 * keep that from happening: a bounded wait, a safe destination, and a failure
 * URL that carries a reason.
 */
describe("OAuth callback routing", () => {
  it("sends the user to their destination when it is a same-site path", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("/pricing")).toBe("/pricing");
    expect(safeNextPath("/dashboard?tab=runs")).toBe("/dashboard?tab=runs");
  });

  it("refuses to bounce the user to an absolute URL (open redirect)", () => {
    expect(safeNextPath("https://evil.example/steal")).toBe("/dashboard");
    expect(safeNextPath("//evil.example/steal")).toBe("/dashboard");
    expect(safeNextPath("javascript:alert(1)")).toBe("/dashboard");
    expect(safeNextPath(null)).toBe("/dashboard");
    expect(safeNextPath("")).toBe("/dashboard");
  });

  it("always lands on /login with a reason the page can display", () => {
    const url = new URL(loginFailureUrl("https://a2eflow-jdsdev.vercel.app", "invalid code"));
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("error")).toBe("auth_failed");
    expect(url.searchParams.get("detail")).toBe("invalid code");
  });

  it("omits empty detail and caps it at 200 chars", () => {
    const bare = new URL(loginFailureUrl("https://a2eflow-jdsdev.vercel.app"));
    expect(bare.searchParams.has("detail")).toBe(false);

    const long = new URL(loginFailureUrl("https://a2eflow-jdsdev.vercel.app", "x".repeat(500)));
    expect(long.searchParams.get("detail")).toHaveLength(200);
  });

  it("gives up on a hung exchange instead of white-screening forever", async () => {
    const hung = new Promise(() => {});
    await expect(
      withTimeout(hung, 20, "sign-in")
    ).rejects.toThrow(/sign-in timed out/);
  });

  it("passes through fast success and fast failure untouched", async () => {
    await expect(withTimeout(Promise.resolve("ok"), EXCHANGE_TIMEOUT_MS, "sign-in")).resolves.toBe("ok");
    await expect(withTimeout(Promise.reject(new Error("boom")), EXCHANGE_TIMEOUT_MS, "sign-in")).rejects.toThrow("boom");
  });
});

describe("OAuth returns that land on the wrong path", () => {
  it("recovers a code sent to the Site URL root (the observed failure)", () => {
    expect(isMisroutedAuthReturn("/", "?code=9cc6272e-461e-4d2e-93df-763f34afd0a7")).toBe(true);
    expect(isMisroutedAuthReturn("/pricing", "?code=abc&next=%2Fdashboard")).toBe(true);
    expect(isMisroutedAuthReturn("/dashboard", "code=abc")).toBe(true);
  });

  it("leaves the callback itself and API routes alone", () => {
    expect(isMisroutedAuthReturn("/auth/callback", "?code=abc")).toBe(false);
    expect(isMisroutedAuthReturn("/auth/callback/", "?code=abc")).toBe(false);
    expect(isMisroutedAuthReturn("/api/checkout", "?code=abc")).toBe(false);
    expect(isMisroutedAuthReturn("/api/webhook", "?code=abc")).toBe(false);
  });

  it("ignores ordinary pages and the login error ping-pong", () => {
    expect(isMisroutedAuthReturn("/", "")).toBe(false);
    expect(isMisroutedAuthReturn("/", "?utm_source=x")).toBe(false);
    // The callback redirects failures to /login?error=…&detail=… — never
    // error_code/error_description, so this can never loop back.
    expect(isMisroutedAuthReturn("/login", "?error=auth_failed&detail=timed%20out")).toBe(false);
  });

  it("recovers an error return Supabase dropped on the Site URL root", () => {
    // The observed failure: ?error=invalid_request&error_code=flow_state_already_used
    // sat stranded at / where nothing showed it.
    expect(
      isMisroutedAuthReturn(
        "/",
        "?error=invalid_request&error_code=flow_state_already_used&error_description=State+has+already+been+used"
      )
    ).toBe(true);
  });
});

/**
 * Email links are not browser-bound. The PKCE flow made them so: the `code`
 * only exchanges in the browser holding the `code_verifier` cookie, so opening
 * the mail on a phone — or in a webmail in-app browser — failed with "PKCE code
 * verifier not found in storage". Token-hash links carry their proof in the URL
 * instead, and these pin the parsing that makes them safe to trust.
 */
describe("token-hash email links", () => {
  it("accepts the types Supabase issues for email links", () => {
    expect(parseEmailOtpType("magiclink")).toBe("magiclink");
    expect(parseEmailOtpType("signup")).toBe("signup");
    expect(parseEmailOtpType("recovery")).toBe("recovery");
    expect(parseEmailOtpType("email_change")).toBe("email_change");
    expect(parseEmailOtpType("email")).toBe("email");
  });

  it("normalises case and whitespace", () => {
    expect(parseEmailOtpType(" MagicLink ")).toBe("magiclink");
    expect(parseEmailOtpType("SIGNUP")).toBe("signup");
  });

  it("refuses anything it does not recognise instead of guessing", () => {
    expect(parseEmailOtpType(null)).toBeNull();
    expect(parseEmailOtpType("")).toBeNull();
    expect(parseEmailOtpType("phone_change")).toBeNull();
    expect(parseEmailOtpType("../../etc/passwd")).toBeNull();
  });

  it("recovers a token-hash link that landed on the Site URL root", () => {
    expect(isMisroutedAuthReturn("/", "?token_hash=abc123&type=magiclink")).toBe(true);
    expect(isMisroutedAuthReturn("/pricing", "token_hash=abc123&type=signup")).toBe(true);
  });
});

describe("sign-in failure copy", () => {
  it("turns the PKCE verifier error into a next step", () => {
    const message = friendlyAuthError(
      "PKCE code verifier not found in storage. This can happen if the auth flow was initiated in a different browser or device, or if the storage was cleared."
    );
    expect(message).toMatch(/another browser/i);
    expect(message).toMatch(/request a new link/i);
    expect(message).not.toMatch(/PKCE|storage/i);
  });

  it("explains expired and already-used links", () => {
    expect(friendlyAuthError("Email link is invalid or has expired")).toMatch(/expired/i);
    expect(friendlyAuthError("Token has already been used")).toMatch(/already used/i);
  });

  it("keeps an unfamiliar provider message readable and bounded", () => {
    expect(friendlyAuthError("Invalid login credentials")).toBe("Invalid login credentials");
    expect(friendlyAuthError("y".repeat(500))).toHaveLength(200);
    expect(friendlyAuthError(undefined)).toBeUndefined();
  });

  it("reaches the login page as the visible detail", () => {
    const url = new URL(
      loginFailureUrl(
        "https://newa2e1.vercel.app",
        "PKCE code verifier not found in storage"
      )
    );
    expect(url.searchParams.get("error")).toBe("auth_failed");
    expect(url.searchParams.get("detail")).toMatch(/another browser/i);
  });
});
