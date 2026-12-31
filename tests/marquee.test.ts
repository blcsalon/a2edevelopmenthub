import { describe, expect, it } from "vitest";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Marquee } from "../src/components/ui/Marquee";

/**
 * The strip has to be continuous: the track only loops seamlessly when both
 * halves are identical, and a half narrower than the screen leaves a blank
 * stretch at the end of it. These assertions hold the two properties that keep
 * it endless without measuring anything.
 */
describe("the marquee", () => {
  const strip = (repeat?: number) =>
    renderToStaticMarkup(
      createElement(Marquee, { repeat, children: createElement("span", null, "PROMPT") }),
    );

  it("renders two identical halves", () => {
    const html = strip();
    expect(html.split("PROMPT").length - 1).toBe(4);
  });

  it("repeats each half until it overruns the screen, without speeding up", () => {
    const html = strip(4);
    expect(html.split("PROMPT").length - 1).toBe(8);
    // Four copies take four times as long, so the strip travels at one speed.
    expect(html).toContain("animation-duration:84s");
  });

  it("is decorative and pauses under reduced motion", () => {
    expect(strip()).toContain('aria-hidden="true"');
    expect(strip()).toContain("f3-marquee");
  });
});
