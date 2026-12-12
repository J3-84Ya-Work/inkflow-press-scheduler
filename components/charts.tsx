"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Result } from "@/lib/engine";
import { fmtMin } from "@/lib/format";

const BLUE = "#2433b8", ORANGE = "#ff6a2b";
const hours = (v: number) => `${Math.round(v / 60)} h`;
const axis = { stroke: "#666d94", fontSize: 12, tickLine: false, axisLine: false } as const;

type TipProps = { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string | number };
function Tip({ active, payload, label, title }: TipProps & { title?: (l: string | number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-sm shadow-[0_8px_24px_-8px_rgba(14,19,54,0.25)]">
      <p className="mb-1 text-mute">{title && label !== undefined ? title(label) : label}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          {p.name}: <b className="font-semibold">{fmtMin(p.value)}</b>
        </p>
      ))}
    </div>
  );
}

export function DowntimeLine({ b, o }: { b: Result; o: Result }) {
  const cum = (r: Result, i: number) => r.steps.slice(0, i).reduce((a, s) => a + s.washMin, 0);
  const data = Array.from({ length: b.steps.length + 1 }, (_, i) => ({ jobs: i, "As entered": cum(b, i), "Inkflow order": cum(o, i) }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="go" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={ORANGE} stopOpacity={0.22} /><stop offset="1" stopColor={ORANGE} stopOpacity={0} /></linearGradient>
          <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BLUE} stopOpacity={0.2} /><stop offset="1" stopColor={BLUE} stopOpacity={0} /></linearGradient>
        </defs>
        <CartesianGrid stroke="#e2e5f1" vertical={false} />
        <XAxis dataKey="jobs" {...axis} />
        <YAxis {...axis} tickFormatter={hours} />
        <Tooltip content={<Tip title={(l) => `After ${l} job${l === 1 ? "" : "s"}`} />} cursor={{ stroke: "#666d94", strokeDasharray: "3 3" }} />
        <Area type="monotone" dataKey="As entered" stroke={ORANGE} strokeWidth={2} fill="url(#go)" />
        <Area type="monotone" dataKey="Inkflow order" stroke={BLUE} strokeWidth={2} fill="url(#gb)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

// Dark to light = the three parts. Each running order keeps its own colour.
const RAMP = { "As entered": ["#c2410c", "#ff6a2b", "#ffb08a"], "Inkflow order": ["#2433b8", "#6674dc", "#b9c0f0"] } as const;
export const PARTS = [
  { key: "change", label: "Changing used units", shade: "#2433b8" },
  { key: "empty", label: "Filling empty units", shade: "#6674dc" },
  { key: "match", label: "Colour matching", shade: "#b9c0f0" },
] as const;

export function BreakdownBars({ b, o }: { b: Result; o: Result }) {
  // Data keys must not be called "fill": Recharts reads that key as the bar colour.
  const data = [
    { name: "As entered", change: b.clean, empty: b.fill, match: b.match },
    { name: "Inkflow order", change: o.clean, empty: o.fill, match: o.match },
  ];
  return (
    <ResponsiveContainer width="100%" height={170}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 0 }} barSize={30}>
        <CartesianGrid stroke="#e2e5f1" horizontal={false} />
        <XAxis type="number" {...axis} tickFormatter={hours} />
        <YAxis type="category" dataKey="name" {...axis} width={100} />
        <Tooltip cursor={{ fill: "#f5f6fc" }} content={<Tip />} />
        {PARTS.map((p, i) => (
          <Bar key={p.key} dataKey={p.key} name={p.label} stackId="a">
            {data.map((d) => <Cell key={d.name} fill={RAMP[d.name as keyof typeof RAMP][i]} />)}
          </Bar>
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
