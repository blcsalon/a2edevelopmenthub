import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { canvasGateDestination, legacyWorkspaceRedirect } from "../src/lib/auth/canvasGate";

const middleware = readFileSync(path.resolve(__dirname, "../src/middleware.ts"), "utf8");

describe("production canvas sign-in gate", () => {
  it("sends a signed-out visitor to sign-in and preserves the requested canvas URL", () => {
    expect(canvasGateDestination("/dashboard", "?tab=history", true, false)).toEqual({
      pathname: "/login",
      next: "/dashboard?tab=history",
    });
  });

  it("gates the workspace routes behind the same account entry", () => {
    for (const path of ["/dashboard", "/canvas", "/canvas/moodboard"]) {
      expect(canvasGateDestination(path, "", true, false)).toEqual({ pathname: "/login", next: path });
      expect(canvasGateDestination(path, "", true, true)).toBeNull();
    }
  });

  it("forwards the historical /dashboard name to the canvas without rendering a page", () => {
    // A page-level `redirect()` answers 200 with a one-second meta refresh, so every sign-in that
    // names /dashboard used to land on a blank screen before the canvas appeared.
    expect(legacyWorkspaceRedirect("/dashboard")).toBe("/canvas");
    expect(legacyWorkspaceRedirect("/canvas")).toBeNull();
    expect(legacyWorkspaceRedirect("/dashboard-settings")).toBeNull();
    expect(middleware).toContain("legacyWorkspaceRedirect(pathname)");
  });

  it("keeps the model directory public — the landing hero links straight to it", () => {
    expect(canvasGateDestination("/models", "", true, false)).toBeNull();
  });

  it("allows local-only self-hosted installs to open the canvas without Supabase", () => {
    expect(canvasGateDestination("/dashboard", "", false, false)).toBeNull();
  });

  it("allows authenticated users and leaves public routes (including the demo) alone", () => {
    expect(canvasGateDestination("/dashboard", "", true, true)).toBeNull();
    expect(canvasGateDestination("/demo", "", true, false)).toBeNull();
    expect(canvasGateDestination("/", "", true, false)).toBeNull();
    expect(canvasGateDestination("/dashboard-settings", "", true, false)).toBeNull();
  });

  it("runs the gate in middleware, before dashboard canvas code is loaded", () => {
    expect(middleware).toContain("canvasGateDestination(pathname, request.nextUrl.search, true, !!user)");
    expect(middleware).toContain("NextResponse.redirect(url)");
  });
});
