"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Dumbbell, Footprints, Settings, Sparkles } from "lucide-react";
import { useOwner } from "@/lib/owner";

type Item = { href: string; label: string; icon: typeof Sparkles; match: (p: string) => boolean; ownerOnly?: boolean };

const ITEMS: Item[] = [
  { href: "/today", label: "Today", icon: Sparkles, match: (p) => p.startsWith("/today") },
  { href: "/", label: "Calendar", icon: CalendarDays, match: (p) => p === "/" || p.startsWith("/activities") },
  { href: "/exercises", label: "Exercises", icon: Dumbbell, match: (p) => p.startsWith("/exercises") },
  { href: "/running", label: "Running", icon: Footprints, match: (p) => p.startsWith("/running") || p.startsWith("/runs") },
  { href: "/settings", label: "Settings", icon: Settings, match: (p) => p.startsWith("/settings"), ownerOnly: true },
];

function useItems(): Item[] {
  const { owner } = useOwner();
  return ITEMS.filter((i) => !i.ownerOnly || owner);
}

/** Top bar navigation (tablet / desktop). */
export function DesktopNav() {
  const pathname = usePathname() || "/";
  const items = useItems();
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
            <Icon className={`h-4 w-4 ${active ? "text-orange-400" : ""}`} />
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
  return (
    <nav
      className="fixed inset-x-3 z-50 rounded-3xl border border-white/10 bg-canvas-2/80 shadow-float backdrop-blur-2xl md:hidden"
      aria-label="Main"
      style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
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
                <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-all ${active ? "bg-orange-500/20 shadow-[inset_0_0_0_1px_rgba(251,146,60,0.25)]" : ""}`}>
                  <Icon className={`h-5 w-5 ${active ? "text-orange-400" : ""}`} />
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
