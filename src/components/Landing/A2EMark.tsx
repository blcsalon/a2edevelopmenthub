import { A2EMark3D } from "./A2EMark3D";

/**
 * The A2E monogram in real three-dimensional metal: the Blender GLB letters
 * lit and reflective (see A2EMark3D), turning slowly and following the
 * pointer a little — or, with `spin`, auto-rotating slowly and continuously
 * as the hero's does. The rendered lockup underneath is the first paint
 * and the no-JavaScript fallback, so the mark is never blank while the
 * scene loads. Decorative — every use is paired with the A2EFlow wordmark
 * in text, so the mark itself is hidden from assistive technology.
 */
export function A2EMark({
  className = "",
  withWordmark = true,
  spin = false,
}: {
  className?: string;
  withWordmark?: boolean;
  /** Slow continuous auto-rotation instead of the idle sway. */
  spin?: boolean;
}) {
  return (
    <div className={`relative shrink-0 ${className}`}>
      {/* The reference's canvas "powers on" over 900ms, just after the type
          has started to arrive; the same gesture, on the same curve. */}
      <div className="f3-enter-media" style={{ animationDelay: "120ms" }}>
        <A2EMark3D poster="/brand/a2eflow-mark.webp" priority animated spin={spin} interactive />
      </div>
      {/* A soft pool of reflected lime under the metal, where the render's
          floor used to catch the light. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[10%] -bottom-[6%] h-[22%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(185_227_62/0.16),transparent)] blur-md"
      />
      {withWordmark ? (
        <span
          aria-hidden="true"
          className="mt-1 block text-center text-[10px] font-light uppercase tracking-[0.44em] text-[#b9b9be] sm:text-[11px] sm:tracking-[0.5em]"
        >
          A2EFLOW
        </span>
      ) : null}
    </div>
  );
}
