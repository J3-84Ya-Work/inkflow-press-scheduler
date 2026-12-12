"use client";
import * as S from "@radix-ui/react-select";
import { clsx } from "clsx";
import { Check, ChevronDown } from "lucide-react";
import { inputBox } from "./controls";

export function Select({ value, onChange, options, label, className }: {
  value: string; onChange: (v: string) => void; label: string; className?: string;
  options: { value: string; label: string; hint?: string }[];
}) {
  return (
    <S.Root value={value} onValueChange={onChange}>
      <S.Trigger aria-label={label} className={clsx(inputBox, "inline-flex h-10 items-center justify-between gap-3 px-3 text-sm", className)}>
        <S.Value />
        <S.Icon><ChevronDown className="size-4 text-mute" /></S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content
          position="popper" sideOffset={6} align="start"
          className="menu z-[70] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-line bg-white p-1 shadow-[0_16px_40px_-12px_rgba(14,19,54,0.3)]"
        >
          <S.Viewport>
            {options.map((o) => (
              <S.Item
                key={o.value} value={o.value}
                className="relative flex cursor-pointer select-none items-center gap-3 rounded-lg py-2 pl-3 pr-9 text-sm outline-none data-[highlighted]:bg-tint"
              >
                <span className="grid">
                  <S.ItemText>{o.label}</S.ItemText>
                  {o.hint && <span className="text-xs text-mute">{o.hint}</span>}
                </span>
                <S.ItemIndicator className="absolute right-3"><Check className="size-4 text-blue" /></S.ItemIndicator>
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  );
}
