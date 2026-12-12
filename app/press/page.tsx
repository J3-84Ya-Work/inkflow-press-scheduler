"use client";
import { useState } from "react";
import { Button, Field, Modal, NumberField, Slider } from "@/components/ui/controls";
import { DateTimePicker } from "@/components/ui/date-picker";
import { InkPicker } from "@/components/ui/ink-picker";
import { Select } from "@/components/ui/select";
import { unitMin } from "@/lib/engine";
import { fmtMin } from "@/lib/format";
import { PROFILES } from "@/lib/samples";
import { useStore } from "@/lib/store";

// Four steps of changing one unit, drawn as four blues from dark to light.
const STEPS = [
  { key: "disconnect", label: "Disconnect the unit", shade: "#2433b8" },
  { key: "clean", label: "Clean it", shade: "#5361d0" },
  { key: "dry", label: "Let it dry", shade: "#8e99e6" },
  { key: "refill", label: "Refill with the new ink", shade: "#c3c9f3" },
] as const;

function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-t border-line py-10 lg:grid-cols-[280px_1fr]">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-mute">{note}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

export default function Press() {
  const cfg = useStore((s) => s.cfg);
  const setCfg = useStore((s) => s.setCfg);
  const profileId = useStore((s) => s.profileId);
  const loadProfile = useStore((s) => s.loadProfile);
  const [pending, setPending] = useState<string | null>(null);

  const u = unitMin(cfg);
  const total = u || 1;
  const label = PROFILES.find((p) => p.id === pending)?.label;
  const strictWord = cfg.strict <= 2 ? "Relaxed" : cfg.strict <= 15 ? "Balanced" : "Strict";

  return (
    <div>
      <div className="max-w-xl pb-10">
        <h1 className="text-4xl font-semibold tracking-tight">Press setup</h1>
        <p className="mt-2 text-mute">Set this to match your press and crew. Every figure on the other pages comes from these numbers.</p>
      </div>

      <Section title="Start from a preset" note="Loads typical times and sample jobs for a kind of press. Use it to explore, then change any number below.">
        <div className="max-w-sm">
          <Field label="Press type">
            <Select
              label="Press type" value={profileId} onChange={(v) => v !== profileId && setPending(v)} className="w-full"
              options={PROFILES.map((p) => ({ value: p.id, label: p.label, hint: p.blurb }))}
            />
          </Field>
        </div>
      </Section>

      <Section title="Changing one ink unit" note="What your crew does to swap the ink in a single unit. Enter minutes for each step.">
        <div className="grid max-w-2xl gap-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {STEPS.map((s) => (
              <Field key={s.key} label={s.label}>
                <NumberField label={s.label} value={cfg[s.key]} suffix="min" max={600} onChange={(v) => setCfg({ [s.key]: v })} />
              </Field>
            ))}
          </div>
          <div>
            <div className="flex h-2.5 overflow-hidden rounded-full bg-tint" role="img" aria-label={STEPS.map((s) => `${s.label}: ${cfg[s.key]} minutes`).join(", ")}>
              {STEPS.map((s) => (
                <span key={s.key} className="h-full transition-[flex-grow] duration-300" style={{ flexGrow: cfg[s.key] / total, flexBasis: 0, background: s.shade }} />
              ))}
            </div>
            <p className="mt-3 text-sm text-mute">
              One unit takes <b className="text-text">{fmtMin(u)}</b>. Changing all {cfg.units} units with {cfg.crew} {cfg.crew === 1 ? "person" : "people"}
              {" "}takes <b className="text-text">{fmtMin(Math.ceil(cfg.units / Math.max(1, cfg.crew)) * u)}</b>.
            </p>
          </div>
        </div>
      </Section>

      <Section title="Press and crew" note="Units hold one ink each. People work on different units at the same time.">
        <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
          <Field label="Ink units on the press"><NumberField label="Ink units" value={cfg.units} min={1} max={24} onChange={(v) => setCfg({ units: v })} /></Field>
          <Field label="People washing at once"><NumberField label="People washing" value={cfg.crew} min={1} max={12} onChange={(v) => setCfg({ crew: v })} /></Field>
          <Field label="Colour matching per new ink" hint="Time to bring a freshly loaded ink up to colour.">
            <NumberField label="Colour matching" value={cfg.match} suffix="min" max={240} onChange={(v) => setCfg({ match: v })} />
          </Field>
          <Field label="Make-ready per job" hint="Plates and registration. Same for any order, so it only moves the clock.">
            <NumberField label="Make-ready per job" value={cfg.baseMR} suffix="min" max={480} onChange={(v) => setCfg({ baseMR: v })} />
          </Field>
        </div>
      </Section>

      <Section title="Where the press stands" note="When the press is free and which inks are on it. Inks already loaded do not need washing.">
        <div className="grid max-w-2xl gap-4">
          <Field label="Press is free from"><DateTimePicker label="Press free from" value={cfg.start} onChange={(v) => setCfg({ start: v })} /></Field>
          <Field label="Inks on the press now"><InkPicker label="Inks on the press now" value={cfg.loaded} max={cfg.units} onChange={(v) => setCfg({ loaded: v })} /></Field>
        </div>
      </Section>

      <Section title="Due dates" note="How much washing you accept to get a late job out on time.">
        <div className="max-w-xl">
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <span className="text-2xl font-semibold tracking-tight">{strictWord}</span>
            <span className="text-sm text-mute">Up to {cfg.strict} min of washing to save 1 min of lateness</span>
          </div>
          <Slider label="Due date strictness" value={cfg.strict} min={0} max={50} onChange={(v) => setCfg({ strict: v })} />
          <div className="mt-2 flex justify-between text-xs text-mute"><span>Group colours first</span><span>Protect due dates first</span></div>
        </div>
      </Section>

      <Modal
        open={!!pending} onOpenChange={(o) => !o && setPending(null)} title={`Load ${label ?? "preset"}?`}
        description="This replaces your press settings and all jobs with sample data."
      >
        <div className="flex justify-end gap-3">
          <Button onClick={() => setPending(null)}>Keep my data</Button>
          <Button variant="primary" onClick={() => { if (pending) loadProfile(pending); setPending(null); }}>Load {label}</Button>
        </div>
      </Modal>
    </div>
  );
}
