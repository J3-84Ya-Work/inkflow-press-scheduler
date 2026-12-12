"use client";
import { useState } from "react";
import { fmtMin } from "@/lib/format";
import type { Job } from "@/lib/engine";
import { useStore } from "@/lib/store";
import { Button, Field, Modal, NumberField, TextField } from "./ui/controls";
import { DateTimePicker } from "./ui/date-picker";
import { InkPicker } from "./ui/ink-picker";

function Form({ job, done }: { job?: Job; done: () => void }) {
  const { cfg, addJob, updateJob } = useStore();
  const [name, setName] = useState(job?.name ?? "");
  const [customer, setCustomer] = useState(job?.customer ?? "");
  const [inks, setInks] = useState<string[]>(job?.inks ?? []);
  const [runMin, setRunMin] = useState(job?.runMin ?? 120);
  const [due, setDue] = useState(() => job?.due ?? new Date(new Date(cfg.start).getTime() + 48 * 3600_000).toISOString());
  const [tried, setTried] = useState(false);

  const err = {
    name: name.trim() ? "" : "Give the job a name.",
    inks: !inks.length ? "Choose at least one ink." : inks.length > cfg.units ? `This press has ${cfg.units} units. A job can use at most ${cfg.units} inks.` : "",
    run: runMin > 0 ? "" : "Printing time must be more than 0.",
  };
  const save = () => {
    setTried(true);
    if (err.name || err.inks || err.run) return;
    const data = { name: name.trim(), customer: customer.trim(), inks, runMin, due };
    if (job) updateJob(job.id, data); else addJob(data);
    done();
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Job name" value={name} onChange={setName} placeholder="JB-2417" error={tried ? err.name : ""} />
        <TextField label="Customer" value={customer} onChange={setCustomer} placeholder="Aurora Foods" />
      </div>
      <Field label="Inks">
        <InkPicker label="Inks" value={inks} onChange={setInks} max={cfg.units} />
        {tried && err.inks && <span className="text-xs text-orange-text">{err.inks}</span>}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Printing time" hint={`About ${fmtMin(runMin)} on the press`}>
          <NumberField label="Printing time" value={runMin} min={0} max={9999} step={5} suffix="min" onChange={setRunMin} />
          {tried && err.run && <span className="text-xs text-orange-text">{err.run}</span>}
        </Field>
        <Field label="Due">
          <DateTimePicker label="Due date and time" value={due} onChange={setDue} />
        </Field>
      </div>
      <div className="mt-2 flex justify-end gap-3">
        <Button onClick={done}>Cancel</Button>
        <Button type="submit" variant="primary">{job ? "Save job" : "Add job"}</Button>
      </div>
    </form>
  );
}

export function JobDialog({ open, onOpenChange, job }: { open: boolean; onOpenChange: (o: boolean) => void; job?: Job }) {
  return (
    <Modal
      open={open} onOpenChange={onOpenChange} title={job ? "Edit job" : "Add a job"}
      description="Inks decide the running order. The due date decides how hard Inkflow protects the job."
    >
      <Form job={job} done={() => onOpenChange(false)} />
    </Modal>
  );
}
