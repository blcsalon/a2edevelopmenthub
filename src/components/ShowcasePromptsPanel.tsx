"use client";

import { useState } from "react";
import { Film, Check } from "lucide-react";
import { presetsForModel, type ShowcasePrompt } from "@/lib/showcasePrompts";

/**
 * Per-model showcase briefs for the single-model workspace.
 *
 * Renders only for models that carry assigned briefs (see
 * lib/showcasePrompts). Applying one loads its prompt and native settings
 * into the workspace form; pricing then re-estimates from the live
 * catalogs, and nothing is generated until the user presses Generate.
 */
export function ShowcasePromptsPanel({
  modelId,
  onApply,
}: {
  modelId: string;
  onApply: (preset: ShowcasePrompt) => void;
}) {
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const presets = presetsForModel(modelId);
  if (!presets.length) return null;

  return (
    <section aria-label="Showcase prompts for this model" className="mb-6 rounded-2xl border border-line bg-panel p-3 shadow-sm sm:p-5 md:p-6">
      <div className="mb-1 flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent/10 text-accent"><Film size={15} /></span>
        <h3 className="text-sm font-semibold">Video showcase prompts</h3>
        <span className="rounded-full border border-line px-2 py-0.5 text-[10px] font-semibold text-mute">{presets.length} briefs</span>
      </div>
      <p className="mb-4 max-w-2xl text-xs leading-5 text-mute">
        Campaign-grade shot briefs assigned to this model. <strong className="font-semibold text-ink">Use this prompt</strong> loads the brief
        and its settings below — then review the live estimate and generate when ready.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {presets.map((preset) => {
          const applied = appliedId === preset.id;
          return (
            <article key={preset.id} className={`flex flex-col rounded-xl border bg-canvas p-4 transition ${applied ? "border-accent/40 ring-1 ring-accent/20" : "border-line"}`}>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold tracking-wider text-mute">#{String(preset.number).padStart(2, "0")}</span>
                <span className="rounded-full border border-line px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[.12em] text-mute">{preset.category}</span>
              </div>
              <h4 className="text-sm font-semibold tracking-tight">{preset.name}</h4>
              <p className="mb-2 text-[11px] text-mute">{preset.categoryLabel}</p>
              <p className="mb-3 line-clamp-3 flex-1 text-xs leading-5 text-mute">{preset.prompt}</p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-mute">
                <span>{preset.duration}s</span><span aria-hidden="true">·</span>
                <span>{preset.qualityLabel}</span>
                {preset.negative && <><span aria-hidden="true">·</span><span>Negative prompt included</span></>}
              </div>
              <button
                type="button"
                onClick={() => { onApply(preset); setAppliedId(preset.id); }}
                className={`mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${applied ? "bg-accent/10 text-accent" : "bg-accent text-accent-ink hover:opacity-90"}`}
              >
                {applied ? <><Check size={13} /> Applied — edit or generate below</> : <><Film size={13} /> Use this prompt</>}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
