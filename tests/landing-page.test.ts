/**
 * Pins for the shipped landing page: `src/app/page.tsx` renders `ReferenceLanding`, and that is
 * the only landing component anything imports. The nine specs that used to sit beside this one
 * (A2EMark, VideoStack, MarkIntro, Header, HowItWorks, Showcase3D, ResultsGallery…) pinned an
 * earlier landing built from 29 components that no route reaches any more; they were retired with
 * this file, which keeps the invariants that still matter for the page users actually get:
 *
 *  - the hero arrives complete in the server HTML, so nothing waits for script;
 *  - the headline numbers are the real ones, not the count-up's zero state;
 *  - every public asset the page names exists on disk;
 *  - the films are real files, muted, and labelled.
 */
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const page = () => import("../src/app/page");

/**
 * React separates a text child from its neighbour with `<!-- -->`, so the production HTML carries
 * `<span>90<!-- -->+</span>` where the test render carries `<span>90+</span>`. Strip the markers
 * before matching copy, or the assertions pass where the deployed page would not.
 */
const flatten = (html: string) => html.replace(/<!--\s*-->/g, "");

describe("the shipped landing page", () => {
  it("renders the hero complete in the server HTML", async () => {
    const { default: Home } = await page();
    const html = flatten(renderToStaticMarkup(await Home()));
    expect(html).toContain("Make anything.");
    expect(html).toContain("Make it real");
    expect(html).toContain("Your AI film studio, connected");
    // The stats ship as real numbers — the count-up starts at zero only after hydration.
    expect(html).toContain("90+</span></b> models");
    expect(html).toContain("2</span></b> providers");
    expect(html).not.toMatch(/>0\+<\/span>/);
  });

  it("links the two entry points it advertises", async () => {
    const { default: Home } = await page();
    const html = flatten(renderToStaticMarkup(await Home()));
    expect(html).toContain('href="/playground"');
    expect(html).toContain('href="/models"');
    expect(html).toContain('href="/previz"');
    expect(html).toContain('href="/pricing"');
  });

  it("only names public files that exist", async () => {
    const { default: Home } = await page();
    const html = flatten(renderToStaticMarkup(await Home()));
    const assets = [...new Set([...html.matchAll(/(?:src|href|poster)="(\/(?:showcase|brand)\/[^"]+)"/g)].map((m) => m[1]))];
    expect(assets.length).toBeGreaterThan(10);
    const missing = assets.filter((asset) => !existsSync(resolve(__dirname, "..", "public", asset.slice(1))));
    expect(missing).toEqual([]);
  });

  it("plays its films from real files, muted and inline", async () => {
    const { default: Home } = await page();
    const html = flatten(renderToStaticMarkup(await Home()));
    const videos = [...html.matchAll(/<video[^>]*>/g)].map((m) => m[0]);
    expect(videos.length).toBeGreaterThan(0);
    for (const tag of videos) {
      expect(tag).toContain("muted");
      expect(tag).toContain("playsInline");
      const poster = /poster="([^"]+)"/.exec(tag)?.[1];
      expect(poster, tag).toBeTruthy();
      // The poster must be the frame of the clip it belongs to, not another film's still.
      const clip = /src="([^"]+)"/.exec(tag)?.[1] ?? "";
      const family = clip.split("/").pop()!.replace(/(?:-under-25mb)?\.mp4$/, "").replace(/-v7-showcase.*/, "");
      expect(poster!).toContain(family.split("-")[0]);
    }
  });
});
