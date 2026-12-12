"use client";
import { Reorder } from "framer-motion";
import { clsx } from "clsx";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import type { Result, Step } from "@/lib/engine";
import { fmtAt, fmtClock, fmtMin } from "@/lib/format";
import { InkStrip } from "./ink";

// Late, tight or fine, in words. Orange only when it needs attention.
export function Status({ slack }: { slack: number }) {
  const late = slack < 0, tight = !late && slack < 120;
  return (
    <span className={clsx("inline-flex items-center gap-2 whitespace-nowrap text-sm", late ? "font-medium text-orange-text" : "text-mute")}>
      <span className={clsx("size-2 rounded-full", late || tight ? "bg-orange" : "bg-blue")} />
      {late ? `Late by ${fmtMin(-slack)}` : `${fmtMin(slack)} to spare`}
    </span>
  );
}

function Card({ s, start, last, move }: { s: Step; start: string; last: boolean; move?: (d: -1 | 1) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line bg-white px-2 py-4">
      {move && <GripVertical aria-hidden className="size-5 shrink-0 text-mute/60" />}
      <span className="w-8 text-2xl font-semibold tabular-nums text-mute">{s.pos + 1}</span>
      <div className="min-w-[150px] flex-1">
        <p className="font-medium">{s.job.name}</p>
        <p className="text-sm text-mute">{s.job.customer || "No customer"}</p>
      </div>
      <div className="min-w-[180px] flex-1">
        <InkStrip inks={s.job.inks} hot={s.swaps.map((w) => w.ink)} />
        <p className="mt-1.5 text-sm">
          {s.swaps.length === 0 ? (
            <span className="text-blue">No washing</span>
          ) : (
            <span className="text-orange-text">{s.dirty ? `Washes ${s.dirty}` : "Fills"}{s.dirty && s.fills ? `, fills ${s.fills}` : ""}</span>
          )}
          <span className="text-mute"> · setup {fmtMin(s.setupMin)}</span>
        </p>
      </div>
      <div className="min-w-[150px] text-sm">
        <p>{fmtAt(start, s.runStart)}</p>
        <p className="text-mute">until {fmtClock(start, s.end)}</p>
      </div>
      <Status slack={s.slack} />
      {move && (
        <div className="ml-auto flex gap-1">
          <button type="button" aria-label={`Move ${s.job.name} earlier`} disabled={s.pos === 0} onClick={() => move(-1)} className="rounded-md p-1.5 text-mute hover:bg-tint hover:text-text disabled:opacity-25"><ArrowUp className="size-4" /></button>
          <button type="button" aria-label={`Move ${s.job.name} later`} disabled={last} onClick={() => move(1)} className="rounded-md p-1.5 text-mute hover:bg-tint hover:text-text disabled:opacity-25"><ArrowDown className="size-4" /></button>
        </div>
      )}
    </div>
  );
}

export function RunningOrder({ r, start, onReorder }: { r: Result; start: string; onReorder?: (ids: string[]) => void }) {
  if (!onReorder)
    return <ol className="border-t border-line">{r.steps.map((s, i) => <li key={s.job.id}><Card s={s} start={start} last={i === r.steps.length - 1} /></li>)}</ol>;
  const move = (i: number, d: -1 | 1) => {
    const ids = [...r.order];
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    onReorder(ids);
  };
  return (
    <Reorder.Group axis="y" as="ol" values={r.order} onReorder={onReorder} className="border-t border-line">
      {r.steps.map((s, i) => (
        <Reorder.Item
          key={s.job.id} value={s.job.id} as="li" className="relative cursor-grab bg-white active:cursor-grabbing"
          whileDrag={{ scale: 1.01, boxShadow: "0 16px 36px -12px rgba(14,19,54,.3)", zIndex: 10 }}
        >
          <Card s={s} start={start} last={i === r.steps.length - 1} move={(d) => move(i, d)} />
        </Reorder.Item>
      ))}
    </Reorder.Group>
  );
}
