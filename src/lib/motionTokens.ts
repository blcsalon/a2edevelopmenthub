/**
 * The landing's entrance timing, as one definition.
 *
 * The reference reveals every line with the same gesture — opacity 0 → 1, blur
 * 8px → 0, rise 24px → 0 over 1.1s on an expo-out curve, staggered ~60ms apart
 * from 0.35s — so the values live here rather than being sprinkled through
 * markup. `globals.css` carries the same numbers as custom properties for CSS
 * that needs no JavaScript; `tests/landing-motion.test.ts` holds the two in
 * step, so changing one without the other fails.
 */
export const ENTRANCE = {
  /** Opacity, blur and rise together — the reference's one reveal. */
  reveal: { duration: 1100, delay: 350, blur: 8, rise: 24 },
  /** One line after the next, and the widest gap the reference ever uses. */
  stagger: 60,
  staggerMax: 510,
  /** The reference's own curve: explosive start, long settle. */
  ease: "cubic-bezier(0.16, 1, 0.3, 1)",
  /** The headline clip and the media scale: same curve, quicker. */
  head: { duration: 900, delay: 140 },
  media: { duration: 1000, delay: 260 },
  /** The mark arrives just ahead of the text it belongs to. */
  canvas: { duration: 900, delay: 0 },
  /** Scroll reveals start slightly earlier on screen than they used to. */
  revealMargin: "0px 0px -8% 0px",
} as const;

/** Delay for the `index`th line of a staggered entrance, in milliseconds. */
export function staggerDelay(index: number): number {
  return ENTRANCE.reveal.delay + Math.min(Math.max(index, 0) * ENTRANCE.stagger, ENTRANCE.staggerMax);
}

/** The same delay as a CSS custom property, for inline styles. */
export function staggerStyle(index: number): { animationDelay: string } {
  return { animationDelay: `${staggerDelay(index)}ms` };
}
