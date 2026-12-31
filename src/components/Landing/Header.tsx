"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { ActionLink } from "@/components/ui/ActionLink";

/** Inline destinations: the five the bar marks as current, in page order. */
const SECTIONS = [
  ["platform", "Platform"],
  ["templates", "Workflows"],
  ["models", "Models"],
  ["drive-showcases", "Showcase"],
  ["about", "About"],
] as const;

/** The expanded menu: four groups, the way the reference groups its own. */
const menuGroups = (authEnabled: boolean): { heading: string; links: [string, string][] }[] => [
  {
    heading: "Platform",
    links: [
      ["/dashboard", "Canvas"],
      ["/playground", "Playground"],
      ["/pricing", "Cost estimates"],
      ["/canvas?studio=previz", "Director Studio"],
    ],
  },
  {
    heading: "Explore",
    links: [
      ["/models", "Model directory"],
      ["/#drive-showcases", "Media showcase"],
      ["/#templates", "Workflow recipes"],
      ["/#results", "Real outputs"],
    ],
  },
  {
    heading: "Resources",
    links: [
      ["/setup", "Setup guide"],
      ["/models", "Model information"],
      ["/support", "Support"],
      ["/pricing", "Provider pricing"],
    ],
  },
  {
    heading: "Get started",
    links: [
      ["/playground", "Open Playground"],
      ["/dashboard", "Open workspace"],
      ...(authEnabled ? ([["/login", "Sign in"]] as [string, string][]) : []),
      ["/dashboard", "Create account"],
    ],
  },
];

const MOBILE_SECTIONS = [
  ["templates", "Workflows"],
  ["models", "Models"],
  ["pricing", "Pricing"],
] as const;

export function LandingHeader({ authEnabled }: { authEnabled: boolean }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [onLight, setOnLight] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeMobileNav = () => setMobileOpen(false);

  useEffect(() => {
    const syncHash = () => setActiveSection(window.location.hash.slice(1));
    syncHash();
    window.addEventListener("hashchange", syncHash);
    const observed = SECTIONS.map(([id]) => document.getElementById(id)).filter(
      (section): section is HTMLElement => Boolean(section),
    );
    if (typeof IntersectionObserver === "undefined" || observed.length === 0) {
      return () => window.removeEventListener("hashchange", syncHash);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActiveSection((visible.target as HTMLElement).id);
      },
      { rootMargin: "-18% 0px -68% 0px", threshold: 0 },
    );
    observed.forEach((section) => observer.observe(section));
    return () => {
      window.removeEventListener("hashchange", syncHash);
      observer.disconnect();
    };
  }, []);

  // The header also has to survive the page inverting under it: it flips to
  // dark type whenever a light scene is passing beneath the bar.
  useEffect(() => {
    const sections = () => Array.from(document.querySelectorAll<HTMLElement>("[data-light-section]"));
    let light = sections();
    const onScroll = () => {
      setScrolled(window.scrollY > 64);
      const under = light.some((el) => {
        const rect = el.getBoundingClientRect();
        return rect.top <= 64 && rect.bottom > 64;
      });
      setOnLight(under);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const timer = window.setTimeout(() => {
      light = sections();
      onScroll();
    }, 120);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.clearTimeout(timer);
    };
  }, []);

  // Escape closes and returns focus; Tab stays inside the panel; the page
  // behind it stops scrolling while it is open.
  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusables = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [],
      );

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      // The toggle lives outside the panel: closing on its pointerdown would
      // let the following click reopen what the pointer just dismissed.
      if (panelRef.current?.contains(target) || menuButtonRef.current?.contains(target)) return;
      setMobileOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    focusables()[0]?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [mobileOpen]);

  const linkClass = (id: string) =>
    `f3-nav-link transition-colors duration-[var(--dur-feedback)] ${
      activeSection === id ? "font-semibold" : "opacity-70 hover:opacity-100"
    }`;

  return (
    <header ref={headerRef} data-scrolled={scrolled} data-on-light={onLight} className="a2e-public-header fixed inset-x-0 top-0 z-40">
      <span aria-hidden="true" className="f3-progress" />
      <div className="relative mx-auto flex h-16 w-full max-w-[1600px] items-center gap-6 px-5 sm:px-8">
        <Link href="/" className="flex shrink-0 items-center text-[15px] font-medium tracking-[-0.02em] text-current" aria-label="A2EFlow home" onClick={closeMobileNav}>
          A2EFLOW
        </Link>

        <nav aria-label="Main navigation" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 text-[14px] tracking-[-0.01em] lg:flex">
          {SECTIONS.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={activeSection === id ? "location" : undefined}
              onClick={() => setActiveSection(id)}
              className={linkClass(id)}
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="flex-1" />

        {authEnabled ? (
          <Link href="/login" className="hidden text-[13px] opacity-70 transition-opacity hover:opacity-100 sm:block">
            Sign in
          </Link>
        ) : null}
        <ActionLink href="/playground" onClick={closeMobileNav} className="a2e-header-cta hidden sm:inline-flex">
          Playground
        </ActionLink>
        <button
          ref={menuButtonRef}
          type="button"
          className="a2e-header-menu grid h-10 w-10 shrink-0 place-items-center rounded-[4px] border border-[#242427] bg-[#0a0a0b] text-[#ffffff] transition-colors hover:border-[#8b8b90]"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-controls="a2e-mobile-navigation"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="a2e-mobile-navigation"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="f3-menu fixed inset-0 z-50 overflow-y-auto bg-[#0a0a0b] text-white"
        >
          <div className="mx-auto w-full max-w-[1600px] px-5 pb-16 pt-5 sm:px-8">
            <div className="flex h-11 items-center justify-between">
              <span className="text-[15px] font-medium tracking-[-0.02em]">
                A2EFLOW
              </span>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  menuButtonRef.current?.focus();
                }}
                className="grid h-10 w-10 place-items-center rounded-full border border-[#2b2b30] text-white transition-colors hover:border-white"
                aria-label="Close navigation menu"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-12 grid gap-10 border-t border-[#242427] pt-8 sm:grid-cols-2 lg:grid-cols-4">
              {menuGroups(authEnabled).map((group, groupIndex) => (
                <div key={group.heading} style={{ animationDelay: `${60 + groupIndex * 50}ms` }} className="f3-in">
                  <h2 className="text-[12px] uppercase tracking-[0.09em] text-[#7c7c82]">{group.heading}</h2>
                  <ul className="mt-5 space-y-1">
                    {group.links.map(([href, label], index) => (
                      <li key={`${group.heading}-${label}-${href}`}>
                        <Link
                          href={href}
                          onClick={closeMobileNav}
                          style={{ animationDelay: `${120 + groupIndex * 50 + index * 50}ms` }}
                          className="f3-menu-link group flex items-baseline justify-between gap-4 py-1.5 text-[clamp(1.05rem,1.5vw,1.35rem)] tracking-[-0.02em] text-white/85 transition-colors hover:text-white"
                        >
                          <span className="transition-transform duration-200 ease-out group-hover:translate-x-1">{label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Section links, so the panel also works the way the old mobile menu did. */}
            <div className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#242427] pt-5 text-[13px] sm:hidden">
              {MOBILE_SECTIONS.map(([id, label]) => (
                <a
                  key={id}
                  href={`#${id}`}
                  aria-current={activeSection === id ? "location" : undefined}
                  onClick={() => {
                    setActiveSection(id);
                    closeMobileNav();
                  }}
                  className={activeSection === id ? "font-semibold text-white" : "text-[#8b8b90]"}
                >
                  {label}
                </a>
              ))}
            </div>

            <div className="mt-14 flex flex-wrap items-end justify-between gap-8 border-t border-[#242427] pt-8">
              <div style={{ animationDelay: "320ms" }} className="f3-in">
                <p className="studio-display max-w-[20ch] text-[clamp(1.7rem,3.4vw,3rem)] font-normal text-white">
                  Your next creative pipeline starts here.
                </p>
                <p className="mt-3 text-sm text-[#8b8b90]">Connect models. Create. Compare. Continue.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3" style={{ animationDelay: "380ms" }}>
                <ActionLink href="/dashboard" onClick={closeMobileNav}>
                  Open A2EFlow
                </ActionLink>
                {authEnabled ? (
                  <Link href="/login" onClick={closeMobileNav} className="text-sm text-[#8b8b90] underline decoration-[#3a3a3d] underline-offset-[6px] hover:text-white">
                    Sign in
                  </Link>
                ) : null}
                <Link href="/playground" onClick={closeMobileNav} className="text-sm text-[#8b8b90] underline decoration-[#3a3a3d] underline-offset-[6px] hover:text-white">
                  Open Playground
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
