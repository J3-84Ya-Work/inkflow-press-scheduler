"use client";
import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as RSlider from "@radix-ui/react-slider";
import { animate, motion, useMotionValue } from "framer-motion";
import { clsx } from "clsx";
import { Minus, Plus, X } from "lucide-react";

export const inputBox = "rounded-lg border border-line bg-white outline-none transition-colors hover:border-mute/40 focus-visible:border-blue data-[state=open]:border-blue";

export function Button({
  variant = "ghost", className, ...p
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" }) {
  return (
    <button
      type="button"
      {...p}
      className={clsx(
        "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors disabled:opacity-40",
        variant === "primary" && "bg-blue text-white hover:bg-blue-dark",
        variant === "ghost" && "border border-line bg-white hover:bg-tint",
        variant === "danger" && "bg-orange-text text-white hover:bg-[#9a3412]",
        className,
      )}
    />
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={clsx("grid content-start gap-1.5", className)}>
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs leading-snug text-mute">{hint}</span>}
    </div>
  );
}

export function TextField({ label, value, onChange, placeholder, error }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; error?: string;
}) {
  return (
    <Field label={label}>
      <input
        value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} aria-invalid={!!error}
        className={clsx(inputBox, "h-10 px-3 text-sm placeholder:text-mute/60 aria-[invalid=true]:border-orange")}
      />
      {error && <span className="text-xs text-orange-text">{error}</span>}
    </Field>
  );
}

export function NumberField({ value, onChange, min = 0, max = 9999, step = 1, suffix, label }: {
  value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string; label: string;
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v))));
  return (
    <div className={clsx(inputBox, "inline-flex h-10 w-fit items-stretch overflow-hidden focus-within:border-blue")}>
      <button type="button" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => set(value - step)}
        className="px-3 text-mute hover:bg-tint hover:text-text disabled:opacity-30">
        <Minus className="size-4" />
      </button>
      <input
        aria-label={label} inputMode="numeric" value={value}
        onChange={(e) => { const d = e.target.value.replace(/\D/g, ""); set(d === "" ? min : Number(d)); }}
        className="w-12 bg-transparent text-center text-sm font-medium tabular-nums outline-none"
      />
      {suffix && <span className="grid place-items-center pr-2 text-sm text-mute">{suffix}</span>}
      <button type="button" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => set(value + step)}
        className="px-3 text-mute hover:bg-tint hover:text-text disabled:opacity-30">
        <Plus className="size-4" />
      </button>
    </div>
  );
}

export function Slider({ value, onChange, min, max, step = 1, label, className }: {
  value: number; onChange: (v: number) => void; min: number; max: number; step?: number; label: string; className?: string;
}) {
  return (
    <RSlider.Root
      value={[value]} onValueChange={([v]) => onChange(v)} min={min} max={max} step={step}
      className={clsx("relative flex h-5 w-full touch-none select-none items-center", className)}
    >
      <RSlider.Track className="relative h-1 grow rounded-full bg-line">
        <RSlider.Range className="absolute h-full rounded-full bg-blue" />
      </RSlider.Track>
      <RSlider.Thumb aria-label={label} className="block size-4 rounded-full border-2 border-blue bg-white shadow-sm transition-transform hover:scale-110" />
    </RSlider.Root>
  );
}

export function Segmented<T extends string>({ id, value, onChange, options }: {
  id: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[];
}) {
  return (
    <div role="tablist" className="inline-flex rounded-lg bg-tint p-0.5">
      {options.map((o) => (
        <button
          key={o.value} type="button" role="tab" aria-selected={o.value === value} onClick={() => onChange(o.value)}
          className={clsx("relative h-9 rounded-md px-4 text-sm font-medium transition-colors", o.value === value ? "text-text" : "text-mute hover:text-text")}
        >
          {o.value === value && (
            <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-md bg-white shadow-[0_1px_2px_rgba(14,19,54,0.14)]" transition={{ type: "spring", stiffness: 500, damping: 36 }} />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

// Tweens a number on screen when `value` changes.
export function CountUp({ value, format = (n: number) => String(Math.round(n)) }: { value: number; format?: (n: number) => string }) {
  const mv = useMotionValue(value);
  const fmt = useRef(format);
  const [text, setText] = useState(() => format(value));
  useEffect(() => { fmt.current = format; });
  useEffect(() => {
    const off = mv.on("change", (v) => setText(fmt.current(v)));
    const a = animate(mv, value, { duration: 0.9, ease: [0.2, 0.8, 0.2, 1] });
    return () => { a.stop(); off(); };
  }, [value, mv]);
  return <>{text}</>;
}

export function Modal({ open, onOpenChange, title, description, children }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay fixed inset-0 z-40 bg-text/30 backdrop-blur-[2px]" />
        <Dialog.Content
          className="modal-panel fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-32px)] w-[min(560px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-[0_24px_60px_-20px_rgba(14,19,54,0.35)]"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-2xl font-semibold tracking-tight">{title}</Dialog.Title>
              {description && <Dialog.Description className="mt-1 text-sm text-mute">{description}</Dialog.Description>}
            </div>
            <Dialog.Close aria-label="Close" className="rounded-lg p-2 text-mute hover:bg-tint hover:text-text"><X className="size-5" /></Dialog.Close>
          </div>
          <div className="mt-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
