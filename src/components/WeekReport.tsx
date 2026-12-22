"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Dumbbell, Footprints, HeartPulse, Sparkles } from "lucide-react";
import { fetchWeekReport, fmtShortDate, fmtWeight, localISODate, WeekReport } from "@/lib/api";
import { Badge, cx, ErrorState, Ring, SectionHeader, Skeleton } from "@/components/ui";

const MODE_LABEL: Record<string, string> = {
  build: "A little more",
  hold: "Same as now",
  deload: "Lighter week",
  return: "Coming back",
  start: "Gentle start",
};
const EFFORT = { easy: "text-emerald-300", moderate: "text-amber-300", hard: "text-rose-300" } as const;

function change(now: number, before: number): string | null {
  if (!before || !now) return null;
  const pct = Math.round(((now - before) / before) * 100);
  return `${pct > 0 ? "+" : ""}${pct}%`;
}

function Rings({ r, size = 92 }: { r: WeekReport; size?: number }) {
  return (
    <>
      <Ring value={r.gym.done} total={r.gym.planned} tone="orange" size={size} label={`${r.gym.done} of ${r.gym.planned} gym sessions`}>
        <span className="figure text-xl">
          {r.gym.done}
          <span className="text-sm text-gray-400">/{r.gym.planned}</span>
        </span>
        <span className="mt-0.5 text-[11px] font-medium text-gray-400">gym</span>
      </Ring>
      <Ring value={r.running.km} total={r.running.planned_km || r.running.km || 1} tone="sky" size={size} label={`${r.running.km} of ${r.running.planned_km} km`}>
        <span className="figure text-xl">{r.running.km.toFixed(1)}</span>
        <span className="mt-0.5 text-[11px] font-medium text-gray-400">{r.running.planned_km ? `of ${r.running.planned_km.toFixed(1)} km` : "km"}</span>
      </Ring>
    </>
  );
}

/** Small version for the Today screen. */
export function WeekReportMini() {
  const [r, setR] = useState<WeekReport | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetchWeekReport(localISODate()).then(setR).catch(() => setFailed(true));
  }, []);
  if (failed) return null;
  if (!r) return <Skeleton className="h-40" />;
  const ups = r.progress.filter((p) => p.up).length;
  return (
    <Link href="/week" className="card group block p-4 transition-colors hover:border-line-strong">
      <div className="flex items-center justify-between">
        <h2 className="section-title">Weekly summary</h2>
        <ChevronRight className="h-4 w-4 text-gray-500 transition-transform group-hover:translate-x-0.5" />
      </div>
      <div className="mt-3 flex items-center gap-4">
        <Rings r={r} size={86} />
        <p className="min-w-0 flex-1 text-sm leading-snug text-gray-300">
          {ups > 0 ? (
            <>
              <strong className="font-semibold text-emerald-300">
                {ups} {ups === 1 ? "exercise" : "exercises"}
              </strong>{" "}
              went up
            </>
          ) : (
            "See what went up and what changes next"
          )}
        </p>
      </div>
    </Link>
  );
}

function Recovery({ r }: { r: WeekReport }) {
  const rows = [
    { key: "sleep_hours" as const, label: "Sleep", unit: "h", better: 1 },
    { key: "hrv" as const, label: "HRV", unit: "ms", better: 1 },
    { key: "resting_hr" as const, label: "Resting HR", unit: "bpm", better: -1 },
  ];
  if (rows.every((x) => r.recovery.now[x.key] === null)) {
    return <p className="mt-3 text-sm text-gray-400">Not enough nights recorded this week yet.</p>;
  }
  return (
    <dl className="mt-3 grid grid-cols-3 gap-3">
      {rows.map((x) => {
        const now = r.recovery.now[x.key];
        const before = r.recovery.before[x.key];
        const diff = now !== null && before !== null ? Math.round((now - before) * 10) / 10 : null;
        return (
          <div key={x.key}>
            <dt className="text-xs text-gray-400">{x.label}</dt>
            <dd className="figure mt-1.5 text-2xl">
              {now ?? "—"}
              {now !== null && <span className="ml-1 text-xs font-medium tracking-normal text-gray-400">{x.unit}</span>}
            </dd>
            {diff !== null && (
              <dd className={cx("tabular mt-1 text-xs", diff === 0 ? "text-gray-400" : diff * x.better > 0 ? "text-emerald-300" : "text-amber-300")}>
                {diff === 0 ? "same" : `${diff > 0 ? "+" : ""}${diff}`} vs last week
              </dd>
            )}
          </div>
        );
      })}
    </dl>
  );
}

/** Full summary, with arrows to look at earlier weeks. */
export function WeekReportFull() {
  const [day, setDay] = useState<string>(() => localISODate());
  const [r, setR] = useState<WeekReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    fetchWeekReport(day)
      .then((d) => alive && setR(d))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [day, retry]);

  const shift = (days: number) => {
    const d = new Date(`${r?.week_start ?? day}T12:00:00`);
    d.setDate(d.getDate() + days);
    setDay(localISODate(d));
  };

  if (error) return <ErrorState message={error} onRetry={() => setRetry((n) => n + 1)} />;
  if (!r) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-52" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const volume = change(r.gym.volume_lb, r.gym.volume_prev_lb);
  const km = change(r.running.km, r.running.km_prev);
  const ups = r.progress.filter((p) => p.up);
  const downs = r.progress.filter((p) => !p.up);
  const versus = r.is_current ? "vs the same days last week" : "vs the week before";
  const line = (p: WeekReport["progress"][number]) =>
    p.weight_change ? `${p.weight_change > 0 ? "+" : ""}${fmtWeight(p.weight_change)} lb` : `${p.reps_change > 0 ? "+" : ""}${p.reps_change} reps`;

  return (
    <div className={cx("space-y-5 transition-opacity", loading && "opacity-50")}>
      <section className="hero hero-gym p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <button onClick={() => shift(-7)} className="icon-btn" aria-label="Previous week">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <p className="text-sm font-semibold text-white">
            {fmtShortDate(r.week_start)} – {fmtShortDate(r.week_end)}
            {r.is_current && <span className="ml-2 font-normal text-gray-300">so far</span>}
          </p>
          <button onClick={() => shift(7)} disabled={r.is_current} className="icon-btn" aria-label="Next week">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
          <div className="flex gap-5">
            <Rings r={r} size={116} />
          </div>
          <dl className="grid w-full flex-1 grid-cols-2 gap-4">
            <div>
              <dt className="text-xs text-gray-300">Weight moved</dt>
              <dd className="figure mt-1.5 text-3xl">
                {r.gym.volume_lb.toLocaleString("en-US")}
                <span className="ml-1 text-sm font-medium tracking-normal text-gray-400">lb</span>
              </dd>
              {volume && <dd className="mt-1 text-xs text-gray-300">{volume} {versus}</dd>}
            </div>
            <div>
              <dt className="text-xs text-gray-300">Distance</dt>
              <dd className="figure mt-1.5 text-3xl">
                {r.running.km.toFixed(1)}
                <span className="ml-1 text-sm font-medium tracking-normal text-gray-400">km</span>
              </dd>
              <dd className="mt-1 text-xs text-gray-300">{km ? `${km} ${versus}` : `${r.running.km_prev.toFixed(1)} km ${r.is_current ? "in the same days last week" : "the week before"}`}</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <section className="card p-4 sm:p-5">
          <SectionHeader title="Planned and done" icon={<Check className="h-4 w-4 text-emerald-300" />} />
          <ul className="mt-3 divide-y divide-line text-sm">
            {r.gym.sessions.map((s) => (
              <li key={s.key} className="flex items-center gap-3 py-2.5">
                <Dumbbell className="h-4 w-4 shrink-0 text-orange-300" />
                <span className="flex-1 text-gray-100">{s.label}</span>
                {s.done ? <Badge tone="emerald">Done</Badge> : r.is_current ? <Badge>Pending</Badge> : <Badge tone="amber">Not done</Badge>}
              </li>
            ))}
            {r.running.days.map((d) => (
              <li key={d.date} className="flex items-center gap-3 py-2.5">
                <Footprints className="h-4 w-4 shrink-0 text-sky-300" />
                <span className="min-w-0 flex-1 text-gray-100">
                  {new Date(`${d.date}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" })}
                  <span className="tabular ml-2 text-gray-400">
                    {d.km > 0 ? `${d.km.toFixed(1)}${d.planned_km ? ` of ${d.planned_km.toFixed(1)}` : ""} km` : d.planned_km ? `${d.planned_km.toFixed(1)} km` : ""}
                  </span>
                </span>
                {d.effort ? (
                  <span className={cx("text-xs font-semibold capitalize", EFFORT[d.effort])}>{d.effort}</span>
                ) : (
                  <Badge tone={d.state === "missed" ? "amber" : d.state === "sick" ? "rose" : "neutral"}>
                    {d.state === "missed" ? "Not done" : d.state === "sick" ? "Sick" : d.state === "to_do" ? "Pending" : "Done"}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-5">
          <section className="card p-4 sm:p-5">
            <SectionHeader title="What went up" icon={<ArrowUpRight className="h-4 w-4 text-emerald-300" />} hint="Against the previous time you did each exercise" />
            {ups.length === 0 && <p className="mt-3 text-sm text-gray-400">Nothing went up {r.is_current ? "yet this week" : "this week"}.</p>}
            <ul className="mt-2 divide-y divide-line text-sm">
              {ups.map((p) => (
                <li key={p.exercise_id} className="flex items-center gap-3 py-2.5">
                  <Link href={`/exercises/${p.exercise_id}`} className="min-w-0 flex-1 truncate text-gray-100 hover:text-orange-300">
                    {p.name}
                  </Link>
                  <span className="tabular text-xs text-gray-400">
                    {p.weight > 0 ? `${fmtWeight(p.weight)} lb` : "BW"} × {p.reps.join("-")}
                  </span>
                  <span className="tabular w-16 text-right font-semibold text-emerald-300">{line(p)}</span>
                </li>
              ))}
            </ul>
            {downs.length > 0 && (
              <details className="mt-3 border-t border-line pt-3 text-sm">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 text-gray-400 hover:text-gray-200">
                  <ArrowDownRight className="h-4 w-4" /> {downs.length} with less than last time
                </summary>
                <ul className="mt-2 space-y-2">
                  {downs.map((p) => (
                    <li key={p.exercise_id} className="flex items-center gap-3">
                      <span className="min-w-0 flex-1 truncate text-gray-300">{p.name}</span>
                      <span className="tabular text-gray-400">{line(p)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>

          <section className="card p-4 sm:p-5">
            <SectionHeader title="Recovery" icon={<HeartPulse className="h-4 w-4 text-rose-300" />} />
            <Recovery r={r} />
            {Object.keys(r.status_days).length > 0 && (
              <p className="mt-3 border-t border-line pt-3 text-sm text-gray-300">
                {Object.entries(r.status_days)
                  .map(([d, s]) => `${new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" })}: ${s}`)
                  .join(" · ")}
              </p>
            )}
          </section>
        </div>
      </div>

      {r.next && (
        <section className="hero hero-run p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="section-title flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-sky-300" /> Your next 7 days of running
            </h2>
            <Badge tone="sky">{MODE_LABEL[r.next.mode] ?? r.next.mode}</Badge>
          </div>
          <p className="figure mt-4 text-4xl">
            {r.next.week_km.toFixed(1)}
            <span className="ml-1.5 text-base font-medium tracking-normal text-gray-300">km</span>
          </p>
          <p className="tabular mt-2 text-sm text-gray-200">
            {r.next.runs.map((x) => `${new Date(`${x.date}T12:00:00`).toLocaleDateString("en-US", { weekday: "short" })} ${x.km.toFixed(1)}`).join("  ·  ")}
          </p>
          <ul className="mt-3 space-y-1 text-sm text-gray-300">
            {r.next.reasons.map((x, i) => (
              <li key={i}>• {x}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
