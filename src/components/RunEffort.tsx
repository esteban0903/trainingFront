"use client";

import Link from "next/link";
import { Activity as ActivityIcon, Dumbbell } from "lucide-react";
import type { GymImpact, RecentRunEffort, RunEffort } from "@/lib/api";

const EFFORT_STYLE: Record<RunEffort["effort"], string> = {
  easy: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  moderate: "bg-yellow-500/15 text-yellow-200 border-yellow-500/30",
  hard: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

const IMPACT_STYLE: Record<GymImpact["level"], string> = {
  fresh: "text-emerald-300",
  caution: "text-yellow-200",
  fatigued: "text-orange-300",
  heavy: "text-rose-300",
};

const PERF_STYLE: Record<"above" | "usual" | "below", string> = {
  above: "text-emerald-300",
  usual: "text-gray-200",
  below: "text-orange-300",
};

export function EffortBadge({ effort, label }: { effort: RunEffort["effort"]; label: string }) {
  return (
    <span className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-bold ${EFFORT_STYLE[effort]}`}>
      {label}
    </span>
  );
}

export function GymImpactLine({ impact }: { impact: GymImpact }) {
  return (
    <div className="flex items-start gap-2 rounded-xl bg-[#0A0C10] border border-white/5 p-3">
      <Dumbbell className={`w-4 h-4 mt-0.5 shrink-0 ${IMPACT_STYLE[impact.level]}`} />
      <div className="text-[12px] leading-relaxed">
        <span className={`font-bold ${IMPACT_STYLE[impact.level]}`}>{impact.label}.</span>{" "}
        <span className="text-gray-300">{impact.advice}</span>
      </div>
    </div>
  );
}

/** "How hard was this run for you" card for the activity page. */
export function RunEffortCard({ effort }: { effort: RunEffort }) {
  return (
    <div className="bg-[#12151D] rounded-2xl border border-white/5 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <ActivityIcon className="w-4 h-4 text-cyan-300" />
        <span className="text-sm font-black text-white">How it was for you</span>
        <EffortBadge effort={effort.effort} label={effort.effort_label} />
        <span className="rounded-lg border border-white/10 px-2 py-0.5 text-[11px] font-bold text-gray-300">{effort.type_label}</span>
      </div>
      <p className="text-[13px] text-gray-200">{effort.verdict}</p>
      {effort.reasons.length > 0 && (
        <ul className="space-y-1">
          {effort.reasons.map((r, i) => (
            <li key={i} className="text-[12px] text-gray-400 flex gap-2">
              <span className="text-gray-600">•</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      )}
      {effort.performance && (
        <div className="rounded-xl bg-[#0A0C10] border border-white/5 p-3 space-y-1">
          <span className={`text-[12px] font-bold ${PERF_STYLE[effort.performance.level]}`}>
            Performance: {effort.performance.label}
          </span>
          {effort.performance.notes.map((n, i) => (
            <p key={i} className="text-[12px] text-gray-400">
              {n}
            </p>
          ))}
        </div>
      )}
      {effort.gym_impact && <GymImpactLine impact={effort.gym_impact} />}
      {effort.data_source === "basic" && (
        <p className="text-[10px] text-gray-500">Few runs in your history yet: the analysis gets more personal as you log more.</p>
      )}
    </div>
  );
}

function fmtDay(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" });
}

/** Last runs with their verdict, for the Run plan page. */
export function RecentRunsEffort({ runs, impact }: { runs: RecentRunEffort[]; impact: GymImpact | null }) {
  if (!runs.length) return null;
  return (
    <div className="bg-[#12151D] rounded-3xl border border-white/5 p-3 sm:p-4 space-y-3">
      <span className="text-sm font-black text-white flex items-center gap-2">
        <ActivityIcon className="w-4 h-4 text-cyan-300" /> Your last runs
      </span>
      {impact && <GymImpactLine impact={impact} />}
      <div className="space-y-2">
        {runs.map((r) => (
          <Link
            key={r.activity_id}
            href={`/activities/${r.activity_id}`}
            className="block rounded-2xl bg-[#0A0C10] border border-white/5 hover:border-white/15 p-3 transition-colors"
          >
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-[11px] font-bold text-gray-400">{fmtDay(r.date)}</span>
              <span className="text-xs font-bold text-white">{r.type_label}</span>
              {r.distance_km != null && <span className="text-[11px] text-cyan-300 font-mono">{r.distance_km} km</span>}
              <EffortBadge effort={r.effort} label={r.effort_label} />
              {r.performance && r.performance.level !== "usual" && (
                <span className={`text-[11px] font-bold ${PERF_STYLE[r.performance.level]}`}>
                  {r.performance.level === "above" ? "▲" : "▼"} {r.performance.label}
                </span>
              )}
            </div>
            <p className="text-[11px] text-gray-400 line-clamp-2">{r.reasons.slice(0, 2).join(" ")}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
