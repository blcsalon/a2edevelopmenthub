"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { browserSupabaseConfigured, createClient } from "@/lib/supabase/client";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/models", label: "Models" },
  { href: "/playground", label: "Playground" },
  { href: "/previz", label: "Previz" },
  { href: "/canvas", label: "Canvas" },
  { href: "/community", label: "Community" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const authEnabled = browserSupabaseConfigured();
  const [account, setAccount] = useState<{ username: string; email: string } | null>(null);
  const [credits, setCredits] = useState<number | null>(null);

  useEffect(() => {
    if (!authEnabled) {
      setAccount(null);
      setCredits(null);
      return;
    }

    let alive = true;
    const supabase = createClient();

    const loadAccount = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!alive) return;
      if (!user) {
        setAccount(null);
        setCredits(null);
        return;
      }

      const email = user.email ?? "";
      const metadata = user.user_metadata ?? {};
      const username = String(
        metadata.full_name ?? metadata.name ?? metadata.user_name ??
        metadata.preferred_username ?? email.split("@")[0] ?? "Account"
      ).trim() || "Account";
      setAccount({ username, email });

      try {
        const response = await fetch("/api/wallets", { cache: "no-store" });
        const result = response.ok ? await response.json() : null;
        if (alive) setCredits(
          typeof result?.a2eflow?.credits === "number" ? result.a2eflow.credits : null
        );
      } catch {
        if (alive) setCredits(null);
      }
    };

    void loadAccount();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      void loadAccount();
    });
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, [authEnabled]);

  return (
    <header className="sticky top-0 z-[100] h-[52px] shrink-0 border-b border-white/[.09] bg-[#090b0c]/95 text-white shadow-[0_8px_28px_rgba(0,0,0,.16)] backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1600px] items-center gap-5 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="A2EFlow home" className="flex shrink-0 items-center gap-2.5">
          <span className="grid h-7 w-7 place-items-center rounded-[8px] bg-[#d4ff4f] text-[10px] font-black tracking-[-.1em] text-black">A2</span>
          <span className="text-[14px] font-bold tracking-[-.055em]">A2EFLOW</span>
        </Link>
        <nav aria-label="Main navigation" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 lg:gap-5">
          {LINKS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-[52px] shrink-0 items-center px-2 text-[11px] font-medium transition-colors sm:px-2.5 ${active ? "text-[#d4ff4f] after:absolute after:inset-x-2 after:bottom-0 after:h-[2px] after:bg-[#d4ff4f]" : "text-white/60 hover:text-white"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        {account ? (
          <div className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[.045] px-3 py-1.5">
            <span className="whitespace-nowrap text-[10px] font-semibold text-[#d4ff4f]">
              {credits === null ? "Credits —" : `${credits.toLocaleString()} credits`}
            </span>
            <span className="h-3 w-px bg-white/15" />
            <span title={account.email} className="max-w-[120px] truncate text-[10px] font-medium text-white/75">
              {account.username}
            </span>
          </div>
        ) : (
          <Link href="/login" className="inline-flex h-8 shrink-0 items-center rounded-full bg-[#d4ff4f] px-4 text-[10px] font-bold text-[#10130a] transition hover:bg-[#e2ff83]">
            Log in
          </Link>
        )}
      </div>
    </header>
  );
}
