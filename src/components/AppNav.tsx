"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarDays, Dumbbell, Footprints, HeartPulse, KeyRound, Settings, Sparkles } from "lucide-react";
import { fetchInjuries } from "@/lib/api";
import { useOwner } from "@/lib/owner";

type Item = { href: string; label: string; icon: typeof Sparkles; match: (p: string) => boolean; ownerOnly?: boolean };

const ITEMS: Item[] = [
  { href: "/today", label: "Today", icon: Sparkles, match: (p) => p.startsWith("/today") },
  { href: "/", label: "Calendar", icon: CalendarDays, match: (p) => p === "/" || p.startsWith("/activities") || p.startsWith("/week") },
  { href: "/exercises", label: "Exercises", icon: Dumbbell, match: (p) => p.startsWith("/exercises") },
  { href: "/running", label: "Running", icon: Footprints, match: (p) => p.startsWith("/running") || p.startsWith("/runs") },
  { href: "/injuries", label: "Injuries", icon: HeartPulse, match: (p) => p.startsWith("/injuries") },
  { href: "/settings", label: "Settings", icon: Settings, match: (p) => p.startsWith("/settings"), ownerOnly: true },
];

/** Number of injury check-ins due today (red dot on the Injuries tab). Re-checked when the page changes. */
function useInjuryDue(pathname: string): number {
  const [due, setDue] = useState(0);
  useEffect(() => {
    let alive = true;
    fetchInjuries()
      .then((d) => alive && setDue(d.due.length))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [pathname]);
  return due;
}

function Dot({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white">
      {n}
    </span>
  );
}

function useItems(): Item[] {
  const { owner, loading } = useOwner();
  // a visitor gets "Link" in place of Settings: an installed iPhone app has no address bar
  // and doesn't share Safari's storage, so pasting the key there is the only way in
  return ITEMS.flatMap((i) => {
    if (!i.ownerOnly || owner) return [i];
    return loading ? [] : [{ ...i, label: "Link", icon: KeyRound }];
  });
}

/** Top bar navigation (tablet / desktop). */
export function DesktopNav() {
  const pathname = usePathname() || "/";
  const items = useItems();
  const due = useInjuryDue(pathname);
  return (
    <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
      {items.map(({ href, label, icon: Icon, match }) => {
        const active = match(pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active ? "bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]" : "text-gray-400 hover:bg-white/[0.05] hover:text-white"
            }`}
          >
            <span className="relative">
              <Icon className={`h-4 w-4 ${active ? "text-orange-400" : ""}`} />
              {href === "/injuries" && <Dot n={due} />}
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar (phones). */
export function MobileNav() {
  const pathname = usePathname() || "/";
  const items = useItems();
  const due = useInjuryDue(pathname);
  return (
    <nav
      className="fixed inset-x-3 z-50 rounded-3xl border border-white/10 bg-canvas-2/80 shadow-float backdrop-blur-2xl md:hidden"
      aria-label="Main"
      style={{ bottom: "max(0.75rem, var(--safe-bottom))" }}
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around px-1.5 py-1.5">
        {items.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 transition-colors ${
                  active ? "text-white" : "text-gray-400 hover:text-gray-200"
                }`}
              >
                <span className={`relative flex h-7 w-11 items-center justify-center rounded-full transition-all ${active ? "bg-orange-500/20 shadow-[inset_0_0_0_1px_rgba(251,146,60,0.25)]" : ""}`}>
                  <Icon className={`h-5 w-5 ${active ? "text-orange-400" : ""}`} />
                  {href === "/injuries" && <Dot n={due} />}
                </span>
                <span className="text-[11px] font-medium leading-none">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
