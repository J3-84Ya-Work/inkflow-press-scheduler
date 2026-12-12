"use client";
import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { format } from "date-fns";
import type { Result } from "@/lib/engine";
import { atMin, fmtMin } from "@/lib/format";
import { inkColor } from "@/lib/samples";
import { Slider } from "./ui/controls";

type Row = { label: string; tone: "orange" | "blue"; r: Result };

// Press timeline. Striped blocks are setup time (washing, filling, colour matching); solid blocks are printing.
export function Gantt({ rows, startIso }: { rows: Row[]; startIso: string }) {
  const total = Math.max(60, ...rows.map((x) => x.r.end));
  // Starts fitted to the width so the whole run is visible; the slider takes over once touched.
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(900);
  const [manualZoom, setZoom] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const zoom = manualZoom ?? Math.min(120, Math.max(10, (width - 28) / (total / 60))); // pixels per hour
  const ppm = zoom / 60;
  const stepH = [1, 2, 3, 4, 6, 12, 24].find((h) => h * zoom >= 76) ?? 24;
  const ticks = Array.from({ length: Math.floor(total / 60 / stepH) + 1 }, (_, i) => i * stepH * 60);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-mute">
          <span className="flex items-center gap-2"><span className="hatch-soft size-3.5 rounded-sm" />Setup: washing and colour matching</span>
          <span className="flex items-center gap-2"><span className="size-3.5 rounded-sm bg-blue" />Printing</span>
          <span className="flex items-center gap-2"><span className="size-3.5 rounded-sm bg-orange" />Finishes after its due time</span>
        </div>
        <label className="flex w-44 shrink-0 items-center gap-3 text-sm text-mute">
          Zoom
          <Slider label="Timeline zoom" value={Math.round(zoom)} min={10} max={120} onChange={setZoom} />
        </label>
      </div>
      <div className="grid grid-cols-[96px_1fr] gap-x-3">
        <div className="pt-7">
          {rows.map((x) => (
            <p key={x.label} className={clsx("flex h-14 items-center text-sm font-medium", x.tone === "orange" ? "text-orange-text" : "text-blue")}>{x.label}</p>
          ))}
        </div>
        <div ref={box} className="overflow-x-auto pb-2">
          <div className="relative" style={{ width: Math.ceil(total * ppm) + 24 }}>
            <div className="relative h-7">
              {ticks.map((m) => (
                <span key={m} className="absolute top-0 border-l border-line pl-1.5 text-xs text-mute" style={{ left: m * ppm }}>
                  {format(atMin(startIso, m), m % 1440 === 0 ? "EEE HH:mm" : "HH:mm")}
                </span>
              ))}
            </div>
            {rows.map((x) => (
              <div key={x.label} className="relative h-14 border-t border-line">
                {ticks.map((m) => <span key={m} aria-hidden className="absolute inset-y-0 border-l border-line/60" style={{ left: m * ppm }} />)}
                {x.r.steps.map((s) => (
                  <div key={s.job.id}>
                    <div
                      className="hatch-soft absolute inset-y-2 rounded-sm" style={{ left: s.chStart * ppm, width: Math.max(2, (s.runStart - s.chStart) * ppm) }}
                      title={`Setup before ${s.job.name}: ${fmtMin(s.setupMin)}`}
                    />
                    <div
                      className={clsx("absolute inset-y-2 overflow-hidden rounded-sm", s.late > 0 ? "bg-orange text-[#2a1000]" : "bg-blue text-white")}
                      style={{ left: s.runStart * ppm, width: Math.max(2, (s.end - s.runStart) * ppm) }}
                      title={`${s.job.name} · ${s.job.customer} · prints ${fmtMin(s.job.runMin)}${s.late > 0 ? ` · ${fmtMin(s.late)} late` : ""}`}
                    >
                      <span className="block truncate px-1.5 pt-1 text-xs font-medium">{s.job.name}</span>
                      <span className="absolute inset-x-0 bottom-0 flex h-1.5">
                        {s.job.inks.map((n) => <span key={n} className="flex-1" style={{ background: inkColor(n) }} />)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
