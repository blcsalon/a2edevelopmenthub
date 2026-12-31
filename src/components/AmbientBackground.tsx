"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * One site-wide ambient layer. Routes only tune its opacity; timing, palette,
 * blur and motion remain global so navigation never changes the animation.
 */
export function AmbientBackground() {
  const pathname = usePathname();
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const updateVisibility = () => setPageVisible(document.visibilityState === "visible");
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  const strength =
    pathname === "/" ? 1 :
    pathname === "/login" || pathname === "/setup" ? 0.6 :
    pathname.startsWith("/models") || pathname.startsWith("/pricing") ||
    pathname.startsWith("/support") || pathname.startsWith("/privacy") ||
    pathname.startsWith("/terms") || pathname.startsWith("/refunds") ? 0.7 :
    pathname.startsWith("/canvas") || pathname.startsWith("/demo") ||
    pathname.startsWith("/campaigns") ? 0.3 : 0.45;

  return (
    <div
      aria-hidden="true"
      className="a2e-ambient-background"
      data-paused={!pageVisible ? "true" : "false"}
      style={{ "--amb-strength": strength } as React.CSSProperties}
    />
  );
}
