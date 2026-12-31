import type { ReactNode } from "react";

/**
 * Every route change mounts a fresh template, so this is where the arriving
 * page gets its short lift into place. One CSS animation, no script, silenced
 * by reduced motion.
 */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="f3-page">{children}</div>;
}
