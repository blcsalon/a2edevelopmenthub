import Link from "next/link";

const LINKS = [
  { href: "/playground", label: "AI Canvas" },
  { href: "/previz", label: "Previz Studio" },
  { href: "/models", label: "Models" },
  { href: "/pricing", label: "Pricing" },
  { href: "/support", label: "Support" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto w-full border-t border-white/10 bg-[#080a0b] text-white/50">
      <nav
        aria-label="Footer navigation"
        className="mx-auto flex w-full max-w-[1600px] items-center gap-5 overflow-x-auto whitespace-nowrap px-5 py-3 text-[11px] sm:gap-6 sm:px-8 lg:px-10"
      >
        <Link href="/" className="shrink-0 font-bold tracking-tight text-white/85 transition-colors hover:text-white">
          A2EFLOW.
        </Link>
        {LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="shrink-0 transition-colors hover:text-white"
          >
            {item.label}
          </Link>
        ))}
        <span className="ml-auto shrink-0 text-white/35">© {new Date().getFullYear()} A2EFlow</span>
      </nav>
    </footer>
  );
}
