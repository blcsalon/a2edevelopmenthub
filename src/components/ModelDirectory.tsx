"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MODELS, GROUPS, modelCounts } from "@/lib/registry";

type KindFilter = "all" | "video" | "image" | "audio" | "tool";

/** Registry-backed landing catalog with search, media filters and focused workspaces. */
export function ModelDirectory() {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<KindFilter>("all");
  const counts = modelCounts();
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const match = MODELS.filter((model) =>
      (kind === "all" || model.kind === kind) &&
      (!needle || `${model.name} ${model.group} ${model.kind} ${model.desc ?? ""}`.toLowerCase().includes(needle)),
    );
    return GROUPS.map((group) => ({
      ...group,
      items: match.filter((model) => model.kind === group.kind),
    }));
  }, [kind, q]);
  const shown = groups.reduce((total, group) => total + group.items.length, 0);
  const filters: { id: KindFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "video", label: "Video" },
    { id: "image", label: "Image" },
    { id: "audio", label: "Audio" },
    { id: "tool", label: "Tools" },
  ];

  return (
    <section id="models" className="flex w-full scroll-mt-24 flex-col">
      <details className="w-full border-t border-[#242427]">
        <summary className="flex cursor-pointer select-none flex-wrap items-baseline justify-between gap-3 py-6 text-[15px] font-medium text-[#ffffff] outline-none">
          <span>Browse all models — {counts.total} variants, searchable and filterable</span>
          <span aria-hidden="true" className="text-[13px] text-[#8b8b90]">Open list ＋</span>
        </summary>
        <div className="pb-6">
          <label className="sr-only" htmlFor="landing-model-search">Search models and families</label>
          <input
            id="landing-model-search"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Search models or families…"
            aria-label="Search models and families"
            className="w-full border border-[#242427] bg-[#0a0a0b] px-3 py-2.5 text-sm text-[#ffffff] outline-none placeholder:text-[#8b8b90]"
          />
          <div role="group" aria-label="Filter models by media type" className="mt-3 flex flex-wrap gap-2">
            {filters.map((filter) => <button key={filter.id} type="button" aria-pressed={kind === filter.id} onClick={() => setKind(filter.id)} className={`min-h-9 border px-3 py-1.5 text-[13px] font-medium transition-colors ${kind === filter.id ? "border-[#ffffff] text-[#ffffff]" : "border-[#242427] text-[#8b8b90] hover:text-[#ffffff]"}`}>{filter.label}</button>)}
          </div>
          <p className="mt-3 text-[13px] leading-6 text-[#8b8b90]">Families group models by maker. They are not provider guarantees — check model and gateway availability in each workspace.</p>
          {groups.map((group) => group.items.length > 0 && (
            <section key={group.kind} className="mt-5">
              <h3 className="text-[13px] font-medium text-[#8b8b90]">{group.label}</h3>
              <div className="mt-2 grid gap-x-10">
                {group.items.map((model) => (
                  <article key={model.id} className="min-w-0 border-t border-[#242427] py-4">
                    <div className="min-w-0"><h4 className="truncate text-sm font-medium text-[#ffffff]">{model.name}</h4><p className="mt-0.5 text-[13px] text-[#8b8b90]">{model.group} · {group.label.replace(/ models?$/i, "")}</p></div>
                    {model.desc ? <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-[#8b8b90]">{model.desc}</p> : null}
                    <Link href={`/models?model=${encodeURIComponent(model.id)}`} className="mt-2 inline-flex min-h-9 items-center gap-1 text-[13px] text-[#ffffff] underline decoration-[#242427] underline-offset-4 hover:decoration-[#8b8b90]">Open model workspace →</Link>
                  </article>
                ))}
              </div>
            </section>
          ))}
          {shown === 0 && <p className="mt-5 rounded-lg border border-line bg-panel2/50 p-4 text-sm text-mute">No models match &ldquo;{q}&rdquo; in this category.</p>}
        </div>
      </details>
    </section>
  );
}
