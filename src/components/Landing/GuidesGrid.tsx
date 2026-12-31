import Link from "next/link";

type Card = { href: string; category: string; title: string; dek: string };

const FEATURE: Card = {
  href: "/setup",
  category: "Guide",
  title: "Connect a provider and run your first graph.",
  dek: "Add a Cheap.dev token or compatible A2E.ai access, pick a model, and read the estimate before anything is billed. Four steps, no card.",
};

const CARDS: Card[] = [
  {
    href: "/models",
    category: "Reference",
    title: "The model directory",
    dek: "Every registered variant with its provider, its media type and what it can be wired to.",
  },
  {
    href: "/pricing",
    category: "Reference",
    title: "What a run costs",
    dek: "How live catalog matches and published credits produce the number you see.",
  },
  {
    href: "/demo",
    category: "Demo",
    title: "Six recipes to start from",
    dek: "Open a chain, swap a model, compare two outputs. No account needed.",
  },
];

export function GuidesGrid() {
  return (
    <div>
      <div className="flex items-baseline justify-between border-t border-[#242427] pt-3">
        <span className="f3-label">
          Read next<sup>(4)</sup>
        </span>
        <span className="f3-label hidden sm:inline">Guides and references</span>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16">
      <Link href={FEATURE.href} className="group block">
        <div className="flex items-baseline gap-3 text-[13px] text-[#8b8b90]">
          <span>{FEATURE.category}</span>
          <span aria-hidden="true" className="text-[#c6a566]">·</span>
          <span className="studio-nums">01</span>
        </div>
        <h3 className="studio-display mt-4 max-w-[18ch] text-[clamp(1.6rem,3.4vw,2.8rem)] font-normal text-white transition-transform duration-300 ease-out group-hover:translate-x-1">
          {FEATURE.title}
        </h3>
        <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-[#8b8b90]">{FEATURE.dek}</p>
        <span className="mt-6 inline-flex items-center gap-2 text-[13px] text-white">
          Read the setup guide
          <span aria-hidden="true" className="transition-transform duration-300 ease-out group-hover:translate-x-1">↗</span>
        </span>
      </Link>

      <ul className="grid gap-0 content-start">
        {CARDS.map((card, index) => (
          <li key={card.href} className="border-t border-[#242427] first:border-t-0 lg:first:border-t">
            <Link href={card.href} className="group flex items-baseline gap-4 py-5 sm:gap-6">
              <span className="studio-nums w-6 shrink-0 text-[13px] text-[#8b8b90]">{String(index + 2).padStart(2, "0")}</span>
              <span className="flex-1">
                <span className="flex items-baseline gap-2 text-[12px] text-[#8b8b90]">
                  {card.category}
                  <span aria-hidden="true" className="text-[#c6a566]">·</span>
                </span>
                <span className="mt-1 block text-[15px] text-white transition-transform duration-300 ease-out group-hover:translate-x-1">
                  {card.title}
                </span>
                <span className="mt-1 block text-[13px] leading-6 text-[#8b8b90]">{card.dek}</span>
              </span>
              <span aria-hidden="true" className="text-[#8b8b90] transition-colors group-hover:text-white">↗</span>
            </Link>
          </li>
        ))}
      </ul>
      </div>
    </div>
  );
}
