"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { clsx } from "clsx";
import { Check } from "lucide-react";
import { initialUnits, type Config, type Result } from "@/lib/engine";
import { fmtMin } from "@/lib/format";
import { inkColor } from "@/lib/samples";
import { CountUp } from "./ui/controls";

type TowerState = "start" | "washed" | "filled" | "kept" | "idle";

function Tower({ ink, state, tick }: { ink: string | null; state: TowerState; tick: string }) {
  const reduce = useReducedMotion();
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-2">
      <div
        className={clsx(
          "relative h-24 w-full max-w-[72px] overflow-hidden rounded-b-md rounded-t-xl border-2 bg-white transition-[opacity,border-color] duration-500",
          state === "kept" ? "border-blue" : state === "filled" ? "border-dashed border-blue" : "border-line",
          state === "idle" && "opacity-40",
        )}
      >
        <motion.div
          className="absolute inset-x-0 bottom-0 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)]" initial={false}
          animate={{ height: ink ? "100%" : "6%", backgroundColor: ink ? inkColor(ink) : "rgba(14,19,54,0.1)" }}
          transition={{ duration: reduce ? 0 : 0.7, ease: [0.2, 0.8, 0.2, 1] }}
        />
        <AnimatePresence>
          {state === "washed" && !reduce && (
            <motion.div
              key={tick} className="hatch absolute inset-0"
              initial={{ y: "0%", opacity: 0.95 }} animate={{ y: "-105%", opacity: 0.4 }} exit={{ opacity: 0 }}
              transition={{ duration: 1.1, ease: "easeInOut", delay: 0.1 }}
            />
          )}
        </AnimatePresence>
        {state === "kept" && <Check aria-hidden className="absolute right-1 top-1 size-4 rounded-full bg-blue p-0.5 text-white" />}
      </div>
      <span className="w-full truncate text-center text-xs text-mute">{ink ?? "empty"}</span>
    </div>
  );
}

function Row({ label, tone, r, cfg, step }: { label: string; tone: "orange" | "blue"; r: Result; cfg: Config; step: number }) {
  const cur = step > 0 ? r.steps[step - 1] : null;
  const units = cur ? cur.units : initialUnits(cfg);
  const sw = new Map((cur?.swaps ?? []).map((s) => [s.unit, s]));
  const done = r.steps.slice(0, step);
  const spent = done.reduce((a, s) => a + s.washMin, 0);
  const washes = done.reduce((a, s) => a + s.dirty, 0);
  const stateOf = (ink: string | null, i: number): TowerState => {
    if (!cur) return "start";
    const s = sw.get(i);
    if (s) return s.from ? "washed" : "filled";
    return ink && cur.job.inks.includes(ink) ? "kept" : "idle";
  };
  const status = !cur
    ? { text: "Inks on the press right now.", cls: "text-mute" }
    : cur.swaps.length === 0
      ? { text: "No washing. Every ink is already on the press.", cls: "text-blue" }
      : { text: `${cur.dirty ? `Washing ${cur.dirty} unit${cur.dirty === 1 ? "" : "s"}` : "Filling empty units"}${cur.dirty && cur.fills ? `, filling ${cur.fills}` : ""} · ${fmtMin(cur.washMin)}`, cls: "text-orange-text" };
  return (
    <section aria-label={label} className="grid gap-5 md:grid-cols-[200px_1fr_170px] md:items-center">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-medium">
          <span className={clsx("size-2 rounded-full", tone === "orange" ? "bg-orange" : "bg-blue")} />
          {label}
        </h3>
        <p className="mt-2 text-2xl font-semibold leading-none tracking-tight">{cur ? cur.job.name : "Press as loaded"}</p>
        <p className="mt-1 text-sm text-mute">{cur ? cur.job.customer : "Before the first job"}</p>
        <p aria-live="polite" className={clsx("mt-3 min-h-10 text-sm leading-snug", status.cls)}>{status.text}</p>
      </div>
      <div className="flex gap-2 sm:gap-3">
        {units.map((ink, i) => <Tower key={i} ink={ink} state={stateOf(ink, i)} tick={`${label}-${step}`} />)}
      </div>
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-1">
        <div>
          <dt className="text-sm text-mute">Washing and colour matching</dt>
          <dd className={clsx("mt-1 text-3xl font-semibold tabular-nums tracking-tight", tone === "orange" ? "text-orange-text" : "text-blue")}>
            <CountUp value={spent} format={fmtMin} />
          </dd>
        </div>
        <div>
          <dt className="text-sm text-mute">Units washed</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight"><CountUp value={washes} /></dd>
        </div>
      </dl>
    </section>
  );
}

// Same jobs, two running orders, stepped in lockstep.
export function PressDuel({ baseline, optimized, cfg, step }: { baseline: Result; optimized: Result; cfg: Config; step: number }) {
  return (
    <div className="rounded-2xl bg-tint p-6 sm:p-8">
      <Row label="As entered" tone="orange" r={baseline} cfg={cfg} step={step} />
      <hr className="my-6 border-line" />
      <Row label="Inkflow order" tone="blue" r={optimized} cfg={cfg} step={step} />
    </div>
  );
}
