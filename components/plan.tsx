"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { evaluate, plan as makePlan, type Plan, type Result } from "@/lib/engine";
import { useStore } from "@/lib/store";

type Ctx = {
  plan: Plan | null;       // optimised + as-entered results
  shown: Result | null;    // what the running-order views display: optimised, or the hand-edited order
  busy: boolean;
  inkColors: Record<string, string>;
  manual: boolean;
  setOrder: (ids: string[]) => void;
  reoptimize: () => void;
};
const C = createContext<Ctx>(null as never);
export const usePlan = () => useContext(C);

export function PlanProvider({ children }: { children: React.ReactNode }) {
  const jobs = useStore((s) => s.jobs), cfg = useStore((s) => s.cfg);
  const [done, setDone] = useState<{ plan: Plan; jobs: typeof jobs; cfg: typeof cfg } | null>(null);
  const [ids, setIds] = useState<string[] | null>(null);
  const plan = done?.plan ?? null;
  const busy = !done || done.jobs !== jobs || done.cfg !== cfg; // true until the plan matches the current inputs

  // Debounced so dragging a slider does not re-sequence on every tick.
  useEffect(() => {
    const h = setTimeout(() => { setDone({ plan: makePlan(jobs, cfg), jobs, cfg }); setIds(null); }, 150);
    return () => clearTimeout(h);
  }, [jobs, cfg]);

  const shown = useMemo(() => (plan && ids ? evaluate(jobs, cfg, ids) : plan?.optimized ?? null), [plan, ids, jobs, cfg]);
  // inkColors is in the value only so swatches re-render when a custom ink colour is added or changed.
  const inkColors = useStore((s) => s.inkColors);
  const value = useMemo(
    () => ({ plan, shown, busy, inkColors, manual: !!ids, setOrder: setIds, reoptimize: () => setIds(null) }),
    [plan, shown, busy, inkColors, ids],
  );
  return <C.Provider value={value}>{children}</C.Provider>;
}
