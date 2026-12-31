import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "quiet";
type Size = "md" | "sm";

const BASE =
  "inline-flex items-center justify-center gap-3 rounded-full font-medium tracking-[-0.01em] transition-[background-color,border-color,color,opacity] duration-[var(--dur-feedback)] ease-out";

const VARIANT: Record<Variant, string> = {
  // White pill on black: the move Format-3 makes for every primary action.
  primary: "bg-white text-[#0a0a0b] hover:bg-[#d8d8d8]",
  secondary: "border border-[#3a3a3d] text-white hover:border-white",
  quiet: "text-white underline decoration-[#3a3a3d] underline-offset-[6px] hover:decoration-[#c6a566]",
};

const SIZE: Record<Size, string> = {
  md: "min-h-12 pl-6 pr-5 text-sm",
  sm: "min-h-9 pl-4 pr-3 text-[13px]",
};

export function ActionLink({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return (
    <Link {...props} className={`${BASE} ${VARIANT[variant]} ${SIZE[size]} ${className}`}>
      {children}
      {variant === "quiet" ? null : (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M4 12h15M13 6l6 6-6 6" />
        </svg>
      )}
    </Link>
  );
}
