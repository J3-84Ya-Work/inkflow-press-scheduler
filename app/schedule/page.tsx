"use client";
import { useState } from "react";
import { Wand2 } from "lucide-react";
import { Gantt } from "@/components/gantt";
import { usePlan } from "@/components/plan";
import { RunningOrder } from "@/components/running-order";
import { Button, Segmented } from "@/components/ui/controls";
import { fmtMin } from "@/lib/format";
import { useStore } from "@/lib/store";

export default function Schedule() {
  const { plan, shown, manual, setOrder, reoptimize } = usePlan();
  const start = useStore((s) => s.cfg.start);
  const [view, setView] = useState<"inkflow" | "entered">("inkflow");
  if (!plan || !shown) return <p className="py-24 text-center text-mute">Sequencing your jobs…</p>;
  if (!plan.baseline.steps.length) return <p className="py-24 text-center text-mute">Add jobs to see a running order.</p>;

  const extra = shown.wash - plan.optimized.wash;
  const lateJobs = shown.steps.filter((s) => s.late > 0).length;
  return (
    <div className="grid gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="text-4xl font-semibold tracking-tight">Running order</h1>
          <p className="mt-2 text-mute">Drag a job, or use its arrows, to try your own order. Washing time and due dates recalculate as you move it.</p>
        </div>
        <Segmented
          id="view" value={view} onChange={setView}
          options={[{ value: "inkflow", label: "Inkflow order" }, { value: "entered", label: "As entered" }]}
        />
      </div>

      {manual && view === "inkflow" && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-soft px-4 py-3 text-sm">
          <p>
            You changed the order: {extra > 0 ? `${fmtMin(extra)} more washing than Inkflow’s order` : extra < 0 ? `${fmtMin(-extra)} less washing than Inkflow’s order` : "same washing as Inkflow’s order"}
            , {lateJobs === 0 ? "every job on time." : `${lateJobs} job${lateJobs === 1 ? "" : "s"} late.`}
          </p>
          <Button onClick={reoptimize}><Wand2 className="size-4" />Restore Inkflow order</Button>
        </div>
      )}

      <section aria-label="Press timeline">
        <Gantt
          startIso={start}
          rows={[
            { label: manual ? "Your order" : "Inkflow order", tone: "blue", r: shown },
            { label: "As entered", tone: "orange", r: plan.baseline },
          ]}
        />
      </section>

      <section aria-label="Jobs in running order">
        <h2 className="mb-4 text-xl font-semibold tracking-tight">{view === "inkflow" ? (manual ? "Your order" : "Inkflow order") : "As entered"}</h2>
        {view === "inkflow"
          ? <RunningOrder r={shown} start={start} onReorder={setOrder} />
          : <RunningOrder r={plan.baseline} start={start} />}
      </section>
    </div>
  );
}
