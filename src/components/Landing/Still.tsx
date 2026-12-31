import Image from "next/image";
import type { ReactNode } from "react";

/**
 * A full-bleed still with a caption in the margin, the way a film print carries
 * its slate. One image, lazy by default, no overlay machinery.
 */
export function Still({
  src,
  alt,
  caption,
  credit,
  children,
  tone = "dark",
}: {
  src: string;
  alt: string;
  caption: string;
  credit: string;
  children?: ReactNode;
  tone?: "dark" | "light";
}) {
  return (
    <figure className="cinema-still relative w-full">
      <div className="relative h-[62svh] w-full overflow-hidden sm:h-[78svh]">
        <div className="f3-parallax absolute inset-0">
          <Image src={src} alt={alt} fill sizes="100vw" quality={60} className="object-cover" />
        </div>
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${
            tone === "dark"
              ? "bg-[linear-gradient(180deg,rgb(15_15_16/0.55)_0%,transparent_38%,rgb(15_15_16/0.85)_100%)]"
              : "bg-[linear-gradient(180deg,rgb(236_233_226/0.15)_0%,transparent_45%,rgb(15_15_16/0.5)_100%)]"
          }`}
        />
        {children ? <div className="absolute inset-0 mx-auto flex w-full max-w-[1200px] flex-col justify-end px-5 pb-10 sm:px-8 sm:pb-14">{children}</div> : null}
      </div>
      <figcaption className="mx-auto flex w-full max-w-[1200px] flex-wrap items-baseline justify-between gap-x-8 gap-y-1 px-5 py-4 sm:px-8">
        <span className="text-[13px] text-[#ffffff]">{caption}</span>
        <span className="text-[13px] text-[#8b8b90]">{credit}</span>
      </figcaption>
    </figure>
  );
}
