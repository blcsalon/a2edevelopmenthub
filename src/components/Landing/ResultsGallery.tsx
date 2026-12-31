import Image from "next/image";
import Link from "next/link";
import { ArrowRight, AudioLines, GitBranch, Image as ImageIcon, Video } from "lucide-react";
import { SmartShowcaseVideo } from "@/components/Landing/SmartShowcaseVideo";

const VIDEO_OUTPUTS = [
  { name: "HappyWan", file: "/showcase/happywan-output.mp4", alt: "Actual HappyWan generated video output" },
  { name: "PixVerse V7", file: "/showcase/pixverse-v7-showcase.mp4", alt: "Actual PixVerse V7 generated video output" },
  { name: "Kling 4.5 Preview", file: "/showcase/kling-4-5-showcase.mp4", alt: "Actual Kling 4.5 Preview generated video output" },
  { name: "Seedance 2.6", file: "/showcase/seedance-2-6-showcase.mp4", alt: "Actual Seedance 2.6 generated video output" },
  { name: "A2E Video v2", file: "/showcase/a2e-video-v2-output.mp4", alt: "Actual A2E Video v2 generated video output" },
  { name: "AI Upscale V2", file: "/showcase/ai-upscale-v2-output.mp4", alt: "Actual AI Upscale V2 generated video output" },
];

const categories = [
  ["results-image", "Image"],
  ["results-video", "Video"],
  ["results-audio", "Audio"],
  ["results-compare", "Comparison"],
  ["results-previz", "Workflow + Previz"],
] as const;

export function ResultsGallery() {
  return (
    <section id="results" className="flex w-full scroll-mt-24 flex-col gap-8">
      <header className="max-w-[64ch]">
        <h2 className="sr-only">Real outputs, clearly labeled.</h2>
        <p className="max-w-[64ch] text-base leading-relaxed text-[#8b8b90]">The model clips below are actual generated outputs from the named models. The workflow screenshot is a product capture; comparison samples elsewhere are explicitly illustrative.</p>
      </header>
      <nav aria-label="Output showcase categories" className="flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
        {categories.map(([id, label]) => <a key={id} href={`#${id}`} className="text-[#8b8b90] underline decoration-[#242427] underline-offset-4 transition-colors hover:text-[#ffffff] hover:decoration-[#8b8b90]">{label}</a>)}
      </nav>

      <div id="results-image" className="scroll-mt-24">
        <h3 className="mb-3 flex items-center gap-2 text-[15px] font-medium text-[#ffffff]"><ImageIcon size={15} className="text-[#8b8b90]" />Image · actual model output</h3>
        <article className="grid overflow-hidden border border-[#242427] bg-[#16161a] sm:grid-cols-[1.2fr_.8fr]">
          <div className="relative min-h-56 bg-panel2 sm:min-h-72">
            <Image src="/showcase/a2e-image-v3-output.jpg" alt="Actual generated output from A2E Image v3" fill sizes="(max-width: 640px) 100vw, 60vw" className="object-cover" loading="lazy" />
          </div>
          <div className="flex flex-col justify-center p-5 sm:p-7"><span className="text-[13px] font-medium text-[#ffffff]">Actual A2E Image v3 output</span><h4 className="mt-2 text-lg font-medium text-[#ffffff]">One image. Ready for video.</h4><p className="mt-2 text-sm leading-relaxed text-[#8b8b90]">Keep it as a final frame, or wire it straight into video, edit, or upscale.</p><Link href="/models?model=a2e-image" className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-[13px] text-[#ffffff] underline decoration-[#242427] underline-offset-4 hover:decoration-[#8b8b90]">Open image workspace <ArrowRight size={14} /></Link></div>
        </article>
      </div>

      <div id="results-video" className="scroll-mt-24">
        <h3 className="mb-3 flex items-center gap-2 text-[15px] font-medium text-[#ffffff]"><Video size={15} className="text-[#8b8b90]" />Video · actual generated outputs</h3>
        <span className="sr-only">Actual model-generated clip</span>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {VIDEO_OUTPUTS.map((item, idx) => (
            <article
              key={item.name}
              className={`group relative overflow-hidden border border-[#242427] bg-black transition hover:border-[#c8a96e]/60 ${
                idx === 0 ? "sm:col-span-2 lg:col-span-2 lg:row-span-2" : ""
              }`}
            >
              <div className={`relative w-full bg-black ${idx === 0 ? "aspect-video lg:h-full lg:min-h-[420px]" : "aspect-video"}`}>
                <SmartShowcaseVideo src={item.file} ariaLabel={item.alt} className="absolute inset-0 h-full w-full object-cover" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/30 to-transparent" aria-hidden="true" />
                <h4 className="pointer-events-none absolute bottom-3 left-3.5 text-sm font-medium tracking-tight text-white drop-shadow sm:text-base">
                  {item.name}
                </h4>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <article id="results-audio" className="scroll-mt-24 border border-[#242427] bg-[#16161a] p-5">
          <h3 className="flex items-center gap-2 text-[15px] font-medium text-[#ffffff]"><AudioLines size={15} className="text-[#8b8b90]" />Audio</h3>
          <p className="mt-2 text-xs leading-relaxed text-[#8b8b90]">Audio and speech models are available inside A2EFlow. This page does not currently include a standalone audio output sample — add one from your workspace.</p>
          <Link href="/models" className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-accent hover:text-ink">Browse audio models <ArrowRight size={13} /></Link>
        </article>

        <article id="results-compare" className="scroll-mt-24 border border-[#242427] bg-[#16161a] p-5">
          <h3 className="flex items-center gap-2 text-[15px] font-medium text-[#ffffff]"><GitBranch size={15} className="text-[#8b8b90]" />Multi-model comparison</h3>
          <p className="mt-2 text-xs leading-relaxed text-[#8b8b90]">Open a simulated comparison workflow with one shared image and prompt branching to registered video models. The sample canvas does not run models or claim a measured winner.</p>
          <Link href="/demo?setup=compare-samples" className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-accent hover:text-ink">Open comparison setup <ArrowRight size={13} /></Link>
        </article>
      </div>

      <article id="results-previz" className="grid scroll-mt-24 overflow-hidden border border-[#242427] bg-[#16161a] sm:grid-cols-2">
        <div className="relative min-h-52 bg-panel2 sm:min-h-64">
          <Image src="/showcase/canvas-hero.png" alt="A2EFlow product screenshot showing a connected image, video and upscale workflow" fill sizes="(max-width: 640px) 100vw, 50vw" className="object-cover object-center" loading="lazy" />
          <span className="absolute bottom-2 left-2 rounded-md bg-black/70 px-2 py-1 text-xs font-medium text-white">Product screenshot · not a model output</span>
        </div>
        <div className="flex flex-col justify-center p-5 sm:p-7"><span className="text-[13px] font-medium text-[#8b8b90]">Workflow + Director Studio</span><h3 className="mt-2 text-lg font-medium text-[#ffffff]">Plan the shot, then connect it to generation.</h3><p className="mt-2 text-sm leading-relaxed text-[#8b8b90]">The canvas keeps prompts, model runs and results together. Director Studio is available from the canvas for 3D scene and camera previsualization; the screenshot here shows the workflow canvas, not a Previz capture.</p><div className="mt-4 flex flex-wrap gap-3"><Link href="/demo" className="inline-flex min-h-10 items-center gap-1.5 bg-[#ffffff] px-3 text-[13px] font-medium text-[#0a0a0b] hover:bg-white">Explore the demo <ArrowRight size={13} /></Link><Link href="/canvas?studio=previz" className="inline-flex min-h-10 items-center gap-1.5 border border-[#8b8b90] px-3 text-[13px] font-medium text-[#ffffff] hover:border-[#ffffff]">Open Director Studio <ArrowRight size={13} /></Link></div></div>
      </article>
    </section>
  );
}
