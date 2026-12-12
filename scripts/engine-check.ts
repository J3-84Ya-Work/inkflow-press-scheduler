// Run: npx tsx scripts/engine-check.ts
import assert from "node:assert/strict";
import { evaluate, plan, type Config, type Job } from "../lib/engine";
import { lookupColor } from "../lib/samples";

const cfg: Config = {
  units: 5, disconnect: 5, clean: 20, dry: 10, refill: 8, crew: 2, match: 10, baseMR: 20,
  start: "2026-01-05T06:00:00.000Z", strict: 0, loaded: ["C", "M", "Y", "K"],
};
let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const INKS = ["C", "M", "Y", "K", "P485", "P286", "GOLD", "WHITE"];
const mk = (i: number): Job => {
  const inks = INKS.filter((k) => "CMYK".includes(k) ? rnd() < 0.8 : rnd() < 0.3);
  return { id: "j" + i, name: "J" + i, customer: "x", inks: inks.length ? inks.slice(0, 5) : ["K"], runMin: 60, due: "2026-02-01T00:00:00.000Z" };
};
const perms = <T,>(a: T[]): T[][] => (a.length < 2 ? [a] : a.flatMap((v, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [v, ...p])));

// 1. no deadlines: optimiser matches brute force on small lists
for (let r = 0; r < 12; r++) {
  const jobs = Array.from({ length: 6 }, (_, i) => mk(i));
  const best = Math.min(...perms(jobs.map((j) => j.id)).map((p) => evaluate(jobs, cfg, p).score));
  const got = plan(jobs, cfg).optimized.score;
  assert.ok(got <= best + 1e-9, `round ${r}: optimiser ${got} vs brute force ${best}`);
}

// 2. tight deadline pulls a job to the front
const a: Job = { id: "a", name: "A", customer: "x", inks: ["C", "M", "Y", "K"], runMin: 60, due: "2026-02-01T00:00:00.000Z" };
const b: Job = { id: "b", name: "B", customer: "x", inks: ["K", "GOLD"], runMin: 60, due: "2026-01-05T09:00:00.000Z" };
const c: Job = { id: "c", name: "C", customer: "x", inks: ["C", "M", "Y", "K", "P485"], runMin: 60, due: "2026-02-01T00:00:00.000Z" };
const urgent = plan([a, c, b], { ...cfg, strict: 50 }).optimized;
assert.equal(urgent.order[0], "b", "urgent job first");
assert.equal(urgent.onTime, 3);

// 3. clean press: loading empty units costs refill only (no cleaning)
const clean = plan([a], { ...cfg, loaded: [] }).optimized.steps[0];
assert.equal(clean.dirty, 0);
assert.equal(clean.fills, 4);

// 4. job with more inks than units is skipped, not scheduled
const big: Job = { ...a, id: "big", inks: ["C", "M", "Y", "K", "P485", "P286"] };
assert.deepEqual(plan([a, big], cfg).skipped.map((j) => j.id), ["big"]);

// 5. colour codes: hex in any common form, Pantone codes and names; bare 485 is Pantone, not hex
assert.equal(lookupColor("#da291c"), "#DA291C");
assert.equal(lookupColor("DA291C"), "#DA291C");
assert.equal(lookupColor("#f80"), "#FF8800");
assert.equal(lookupColor("485"), "#DA291C");
assert.equal(lookupColor("Pantone 485 C"), "#DA291C");
assert.equal(lookupColor("PMS 2995 U"), "#00A3E0");
assert.equal(lookupColor("Reflex Blue C"), "#001489");
assert.equal(lookupColor("banana"), null);

console.log("engine ok");
