"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { useStore } from "@/lib/store";
import { PlanProvider, usePlan } from "./plan";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/jobs", label: "Jobs" },
  { href: "/schedule", label: "Running order" },
  { href: "/press", label: "Press setup" },
];

// Two overprinting circles: the two brand colours.
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 18" className={className} aria-hidden>
      <circle cx="9" cy="9" r="8" fill="#2433b8" />
      <circle cx="19" cy="9" r="8" fill="#ff6a2b" style={{ mixBlendMode: "multiply" }} />
    </svg>
  );
}

function Busy() {
  const { busy } = usePlan();
  return (
    <span aria-live="polite" className={clsx("flex items-center gap-2 text-sm text-mute transition-opacity", busy ? "opacity-100" : "opacity-0")}>
      <span className="size-1.5 animate-pulse rounded-full bg-orange" />
      Sequencing
    </span>
  );
}

function TopBar() {
  const path = usePathname();
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-8 gap-y-2 px-5 pt-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 pb-3">
          <Mark className="h-5 w-8" />
          <span className="text-lg font-semibold tracking-tight">Inkflow</span>
        </Link>
        <nav aria-label="Main" className="-mx-2 flex grow gap-1 overflow-x-auto px-2">
          {NAV.map((n) => {
            const on = n.href === "/" ? path === "/" : path.startsWith(n.href);
            return (
              <Link
                key={n.href} href={n.href} aria-current={on ? "page" : undefined}
                className={clsx("relative whitespace-nowrap px-3 pb-3 pt-1 text-sm font-medium transition-colors", on ? "text-text" : "text-mute hover:text-text")}
              >
                {n.label}
                {on && <motion.span layoutId="nav-line" className="absolute inset-x-3 -bottom-px h-0.5 bg-blue" />}
              </Link>
            );
          })}
        </nav>
        <div className="pb-3"><Busy /></div>
      </div>
    </header>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    (async () => {
      await useStore.persist.rehydrate();
      const s = useStore.getState();
      if (!s.seeded) s.loadProfile("offset");
      setReady(true);
    })();
  }, []);

  // The page is always rendered, so Next can see it in the static shell (instant-navigation validation drops a
  // segment that is swapped for a splash). It shows an empty state until the saved data loads, so it stays hidden
  // and inert until then.
  return (
    <PlanProvider>
      <TopBar />
      <main className="relative mx-auto w-full max-w-[1120px] px-5 pb-24 pt-10 sm:px-8">
        <div className={ready ? undefined : "invisible"} inert={!ready}>{children}</div>
        {!ready && <div className="absolute inset-x-0 top-40 grid place-items-center"><Mark className="h-10 w-16 animate-pulse" /></div>}
      </main>
    </PlanProvider>
  );
}
