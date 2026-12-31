import type { ReactNode } from "react";

/**
 * An editorial section: a hairline, a small label with its count set as a
 * superscript, then whatever the section has to say. Everything left aligned.
 */
export function Section({
  id,
  label,
  count,
  title,
  lede,
  children,
  wide = false,
  className = "",
  side = "",
}: {
  id?: string;
  label?: string;
  count?: number;
  title?: string;
  lede?: string;
  children: ReactNode;
  wide?: boolean;
  className?: string;
  side?: string;
}) {
  return (
    <section id={id} className={`relative w-full scroll-mt-24 ${className}`}>
      <div className={`mx-auto w-full ${wide ? "max-w-[1600px]" : "max-w-[1320px]"} px-5 sm:px-8`}>
        {label ? (
          <div className="flex items-baseline justify-between border-t border-[#242427] pt-3">
            <span className="f3-label">
              {label}
              {typeof count === "number" ? <sup>({count})</sup> : null}
            </span>
            <span className="f3-label hidden sm:inline">{side}</span>
          </div>
        ) : null}

        {title ? (
          <h2 className="f3-display studio-display mt-8 max-w-[20ch] font-normal text-white">{title}</h2>
        ) : null}
        {lede ? <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-[#8b8b90]">{lede}</p> : null}

        <div className={label || title ? "pb-20 pt-10 sm:pb-28 sm:pt-14" : "py-20 sm:py-28"}>{children}</div>
      </div>
    </section>
  );
}

/** A label and its value on one baseline, separated by a hairline. */
export function Spec({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-t border-[#242427] py-4">
      <dt className="text-[13px] text-[#8b8b90]">{label}</dt>
      <dd className="text-sm text-white studio-nums text-right">{children}</dd>
    </div>
  );
}
