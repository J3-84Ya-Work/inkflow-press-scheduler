// Sequencing engine. Pure TypeScript, no UI imports.
//
// Model: the press has `units` ink units. Each holds one ink. Moving to the next job costs time only for inks
// that are not already loaded:
//   - unit holds another ink  -> disconnect + clean + dry + refill (done by `crew` people in parallel)
//   - unit is empty           -> refill only
//   - each new ink            -> `match` minutes to bring colour/density in
// Which unit gets evicted follows Belady's rule (drop the ink needed furthest in the future), which is optimal
// for a known running order. The optimiser searches running orders, scoring wash minutes + strict * lateness.

export type Job = { id: string; name: string; customer: string; inks: string[]; runMin: number; due: string };
export type Config = {
  units: number;
  disconnect: number; clean: number; dry: number; refill: number; // minutes per unit
  crew: number;      // people washing in parallel
  match: number;     // minutes to match colour per new ink
  baseMR: number;    // fixed make-ready per job (plates, register) - same for any order
  start: string;     // ISO, when the press is free
  strict: number;    // minutes of washing you would trade to avoid 1 minute of lateness
  loaded: string[];  // inks on the press right now
};
export type Swap = { unit: number; ink: string; from: string | null };
export type Step = {
  job: Job; pos: number;
  chStart: number; runStart: number; end: number; // minutes from `start`
  dirty: number; fills: number; kept: number;
  swaps: Swap[]; units: (string | null)[];        // press state after this changeover
  washMin: number; setupMin: number;              // washMin = order-dependent; setupMin = washMin + baseMR
  late: number; slack: number;                    // slack < 0 means late
};
export type Result = {
  steps: Step[]; order: string[];
  wash: number; clean: number; fill: number; match: number;
  late: number; onTime: number; end: number; washes: number; score: number;
};
export type Plan = { optimized: Result; baseline: Result; skipped: Job[] };

export const unitMin = (c: Config) => c.disconnect + c.clean + c.dry + c.refill;
export const initialUnits = (c: Config): (string | null)[] => {
  const l = [...new Set(c.loaded)];
  return Array.from({ length: c.units }, (_, i) => l[i] ?? null);
};

type Ctx = { jobs: Job[]; need: number[][]; names: string[]; K: number; due: number[]; cfg: Config; init: number[] };

function makeCtx(jobs: Job[], cfg: Config): Ctx {
  const names: string[] = [], id = new Map<string, number>();
  const code = (n: string) => {
    let i = id.get(n);
    if (i === undefined) { i = names.length; id.set(n, i); names.push(n); }
    return i;
  };
  const need = jobs.map((j) => [...new Set(j.inks)].map(code));
  const init = initialUnits(cfg).map((n) => (n === null ? -1 : code(n)));
  const t0 = new Date(cfg.start).getTime();
  return { jobs, need, names, K: names.length, due: jobs.map((j) => (new Date(j.due).getTime() - t0) / 60000), cfg, init };
}

function simulate(x: Ctx, order: number[], detail = false): Result {
  const { cfg, need, K, due, jobs, names } = x;
  const n = order.length, crew = Math.max(1, cfg.crew), u = unitMin(cfg);
  const slots = x.init.slice();
  // nu[i*K+k] = first position >= i where ink k is needed (1<<30 = never)
  const nu = new Int32Array((n + 1) * K).fill(1 << 30);
  for (let i = n - 1; i >= 0; i--) {
    nu.copyWithin(i * K, (i + 1) * K, (i + 2) * K);
    for (const k of need[order[i]]) nu[i * K + k] = i;
  }
  let t = 0, clean = 0, fill = 0, match = 0, late = 0, onTime = 0, washes = 0;
  const steps: Step[] = [];
  for (let i = 0; i < n; i++) {
    const jb = order[i], nd = need[jb];
    let dirty = 0, fills = 0;
    const swaps: Swap[] = [];
    for (const k of nd) {
      if (slots.includes(k)) continue;
      let s = slots.indexOf(-1);
      if (s >= 0) fills++;
      else {
        let far = -1;
        for (let q = 0; q < slots.length; q++) {
          if (nd.includes(slots[q])) continue;
          if (far < 0 || nu[(i + 1) * K + slots[q]] > nu[(i + 1) * K + slots[far]]) far = q;
        }
        s = far; dirty++;
      }
      if (detail) swaps.push({ unit: s, ink: names[k], from: slots[s] >= 0 ? names[slots[s]] : null });
      slots[s] = k;
    }
    const dC = Math.ceil(dirty / crew) * u;
    const dF = fills ? Math.ceil(fills / crew) * cfg.refill : 0;
    const dM = (dirty + fills) * cfg.match;
    clean += dC; fill += dF; match += dM; washes += dirty;
    const washMin = dC + dF + dM, chStart = t;
    t += washMin + cfg.baseMR;
    const runStart = t;
    t += jobs[jb].runMin;
    const l = Math.max(0, t - due[jb]);
    late += l;
    if (!l) onTime++;
    if (detail)
      steps.push({
        job: jobs[jb], pos: i, chStart, runStart, end: t, dirty, fills, kept: nd.length - dirty - fills,
        swaps, units: slots.map((k) => (k < 0 ? null : names[k])), washMin, setupMin: washMin + cfg.baseMR,
        late: l, slack: due[jb] - t,
      });
  }
  const wash = clean + fill + match;
  return { steps, order: detail ? order.map((i) => jobs[i].id) : [], wash, clean, fill, match, late, onTime, end: t, washes, score: wash + cfg.strict * late };
}

// Local search over running orders. Start from earliest-due-date and a few nearest-neighbour builds, then
// move/reverse until nothing improves. ponytail: heuristic, not proven optimal; `budget` caps work for big lists.
function search(x: Ctx, budget = 1e7): number[] {
  const n = x.jobs.length, idx = [...Array(n).keys()];
  if (n < 2) return idx;
  let evals = 0;
  const f = (o: number[]) => (evals++, simulate(x, o).score);
  const edd = [...idx].sort((a, b) => x.due[a] - x.due[b]);
  const nn = (first: number) => {
    const o = [first], left = new Set(idx);
    left.delete(first);
    while (left.size) {
      const cur = x.need[o[o.length - 1]];
      let best = -1, bc = Infinity;
      for (const j of left) {
        const c = x.need[j].filter((k) => !cur.includes(k)).length * 1e7 + x.due[j];
        if (c < bc) { bc = c; best = j; }
      }
      o.push(best);
      left.delete(best);
    }
    return o;
  };
  const limit = budget / n; // total evaluations allowed
  const descend = (o: number[]): [number[], number] => {
    let cur = f(o);
    for (let go = true; go && evals < limit; ) {
      go = false;
      for (let i = 0; i < n && evals < limit; i++)
        for (let j = 0; j < n && evals < limit; j++) {
          if (i === j) continue;
          const c = o.slice();
          c.splice(j, 0, c.splice(i, 1)[0]);
          const v = f(c);
          if (v < cur - 1e-9) { o = c; cur = v; go = true; }
        }
      for (let i = 0; i < n - 1 && evals < limit; i++)
        for (let j = i + 1; j < n && evals < limit; j++) {
          const c = [...o.slice(0, i), ...o.slice(i, j + 1).reverse(), ...o.slice(j + 1)];
          const v = f(c);
          if (v < cur - 1e-9) { o = c; cur = v; go = true; }
        }
    }
    return [o, cur];
  };
  let best = edd, bestScore = Infinity;
  const keep = ([o, v]: [number[], number]) => { if (v < bestScore) { best = o; bestScore = v; } };
  for (const s of [edd, ...edd.slice(0, n > 40 ? 1 : Math.min(n, 8)).map(nn)]) keep(descend(s));
  // iterated local search: shake the best order with a few random moves, descend again (seeded, so repeatable)
  let rng = 12345;
  const rand = (m: number) => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) % m;
  for (let r = 0; r < 40 && evals < limit; r++) {
    const o = best.slice();
    for (let s = 0; s < 3; s++) o.splice(rand(n), 0, o.splice(rand(n), 1)[0]);
    keep(descend(o));
  }
  return best;
}

const split = (jobs: Job[], cfg: Config) => {
  const fit = jobs.filter((j) => j.inks.length > 0 && new Set(j.inks).size <= cfg.units);
  return { fit, skipped: jobs.filter((j) => !fit.includes(j)) };
};

export function plan(jobs: Job[], cfg: Config): Plan {
  const { fit, skipped } = split(jobs, cfg);
  const x = makeCtx(fit, cfg);
  const baseline = simulate(x, fit.map((_, i) => i), true);
  const optimized = simulate(x, search(x), true);
  return { optimized: optimized.score <= baseline.score ? optimized : baseline, baseline, skipped };
}

// Score a running order chosen by hand (ids). Jobs missing from `ids` go to the end.
export function evaluate(jobs: Job[], cfg: Config, ids: string[]): Result {
  const { fit } = split(jobs, cfg);
  const x = makeCtx(fit, cfg);
  const pos = new Map(fit.map((j, i) => [j.id, i]));
  const o = ids.filter((id) => pos.has(id)).map((id) => pos.get(id)!);
  fit.forEach((_, i) => { if (!o.includes(i)) o.push(i); });
  return simulate(x, o, true);
}
