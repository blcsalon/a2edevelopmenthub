import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "../utils/cn";

export const inputCls =
  "w-full bg-[#0b0e13] border border-[#252c39] rounded-md px-2 py-1 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-amber-400/70 focus:ring-1 focus:ring-amber-400/20 transition-colors";

export function Section({ title, children, defaultOpen = true, right }: { title: string; children: ReactNode; defaultOpen?: boolean; right?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-[#1d232d]">
      <div className="flex items-center px-3 py-2 select-none">
        <button onClick={() => setOpen(!open)} className="flex flex-1 items-center gap-1.5 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400 hover:text-zinc-200">
          {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          {title}
        </button>
        {right}
      </div>
      {open && <div className="space-y-2 px-3 pb-3">{children}</div>}
    </div>
  );
}

export function Row({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="flex items-center gap-2">
      <label title={hint} className="w-[92px] shrink-0 truncate text-[11px] text-zinc-500">
        {label}
      </label>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Number input with drag-to-scrub on the axis label */
export function NumField({
  value,
  onChange,
  step = 0.1,
  min,
  max,
  label,
  color,
  unit,
  digits = 3,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  label?: string;
  color?: string;
  unit?: string;
  digits?: number;
}) {
  const [text, setText] = useState<string | null>(null);
  const drag = useRef<{ x: number; v: number } | null>(null);
  const clampV = (v: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v));
  const shown = text ?? String(Math.round(value * 10 ** digits) / 10 ** digits);
  const commit = (t: string) => {
    const n = parseFloat(t);
    if (!Number.isNaN(n)) onChange(clampV(n));
    setText(null);
  };
  return (
    <div className="flex min-w-0 flex-1 items-center overflow-hidden rounded-md border border-[#252c39] bg-[#0b0e13] focus-within:border-amber-400/70">
      {label && (
        <span
          className={cn("cursor-ew-resize select-none px-1.5 text-[10px] font-bold", color ?? "text-zinc-500")}
          onPointerDown={(e) => {
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, v: value };
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const dx = e.clientX - drag.current.x;
            const k = e.shiftKey ? 0.1 : e.altKey ? 5 : 1;
            onChange(clampV(drag.current.v + dx * step * 0.5 * k));
          }}
          onPointerUp={() => (drag.current = null)}
        >
          {label}
        </span>
      )}
      <input
        value={shown}
        onChange={(e) => setText(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") setText(null);
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            onChange(clampV(value + (e.key === "ArrowUp" ? 1 : -1) * step * (e.shiftKey ? 10 : 1)));
            setText(null);
          }
        }}
        className="w-full min-w-0 bg-transparent px-1 py-1 text-xs text-zinc-200 outline-none"
      />
      {unit && <span className="pr-1.5 text-[10px] text-zinc-600">{unit}</span>}
    </div>
  );
}

export function Slider({ value, onChange, min, max, step = 0.1, unit, digits = 2 }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; unit?: string; digits?: number }) {
  return (
    <div className="flex items-center gap-2">
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="h-1 min-w-0 flex-1 cursor-pointer accent-amber-400" />
      <div className="w-[68px] shrink-0">
        <NumField value={value} onChange={onChange} step={step} min={min} max={max} unit={unit} digits={digits} />
      </div>
    </div>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button onClick={() => onChange(!value)} className="flex items-center gap-2 text-xs text-zinc-300">
      <span className={cn("relative h-4 w-7 rounded-full transition-colors", value ? "bg-amber-400" : "bg-[#2a3140]")}>
        <span className={cn("absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all", value ? "left-3.5" : "left-0.5")} />
      </span>
      {label}
    </button>
  );
}

export function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: (string | { value: string; label: string })[] }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputCls, "cursor-pointer appearance-none pr-6")} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' fill='none'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%2371717a' stroke-width='1.5'/%3E%3C/svg%3E\")", backgroundRepeat: "no-repeat", backgroundPosition: "right 8px center" }}>
      {options.map((o) => {
        const v = typeof o === "string" ? o : o.value;
        const l = typeof o === "string" ? o : o.label;
        return (
          <option key={v} value={v}>
            {l}
          </option>
        );
      })}
    </select>
  );
}

export function ColorField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-6 w-8 shrink-0 cursor-pointer rounded border border-[#252c39] bg-transparent p-0" />
      <input value={value} onChange={(e) => /^#[0-9a-f]{6}$/i.test(e.target.value) && onChange(e.target.value)} className={cn(inputCls, "font-mono")} />
    </div>
  );
}

export function IconBtn({
  children,
  onClick,
  active,
  title,
  disabled,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
  title?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 min-w-7 items-center justify-center gap-1 rounded-md px-1.5 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-30",
        active ? "bg-amber-400 text-black shadow-[0_0_0_1px_rgba(251,191,36,.4)]" : "text-zinc-400 hover:bg-[#1d2430] hover:text-zinc-100",
        className
      )}
    >
      {children}
    </button>
  );
}

export function Btn({ children, onClick, variant = "ghost", className, title, disabled }: { children: ReactNode; onClick?: () => void; variant?: "ghost" | "primary" | "danger"; className?: string; title?: string; disabled?: boolean }) {
  return (
    <button
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-40",
        variant === "primary" && "bg-amber-400 text-black hover:bg-amber-300",
        variant === "ghost" && "border border-[#2a3242] bg-[#161b24] text-zinc-300 hover:border-[#3a4458] hover:bg-[#1c2230]",
        variant === "danger" && "border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20",
        className
      )}
    >
      {children}
    </button>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-[#2a3242] bg-[#161b24] px-1 py-px font-mono text-[10px] text-zinc-400">{children}</kbd>;
}

export function useResize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}
