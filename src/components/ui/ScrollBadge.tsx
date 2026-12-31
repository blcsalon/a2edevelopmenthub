/** The rotating scroll marker: circular text, one slow spin, no script. */
export function ScrollBadge({ label = "SCROLL DOWN" }: { label?: string }) {
  return (
    <span aria-hidden="true" className="relative grid h-[92px] w-[92px] shrink-0 place-items-center">
      <svg viewBox="0 0 100 100" className="f3-badge absolute inset-0 h-full w-full">
        <defs>
          <path id="f3-badge-path" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" fill="none" />
        </defs>
        <text className="fill-current text-[9.5px] uppercase text-[#c6a566]" letterSpacing="3.4">
          <textPath href="#f3-badge-path" startOffset="0">
            {`• ${label} • ${label} `}
          </textPath>
        </text>
      </svg>
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M12 4v15M6 13l6 6 6-6" />
      </svg>
    </span>
  );
}
