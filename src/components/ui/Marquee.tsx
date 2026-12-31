import { Fragment, type ReactNode } from "react";

/**
 * One horizontal strip that never ends. The children are rendered as two
 * identical halves and the track translates exactly half its width, so the seam
 * is invisible; no script, no measurement.
 *
 * `repeat` is the number of copies inside each half. One copy is usually
 * narrower than the viewport, which is what leaves a blank stretch at the end
 * of the strip — so the content is repeated until a half comfortably overruns
 * any screen. The duration is kept proportional, so more copies do not make the
 * strip faster.
 */
export function Marquee({
  children,
  repeat = 2,
  className = "",
}: {
  children: ReactNode;
  repeat?: number;
  className?: string;
}) {
  const half = (id: string) => (
    <div key={id} className="flex shrink-0 items-center">
      {Array.from({ length: repeat }, (_, copy) => (
        <Fragment key={copy}>{children}</Fragment>
      ))}
    </div>
  );

  return (
    <div className={`relative w-full overflow-hidden ${className}`} aria-hidden="true">
      <div className="f3-marquee" style={{ animationDuration: `${21 * repeat}s` }}>
        {half("a")}
        {half("b")}
      </div>
    </div>
  );
}
