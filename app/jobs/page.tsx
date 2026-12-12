"use client";
import { useState } from "react";
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import { InkChip } from "@/components/ink";
import { JobDialog } from "@/components/job-dialog";
import { usePlan } from "@/components/plan";
import { Status } from "@/components/running-order";
import { Button, Modal } from "@/components/ui/controls";
import { Select } from "@/components/ui/select";
import type { Job } from "@/lib/engine";
import { fmtDate, fmtMin } from "@/lib/format";
import { useStore } from "@/lib/store";

const cols = "md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.7fr)_80px_minmax(0,1.1fr)_minmax(0,1fr)_84px]";

export default function Jobs() {
  const jobs = useStore((s) => s.jobs);
  const remove = useStore((s) => s.removeJob);
  const units = useStore((s) => s.cfg.units);
  const { plan, shown } = usePlan();
  const [sort, setSort] = useState("order");
  const [editing, setEditing] = useState<Job | null>(null);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Job | null>(null);

  const step = (id: string) => shown?.steps.find((s) => s.job.id === id);
  const list = [...jobs].sort((a, b) =>
    sort === "due" ? a.due.localeCompare(b.due)
    : sort === "name" ? a.name.localeCompare(b.name)
    : (step(a.id)?.pos ?? 1e9) - (step(b.id)?.pos ?? 1e9),
  );

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="text-4xl font-semibold tracking-tight">Jobs waiting for the press</h1>
          <p className="mt-2 text-mute">{jobs.length} job{jobs.length === 1 ? "" : "s"}. Add or change a job and the running order updates straight away.</p>
        </div>
        <div className="flex items-center gap-3">
          <Select
            label="Sort jobs by" value={sort} onChange={setSort} className="w-48"
            options={[{ value: "order", label: "Running order" }, { value: "due", label: "Due date" }, { value: "name", label: "Job name" }]}
          />
          <Button variant="primary" onClick={() => setAdding(true)}><Plus className="size-4" />Add job</Button>
        </div>
      </div>

      {!!plan?.skipped.length && (
        <div role="alert" className="flex gap-3 rounded-xl bg-orange-soft p-4 text-sm">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-orange-text" />
          <p>
            <b>{plan.skipped.map((j) => j.name).join(", ")}</b> {plan.skipped.length === 1 ? "needs" : "need"} more inks than the press has units ({units}),
            so {plan.skipped.length === 1 ? "it is" : "they are"} left out of the running order. Remove an ink, or raise the unit count under Press setup.
          </p>
        </div>
      )}

      {jobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line p-12 text-center">
          <p className="text-2xl font-semibold tracking-tight">No jobs yet.</p>
          <p className="mt-2 text-mute">Add your first job, or load a sample press under Press setup.</p>
          <Button variant="primary" className="mt-5" onClick={() => setAdding(true)}><Plus className="size-4" />Add job</Button>
        </div>
      ) : (
        <div>
          <div className={`hidden gap-4 border-b border-line px-2 pb-3 text-sm text-mute md:grid ${cols}`}>
            <span>Job</span><span>Inks</span><span>Prints</span><span>Due</span><span>Running order</span><span />
          </div>
          <ul>
            {list.map((j) => {
              const s = step(j.id);
              return (
                <li key={j.id} className={`grid items-center gap-x-4 gap-y-2 border-b border-line px-2 py-4 transition-colors hover:bg-tint ${cols}`}>
                  <div>
                    <p className="font-medium">{j.name}</p>
                    <p className="text-sm text-mute">{j.customer || "No customer"}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">{j.inks.map((n) => <InkChip key={n} name={n} />)}</div>
                  <p className="text-sm">{fmtMin(j.runMin)}</p>
                  <p className="text-sm">{fmtDate(j.due)}</p>
                  <div className="text-sm">
                    {s ? (
                      <>
                        <p className="mb-1 text-mute">Position {s.pos + 1}</p>
                        <Status slack={s.slack} />
                      </>
                    ) : <span className="text-orange-text">Left out</span>}
                  </div>
                  <div className="flex justify-end gap-1">
                    <button type="button" aria-label={`Edit ${j.name}`} onClick={() => setEditing(j)} className="rounded-md p-2 text-mute hover:bg-white hover:text-text"><Pencil className="size-4" /></button>
                    <button type="button" aria-label={`Remove ${j.name}`} onClick={() => setRemoving(j)} className="rounded-md p-2 text-mute hover:bg-white hover:text-orange-text"><Trash2 className="size-4" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <JobDialog open={adding} onOpenChange={setAdding} />
      <JobDialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)} job={editing ?? undefined} />
      <Modal open={!!removing} onOpenChange={(o) => !o && setRemoving(null)} title={`Remove ${removing?.name ?? "job"}?`} description="It leaves the running order. You can add it again later.">
        <div className="flex justify-end gap-3">
          <Button onClick={() => setRemoving(null)}>Keep job</Button>
          <Button variant="danger" onClick={() => { if (removing) remove(removing.id); setRemoving(null); }}>Remove job</Button>
        </div>
      </Modal>
    </div>
  );
}
