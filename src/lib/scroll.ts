/**
 * Scroll plumbing for the pinned scenes. One passive listener, one rAF, DOM
 * writes only — no React state per frame, no dependency.
 */

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/** 0 when the element's top reaches the bottom of the viewport, 1 when its bottom leaves the top. */
export function coverProgress(el: HTMLElement): number {
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight;
  return clamp((vh - rect.top) / (vh + rect.height));
}

/** 0 at the moment a tall pinned wrapper starts scrolling, 1 when its last screen is reached. */
export function throughProgress(el: HTMLElement): number {
  const rect = el.getBoundingClientRect();
  const distance = Math.max(el.offsetHeight - window.innerHeight, 1);
  return clamp(-rect.top / distance);
}

/** 0 → 1 across a window of a scroll progress: the shape every reveal shares. */
export function windowed(value: number, from: number, to: number): number {
  return clamp((value - from) / (to - from));
}

/** Eased 0 → 1, so a hand-over accelerates and settles instead of snapping. */
export function eased(value: number): number {
  return 1 - Math.pow(1 - clamp(value), 3);
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Runs `update` on scroll and resize until the returned function is called. */
export function track(update: () => void): () => void {
  let frame = 0;
  const run = () => {
    frame = 0;
    update();
  };
  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(run);
  };
  update();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  return () => {
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    if (frame) cancelAnimationFrame(frame);
  };
}
