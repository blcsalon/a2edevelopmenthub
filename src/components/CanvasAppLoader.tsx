"use client";

import dynamic from "next/dynamic";
import type { PublicSupabaseConfig } from "@/lib/supabase/client";

const WorkflowCanvasApp = dynamic(() => import("@/App"), {
  ssr: false,
  loading: () => (
    <div role="status" aria-live="polite" className="flex h-full w-full flex-col items-center justify-center gap-3 bg-bg px-6 text-center text-ink">
      <div className="flex items-end gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-accent" style={{ animationDelay: `${i * 160}ms` }} />
        ))}
      </div>
      <p className="text-sm text-mute">Loading your node workflow canvas…</p>
    </div>
  ),
});

export function CanvasAppLoader({ supabaseConfig }: { supabaseConfig: PublicSupabaseConfig | null }) {
  return (
    <div className="h-[calc(100vh-52px)] h-[calc(100dvh-52px)] w-full overflow-hidden">
      <WorkflowCanvasApp supabaseConfig={supabaseConfig} />
    </div>
  );
}
