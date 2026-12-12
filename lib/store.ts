import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Config, Job } from "./engine";
import { buildProfile, INK_COLORS, setCustomInks } from "./samples";

const BLANK: Config = {
  units: 6, disconnect: 6, clean: 22, dry: 12, refill: 9, crew: 2, match: 10, baseMR: 25,
  start: "", strict: 8, loaded: [], // "" = not set yet; renders the same on server and client in any time zone
};
const uid = () => Math.random().toString(36).slice(2, 9);

type State = {
  seeded: boolean; profileId: string; cfg: Config; jobs: Job[];
  inkColors: Record<string, string>; // colours the user entered for their own inks, "#RRGGBB"
  setInkColor: (name: string, hex: string) => void;
  setCfg: (p: Partial<Config>) => void;
  addJob: (j: Omit<Job, "id">) => void;
  updateJob: (id: string, j: Omit<Job, "id">) => void;
  removeJob: (id: string) => void;
  loadProfile: (id: string) => void;
};

// skipHydration: the server renders nothing from this store; Shell rehydrates it after mount.
export const useStore = create<State>()(
  persist(
    (set) => ({
      seeded: false, profileId: "offset", cfg: BLANK, jobs: [], inkColors: {},
      setInkColor: (name, hex) => set((s) => ({ inkColors: { ...s.inkColors, [name]: hex } })),
      setCfg: (p) => set((s) => ({ cfg: { ...s.cfg, ...p } })),
      addJob: (j) => set((s) => ({ jobs: [...s.jobs, { ...j, id: uid() }] })),
      updateJob: (id, j) => set((s) => ({ jobs: s.jobs.map((x) => (x.id === id ? { ...j, id } : x)) })),
      removeJob: (id) => set((s) => ({ jobs: s.jobs.filter((x) => x.id !== id) })),
      loadProfile: (id) => set({ ...buildProfile(id, new Date()), profileId: id, seeded: true }),
    }),
    { name: "inkflow-v1", skipHydration: true },
  ),
);

// Swatches read colours through inkColor(); keep its custom list in step with the store (also fires on rehydrate).
useStore.subscribe((s) => setCustomInks(s.inkColors));

// Every ink the user can pick: the built-in library, their own inks, and anything already used.
export function useInkLibrary() {
  const jobs = useStore((s) => s.jobs), loaded = useStore((s) => s.cfg.loaded), mine = useStore((s) => s.inkColors);
  return [...new Set([...Object.keys(INK_COLORS), ...Object.keys(mine), ...jobs.flatMap((j) => j.inks), ...loaded])];
}
