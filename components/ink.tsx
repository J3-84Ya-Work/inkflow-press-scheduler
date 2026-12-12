import { clsx } from "clsx";
import { inkColor } from "@/lib/samples";

// Ink swatches keep their real colours: they are data, not theme.
export function InkSwatch({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={clsx("inline-block size-3.5 shrink-0 rounded-[3px] border border-black/15", className)}
      style={{ background: inkColor(name) }}
    />
  );
}

export function InkChip({ name, className }: { name: string; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-md bg-tint py-0.5 pl-1.5 pr-2 text-xs", className)}>
      <InkSwatch name={name} />
      {name}
    </span>
  );
}

// A row of swatches, like the colour control strip printed in a sheet's margin.
export function InkStrip({ inks, hot = [] }: { inks: string[]; hot?: string[] }) {
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={inks.join(", ")} title={inks.join(", ")}>
      {inks.map((n) => (
        <InkSwatch key={n} name={n} className={clsx("size-4", hot.includes(n) && "ring-2 ring-orange ring-offset-1 ring-offset-white")} />
      ))}
    </span>
  );
}
