// Run: npx tsx scripts/sample-report.ts   (prints what each sample profile saves)
import { plan } from "../lib/engine";
import { buildProfile, PROFILES } from "../lib/samples";

for (const p of PROFILES) {
  const { cfg, jobs } = buildProfile(p.id, new Date("2026-03-02T08:00:00"));
  const t = performance.now();
  const { baseline: b, optimized: o } = plan(jobs, cfg);
  console.log(
    `${p.label.padEnd(20)} wash ${b.wash} -> ${o.wash} min | washes ${b.washes} -> ${o.washes} | on time ${b.onTime}/${jobs.length} -> ${o.onTime}/${jobs.length} | ${Math.round(performance.now() - t)} ms`,
  );
}
