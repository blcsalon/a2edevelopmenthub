"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";

/**
 * An editorial row that reveals its image beside the cursor on hover. Position
 * is written straight to the node on pointermove — no state per frame, no
 * re-render — and the whole behaviour is skipped on touch or reduced motion.
 */
export function PreviewRow({
  href,
  index,
  title,
  body,
  image,
  caption,
}: {
  href: string;
  index: number;
  title: string;
  body: string;
  image: string;
  caption: string;
}) {
  const previewRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const canHover = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const follow = (event: React.PointerEvent<HTMLAnchorElement>) => {
    const node = previewRef.current;
    if (!node) return;
    const x = Math.min(event.clientX + 28, window.innerWidth - 300);
    const y = Math.min(event.clientY - 90, window.innerHeight - 240);
    node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };

  return (
    <li className="border-t border-[#242427]">
      <Link
        href={href}
        onPointerEnter={() => setOpen(canHover())}
        onPointerLeave={() => setOpen(false)}
        onPointerMove={follow}
        onFocus={() => setOpen(canHover())}
        onBlur={() => setOpen(false)}
        className="group flex flex-col gap-2 py-7 sm:flex-row sm:items-baseline sm:gap-12"
      >
        <span className="studio-nums w-10 shrink-0 text-[13px] text-[#8b8b90]">{String(index + 1).padStart(2, "0")}</span>
        <span className="w-full max-w-[16rem] shrink-0 text-[clamp(1.4rem,2.4vw,2rem)] leading-none tracking-[-0.03em] text-white transition-transform duration-300 ease-out group-hover:translate-x-2">
          {title}
        </span>
        <span className="max-w-[52ch] text-sm leading-relaxed text-[#8b8b90]">{body}</span>
      </Link>

      <div
        ref={previewRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-30 hidden w-[260px] will-change-transform sm:block"
      >
        <div
          className={`overflow-hidden border border-[#3a3a3d] bg-[#0a0a0b] transition-[opacity,scale] duration-[260ms] ease-out ${
            open ? "scale-100 opacity-100" : "scale-95 opacity-0"
          }`}
        >
          <div className="relative aspect-[4/3] w-full">
            <Image src={image} alt="" fill sizes="260px" quality={60} className="object-cover" />
          </div>
          <span className="block px-2.5 py-1.5 text-[11px] text-[#8b8b90]">{caption}</span>
        </div>
      </div>
    </li>
  );
}
