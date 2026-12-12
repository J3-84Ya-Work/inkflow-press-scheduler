# Inkflow: Press Job Sequencing Engine

> Orders print jobs by the inks already loaded on the press, so the crew washes fewer ink units and every due date is still met.

**Live demo:** [inkflow-press-scheduler.vercel.app](https://inkflow-press-scheduler.vercel.app) · Works with any press that has ink units: offset, flexo, gravure.

---

## The problem

Every time a press switches jobs, ink units whose colour isn't needed next must be disconnected, washed, dried, refilled and colour-matched. On a 6-unit offset press that is about **49 minutes per unit**. Planners usually sequence jobs by due date alone, so the same Pantone gets washed out and reloaded several times a shift.

## What it does

Inkflow simulates the press unit by unit and searches for the running order with the lowest **wash time + lateness penalty**:

| Sample press | Wash time | Wash cycles | Jobs on time | Solve time |
|---|---|---|---|---|
| Sheetfed offset (6 units) | 698 → **334 min** (−52%) | 14 → 7 | 10/16 → **16/16** | 76 ms |
| Flexo labels (8 units) | 276 → **156 min** (−43%) | 7 → 4 | 10/16 → **16/16** | 72 ms |
| Gravure packaging (10 units) | 270 → **194 min** (−28%) | 2 → 2 | 12/16 → **16/16** | 58 ms |

_Baseline = earliest-due-date order. Reproduce the table with `npx tsx scripts/sample-report.ts`._

## How the algorithm works

`lib/engine.ts` is a pure TypeScript engine with no UI code.

1. **Simulation:** tracks which ink sits in which unit job by job.
   - Ink already loaded costs nothing.
   - New ink into an empty unit costs only a refill.
   - New ink into a used unit costs disconnect + clean + dry + refill (split across the crew) + colour matching.
2. **Eviction with Belady's rule:** when a unit must be emptied, it drops the ink needed **furthest in the future**. This is the optimal-replacement policy from CPU cache theory, applied to press units.
3. **Objective:** `score = wash minutes + strict × minutes late`. The "Due dates" slider (`strict`) sets how many wash minutes the planner would trade to avoid one minute of lateness.
4. **Search:** starts from earliest-due-date and nearest-colour orders, then improves them by local search: moving and reversing jobs, with seeded random restarts to escape local minima.
5. **Verification:** `scripts/engine-check.ts` compares results against **brute force** on small job lists, and checks deadlines and capacity.

It is a heuristic, not a proof of optimality, but on every list small enough to brute-force it matched the true optimum.

## Features

- **Press setup:** units, crew size, step minutes, colour matching, make-ready, the inks currently loaded, and a due-date strictness slider
- **Jobs:** add and edit jobs with colours and due dates, using an ink picker that understands hex codes and common Pantone codes
- **Schedule:** suggested running order compared side by side with the planner's order, plus a **Gantt timeline** and charts of wash time and lateness
- **Three sample presses** to explore instantly
- Everything stays in your browser (`localStorage`): no account, no server, no data collected

## Tech stack

**Next.js 16** (App Router, statically rendered) · **React 19** · **TypeScript** · **Tailwind CSS v4** · Radix UI primitives · **Zustand** (state) · **Recharts** (charts) · Framer Motion · `tsx` scripts for engine checks.

```
app/          routes: press setup, jobs, schedule
components/   Gantt, running order, charts, ink picker, custom controls
lib/engine.ts simulation + Belady eviction + local-search optimiser (pure, framework-free)
lib/samples.ts sample presses, jobs, approximate Pantone table
scripts/      engine self-check (brute-force comparison) and savings report
```

## Run locally

```bash
npm install
npm run dev                       # http://localhost:3000
npx tsx scripts/engine-check.ts   # engine self-check
npx tsx scripts/sample-report.ts  # savings per sample press
```

## Not modelled yet

Dark-to-light wash difficulty, perfecting (front/back) passes, jobs needing more inks than the press has units (these are listed and left out), and CSV import/export.

## Notes

Pantone values are an approximate on-screen table, not licensed Pantone data. All jobs and presses in the demo are invented.

---

Built by **[Jatin Chourasiya](https://jatinchourasiya.com)**, AI & Automation Systems Architect.
