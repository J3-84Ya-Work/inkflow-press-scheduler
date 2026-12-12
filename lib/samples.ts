import type { Config, Job } from "./engine";

export const INK_COLORS: Record<string, string> = {
  C: "#17B6F2", M: "#F0348F", Y: "#FFD52E", K: "#3B3E52",
  "Pantone 485": "#DA291C", "Pantone 286": "#0033A0", "Pantone 349": "#046A38", "Pantone 021": "#FE5000",
  "Violet": "#8456D6", "Gold": "#C9A24A", "Silver": "#B9BFCB", "White": "#EEF0F6", "Reflex Blue": "#001489",
};

// Common Pantone solid-coated codes as approximate sRGB. On-screen only: match real ink to your swatch book.
// Keys are normalised (lower case, no "Pantone"/"PMS", no trailing C/U).
const PANTONE: Record<string, string> = {
  "032": "#EF3340", "021": "#FE5000", "109": "#FFD100", "116": "#FFCD00", "186": "#C8102E", "226": "#D0006F",
  "253": "#AD1AAC", "267": "#5F259F", "286": "#0033A0", "300": "#005EB8", "349": "#046A38", "354": "#00B140",
  "368": "#78BE20", "485": "#DA291C", "871": "#84754E", "872": "#85714D", "877": "#8A8D8F", "1235": "#FFB81C",
  "2995": "#00A3E0", "3005": "#0077C8", "072": "#10069F", reflexblue: "#001489", rhodaminered: "#E10098",
  processblue: "#0085CA", warmred: "#F9423A", yellow: "#FEDD00", green: "#00AB84", purple: "#BB29BB",
  violet: "#440099", black: "#2D2926", coolgray11: "#53565A",
};

// Hex (#RRGGBB, RRGGBB or #RGB) or a known Pantone code -> "#RRGGBB"; null if neither.
// Bare 3-digit input like "485" is read as a Pantone code, not as hex.
export function lookupColor(input: string): string | null {
  const t = input.trim();
  const hex = /^(?:#([0-9a-f]{3})|#?([0-9a-f]{6}))$/i.exec(t);
  if (hex) {
    const h = hex[1] ? [...hex[1]].map((c) => c + c).join("") : hex[2];
    return `#${h.toUpperCase()}`;
  }
  return PANTONE[t.toLowerCase().replace(/pantone|pms|[^a-z0-9]/g, "").replace(/(cvc|cp|c|u)$/, "")] ?? null;
}

// Colours the user typed in for their own inks (kept in sync by the store).
let custom: Record<string, string> = {};
export const setCustomInks = (m: Record<string, string>) => { custom = m; };

// Custom colour, then built-in, then a recognisable Pantone/hex name, then a stable colour derived from the name.
export const inkColor = (name: string) => {
  const known = custom[name] ?? INK_COLORS[name] ?? lookupColor(name);
  if (known) return known;
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${h} 70% 56%)`;
};

export type Profile = {
  id: string; label: string; blurb: string;
  units: number; steps: [number, number, number, number]; crew: number; match: number; baseMR: number;
  scale: number; // multiplies run times, for the sample jobs only
  loaded: string[];
};

export const PROFILES: Profile[] = [
  { id: "offset", label: "Sheetfed offset", blurb: "6 units, 49 min to change one", units: 6, steps: [6, 22, 12, 9], crew: 2, match: 10, baseMR: 25, scale: 1, loaded: ["C", "M", "Y", "K", "Pantone 485"] },
  { id: "flexo", label: "Flexo labels", blurb: "8 units, quick sleeves", units: 8, steps: [4, 14, 8, 6], crew: 2, match: 6, baseMR: 20, scale: 0.6, loaded: ["C", "M", "Y", "K"] },
  { id: "gravure", label: "Gravure packaging", blurb: "10 units, heavy cylinders", units: 10, steps: [10, 26, 20, 10], crew: 3, match: 14, baseMR: 40, scale: 1.4, loaded: ["C", "M", "Y", "K", "Gold"] },
];

const CMYK = ["C", "M", "Y", "K"];
// name, customer, inks, run minutes, due (hours after the press is free)
const SAMPLE: [string, string, string[], number, number][] = [
  ["JB-2401", "Aurora Foods", CMYK, 140, 30],
  ["JB-2402", "Bluepeak Pharma", ["K", "Pantone 286"], 95, 9],
  ["JB-2403", "Cedar & Co", [...CMYK, "Pantone 485"], 210, 44],
  ["JB-2404", "Delta Beverages", [...CMYK, "Pantone 349", "Gold"], 180, 26],
  ["JB-2405", "Evergreen Cosmetics", [...CMYK, "Silver", "White"], 240, 58],
  ["JB-2406", "Fjord Apparel", ["K", "Pantone 485"], 70, 14],
  ["JB-2407", "Harbor Snacks", [...CMYK, "Pantone 021"], 160, 38],
  ["JB-2408", "Ivory Stationers", ["K"], 55, 7],
  ["JB-2409", "Juniper Tea", [...CMYK, "Pantone 349"], 130, 50],
  ["JB-2410", "Kestrel Sports", [...CMYK, "Pantone 286", "Pantone 485"], 190, 34],
  ["JB-2411", "Lumen Lighting", ["K", "Gold"], 85, 20],
  ["JB-2412", "Marlow Books", CMYK, 120, 62],
  ["JB-2413", "Northgate Wines", [...CMYK, "Gold", "Violet"], 200, 66],
  ["JB-2414", "Orchard Dairy", [...CMYK, "Pantone 286"], 150, 46],
  ["JB-2415", "Pinewood Toys", [...CMYK, "Pantone 021", "Pantone 349"], 170, 54],
  ["JB-2416", "Quill Press", ["K", "Violet"], 75, 28],
];

// Next full hour, so the sample schedule always starts "now-ish".
const startOfShift = (now: Date) => {
  const d = new Date(now);
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + 1);
  return d;
};

export function buildProfile(id: string, now: Date): { cfg: Config; jobs: Job[] } {
  const p = PROFILES.find((x) => x.id === id) ?? PROFILES[0];
  const start = startOfShift(now);
  const cfg: Config = {
    units: p.units, disconnect: p.steps[0], clean: p.steps[1], dry: p.steps[2], refill: p.steps[3],
    crew: p.crew, match: p.match, baseMR: p.baseMR, start: start.toISOString(), strict: 8, loaded: p.loaded,
  };
  const jobs: Job[] = SAMPLE.map(([name, customer, inks, run, dueH], i) => ({
    id: `s${i}`, name, customer, inks, runMin: Math.round((run * p.scale) / 5) * 5,
    due: new Date(start.getTime() + dueH * p.scale * 3600_000).toISOString(),
  }));
  return { cfg, jobs };
}
