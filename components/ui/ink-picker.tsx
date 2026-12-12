"use client";
import { useState } from "react";
import * as P from "@radix-ui/react-popover";
import { clsx } from "clsx";
import { Command } from "cmdk";
import { Check, ChevronDown, Plus } from "lucide-react";
import { InkChip, InkSwatch } from "@/components/ink";
import { lookupColor } from "@/lib/samples";
import { useInkLibrary, useStore } from "@/lib/store";
import { Button, inputBox } from "./controls";

const item =
  "flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-tint data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-40";
const QUICK = ["#DA291C", "#FF6A2B", "#FFCD00", "#78BE20", "#00A3E0", "#0033A0", "#5F259F", "#E10098", "#2D2926", "#84754E"];

// Second step for a brand-new ink: give it a colour by hex code or Pantone code.
function NewInk({ name, onBack, onAdd }: { name: string; onBack: () => void; onAdd: (hex: string) => void }) {
  const [code, setCode] = useState(() => lookupColor(name) ?? "");
  const hex = lookupColor(code);
  return (
    <div className="grid gap-3 p-3">
      <p className="text-sm">New ink <b>{name}</b></p>
      <label className="grid gap-1.5">
        <span className="text-sm font-medium">Colour code</span>
        <span className="flex items-center gap-2">
          <span
            aria-hidden className="size-10 shrink-0 rounded-lg border border-black/15"
            style={hex ? { background: hex } : { backgroundImage: "repeating-linear-gradient(135deg,#e2e5f1 0 4px,#fff 4px 8px)" }}
          />
          <input
            autoFocus value={code} onChange={(e) => setCode(e.target.value)} placeholder="#DA291C or Pantone 485" aria-label="Colour code"
            className={clsx(inputBox, "h-10 min-w-0 flex-1 px-3 text-sm placeholder:text-mute/60")}
          />
        </span>
        <span className={clsx("text-xs", code && !hex ? "text-orange-text" : "text-mute")}>
          {code && !hex
            ? "Not recognised. Use a hex code like #DA291C, or a common Pantone code like 485."
            : hex ? `Using ${hex}. Pantone matches are approximate on screen.` : "Hex code, or a common Pantone code."}
        </span>
      </label>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick colours">
        {QUICK.map((c) => (
          <button
            key={c} type="button" aria-label={`Use ${c}`} onClick={() => setCode(c)}
            className={clsx("size-6 rounded-md border border-black/15", hex === c && "ring-2 ring-blue ring-offset-1")} style={{ background: c }}
          />
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <Button onClick={onBack}>Back</Button>
        <Button variant="primary" disabled={!hex} onClick={() => hex && onAdd(hex)}>Add ink</Button>
      </div>
    </div>
  );
}

// Searchable multi-select. Typing a name that is not in the list offers to add it, with a colour code.
export function InkPicker({ value, onChange, max, label }: { value: string[]; onChange: (v: string[]) => void; max?: number; label: string }) {
  const lib = useInkLibrary();
  const setInkColor = useStore((s) => s.setInkColor);
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState<string | null>(null);
  const name = q.trim();
  const full = max !== undefined && value.length >= max;
  const toggle = (n: string) => onChange(value.includes(n) ? value.filter((x) => x !== n) : [...value, n]);
  const isNew = name && !lib.some((l) => l.toLowerCase() === name.toLowerCase());
  return (
    <P.Root onOpenChange={() => { setQ(""); setCreating(null); }}>
      <P.Trigger aria-label={label} className={clsx(inputBox, "flex min-h-10 w-full flex-wrap items-center gap-1.5 px-2.5 py-1.5 text-left text-sm")}>
        {value.length ? value.map((n) => <InkChip key={n} name={n} />) : <span className="px-0.5 text-mute">Choose inks</span>}
        <ChevronDown className="ml-auto size-4 shrink-0 text-mute" />
      </P.Trigger>
      <P.Portal>
        <P.Content
          align="start" sideOffset={6}
          className="menu z-[70] w-[max(var(--radix-popover-trigger-width),320px)] rounded-xl border border-line bg-white p-1 shadow-[0_16px_40px_-12px_rgba(14,19,54,0.3)]"
        >
          {creating ? (
            <NewInk
              name={creating} onBack={() => setCreating(null)}
              onAdd={(hex) => { setInkColor(creating, hex); onChange([...value, creating]); setCreating(null); setQ(""); }}
            />
          ) : (
            <>
              <Command label={label}>
                <Command.Input
                  autoFocus value={q} onValueChange={setQ} placeholder="Search or add an ink"
                  className="h-10 w-full border-b border-line bg-transparent px-3 text-sm outline-none placeholder:text-mute/60"
                />
                <Command.List className="max-h-64 overflow-y-auto p-1">
                  <Command.Empty className="px-3 py-2 text-sm text-mute">No match. Keep typing to add this ink.</Command.Empty>
                  {lib.map((n) => (
                    <Command.Item key={n} value={n} onSelect={() => toggle(n)} disabled={full && !value.includes(n)} className={item}>
                      <InkSwatch name={n} />
                      <span className="grow">{n}</span>
                      {value.includes(n) && <Check className="size-4 text-blue" />}
                    </Command.Item>
                  ))}
                  {isNew && (
                    <Command.Item forceMount value={`add ${name}`} disabled={full} onSelect={() => setCreating(name)} className={item}>
                      <Plus className="size-4 text-blue" />
                      <span>Add “{name}” with a colour code</span>
                    </Command.Item>
                  )}
                </Command.List>
              </Command>
              {max !== undefined && (
                <p className="border-t border-line px-3 py-2 text-xs text-mute">
                  {value.length} of {max} units used{full ? ". Remove an ink to pick another." : "."}
                </p>
              )}
            </>
          )}
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}
