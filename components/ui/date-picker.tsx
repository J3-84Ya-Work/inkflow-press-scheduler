"use client";
import * as P from "@radix-ui/react-popover";
import { clsx } from "clsx";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { CalendarDays } from "lucide-react";
import { fmtDate } from "@/lib/format";
import { inputBox, NumberField } from "./controls";

// Only mounted while the popover is open, so the clock is never read while the page is prerendered.
function Panel({ d, valid, onChange }: { d: Date; valid: boolean; onChange: (iso: string) => void }) {
  const base = valid ? d : new Date();
  const emit = (fn: (n: Date) => void) => { const n = new Date(base); fn(n); onChange(n.toISOString()); };
  return (
    <>
      <DayPicker
        mode="single" selected={valid ? d : undefined} defaultMonth={base} showOutsideDays weekStartsOn={1}
        onSelect={(day) => day && emit((n) => n.setFullYear(day.getFullYear(), day.getMonth(), day.getDate()))}
      />
      <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-sm text-mute">Time</span>
        <div className="flex items-center gap-1">
          <NumberField label="Hour" value={base.getHours()} min={0} max={23} onChange={(h) => emit((n) => n.setHours(h))} />
          <span className="text-mute">:</span>
          <NumberField label="Minute" value={base.getMinutes()} min={0} max={59} step={5} onChange={(m) => emit((n) => n.setMinutes(m))} />
        </div>
      </div>
    </>
  );
}

// Date + time in one popover. `value` is an ISO string, or "" when not set yet.
export function DateTimePicker({ value, onChange, label }: { value: string; onChange: (iso: string) => void; label: string }) {
  const d = new Date(value);
  const valid = !Number.isNaN(d.getTime());
  return (
    <P.Root>
      <P.Trigger aria-label={label} className={clsx(inputBox, "inline-flex h-10 w-full items-center justify-between gap-3 px-3 text-sm")}>
        <span className={valid ? "" : "text-mute"}>{valid ? fmtDate(value) : "Pick a date and time"}</span>
        <CalendarDays className="size-4 text-mute" />
      </P.Trigger>
      <P.Portal>
        <P.Content align="start" sideOffset={6} className="menu z-[70] rounded-xl border border-line bg-white p-3 shadow-[0_16px_40px_-12px_rgba(14,19,54,0.3)]">
          <Panel d={d} valid={valid} onChange={onChange} />
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}
