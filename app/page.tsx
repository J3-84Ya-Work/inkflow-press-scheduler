"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { BreakdownBars, DowntimeLine, PARTS } from "@/components/charts";
import { usePlan } from "@/components/plan";
import { PressDuel } from "@/components/press-duel";
import { Button, CountUp, Slider } from "@/components/ui/controls";
import { Select } from "@/components/ui/select";
import { fmtClock, fmtDay, fmtMin } from "@/lib/format";
import { useStore } from "@/lib/store";

function Kpi({ label, children, note }: { label: string; children: React.ReactNode; note: string }) {
  return (
    <div className="py-6 md:px-6 md:first:pl-0 md:last:pr-0">
      <p className="text-sm text-mute">{label}</p>
      <p className="mt-2 text-4xl font-semibold leading-none tracking-tight">{children}</p>
      <p className="mt-3 text-sm text-mute">{note}</p>
    </div>
  );
}

export default function Overview() {
  const { plan } = usePlan();
  const cfg = useStore((s) => s.cfg);
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState("1");
  const n = plan?.baseline.steps.length ?? 0;
  const running = playing && step < n;

  // A fresh plan restarts the run (state adjusted during render), then plays it once after a short beat.
  const [seen, setSeen] = useState(plan);
  if (seen !== plan) { setSeen(plan); setStep(0); setPlaying(false); }
  useEffect(() => {
    if (!n || reduce) return;
    const t = setTimeout(() => setPlaying(true), 900);
    return () => clearTimeout(t);
  }, [plan, n, reduce]);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setStep((s) => Math.min(s + 1, n)), 2100 / Number(speed));
    return () => clearInterval(id);
  }, [running, n, speed]);

  if (!plan) return <p className="py-24 text-center text-mute">Sequencing your jobs…</p>;
  if (!n)
    return (
      <div className="py-24 text-center">
        <h1 className="text-4xl font-semibold tracking-tight">No jobs to sequence yet.</h1>
        <p className="mx-auto mt-3 max-w-md text-mute">Add the jobs waiting for the press and Inkflow will work out the running order.</p>
        <Link href="/jobs" className="mt-6 inline-flex h-10 items-center rounded-lg bg-blue px-4 text-sm font-medium text-white hover:bg-blue-dark">Add jobs</Link>
      </div>
    );

  const { baseline: b, optimized: o } = plan;
  const saved = b.wash - o.wash;
  const pct = b.wash ? Math.round((saved / b.wash) * 100) : 0;
  const play = () => { if (step >= n) { setStep(0); setPlaying(true); } else setPlaying(!playing); };

  return (
    <div className="grid gap-12">
      <section className="grid gap-8">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">Same {n} jobs, run in an order that washes less.</h1>
          <p className="mt-4 text-lg leading-relaxed text-mute">
            {saved > 0
              ? `Running them the Inkflow way saves ${fmtMin(saved)} of washing and colour matching (${pct}%). ${o.onTime} of ${n} jobs finish by their due time, against ${b.onTime} in the order they were entered.`
              : `The order the jobs were entered in is already as good as it gets for washing. ${o.onTime} of ${n} jobs finish on time.`}
          </p>
        </div>

        <PressDuel baseline={b} optimized={o} cfg={cfg} step={step} />

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" onClick={play} aria-label={running ? "Pause" : step >= n ? "Replay" : "Play"} className="w-28">
            {running ? <Pause className="size-4" /> : step >= n ? <RotateCcw className="size-4" /> : <Play className="size-4" />}
            {running ? "Pause" : step >= n ? "Replay" : "Play"}
          </Button>
          <Button aria-label="Previous job" disabled={step === 0} onClick={() => { setPlaying(false); setStep(step - 1); }} className="px-3"><ChevronLeft className="size-4" /></Button>
          <Button aria-label="Next job" disabled={step >= n} onClick={() => { setPlaying(false); setStep(step + 1); }} className="px-3"><ChevronRight className="size-4" /></Button>
          <Slider label="Job number" value={step} min={0} max={n} onChange={(v) => { setPlaying(false); setStep(v); }} className="mx-2 min-w-40 flex-1" />
          <span className="w-24 text-sm text-mute">{step === 0 ? "Start" : `Job ${step} of ${n}`}</span>
          <Select
            label="Playback speed" value={speed} onChange={setSpeed} className="w-36 whitespace-nowrap"
            options={[{ value: "0.5", label: "0.5× speed" }, { value: "1", label: "1× speed" }, { value: "2", label: "2× speed" }]}
          />
        </div>
      </section>

      <section aria-label="Results" className="grid divide-line border-y border-line max-md:divide-y md:grid-cols-4 md:divide-x">
        <Kpi label="Washing and matching saved" note={`${pct}% less than the entered order`}>
          <span className="text-blue"><CountUp value={saved} format={fmtMin} /></span>
        </Kpi>
        <Kpi label="Units washed" note={`instead of ${b.washes} in the entered order`}><CountUp value={o.washes} /></Kpi>
        <Kpi label="Jobs on time" note={`${b.onTime} of ${n} in the entered order`}>
          <CountUp value={o.onTime} /><span className="text-2xl text-mute"> of {n}</span>
        </Kpi>
        <Kpi label="Press is free again" note={`${fmtDay(cfg.start, o.end)}, ${fmtMin(b.end - o.end)} earlier than the entered order`}>
          {fmtClock(cfg.start, o.end)}
        </Kpi>
      </section>

      <section className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Washing time as the run goes on</h2>
          <p className="mb-4 mt-1 text-sm text-mute">Total washing and colour matching after each job. The gap is time the press spends printing instead.</p>
          <div className="mb-3 flex gap-5 text-sm">
            <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-orange" />As entered</span>
            <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-blue" />Inkflow order</span>
          </div>
          <DowntimeLine b={b} o={o} />
        </div>
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Where the time goes</h2>
          <p className="mb-4 mt-1 text-sm text-mute">Every minute here is the press standing still.</p>
          <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-mute">
            {PARTS.map((p) => <span key={p.key} className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: p.shade }} />{p.label}</span>)}
          </div>
          <BreakdownBars b={b} o={o} />
        </div>
      </section>
    </div>
  );
}
