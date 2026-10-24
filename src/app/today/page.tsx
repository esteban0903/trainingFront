"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  Loader2,
  PartyPopper,
  Sparkles,
  ArrowUpRight,
  RotateCcw,
  CalendarDays,
  Footprints,
  Watch,
} from "lucide-react";
import {
  fetchTodayPlan,
  fetchWorkoutPushes,
  pushWorkoutToGarmin,
  TodayPlanResponse,
  PlanExercise,
  LoadContext,
  WeekPlanDay,
  WorkoutPushLog,
  WorkoutPushResult,
  BACKEND_URL,
  assetUrl,
  fmtShortDate,
  fmtWeight,
  localISODate,
} from "@/lib/api";
import { useOwner } from "@/lib/owner";

function TodayContent() {
  const searchParams = useSearchParams();
  const [split, setSplit] = useState<string | undefined>(searchParams.get("split") || undefined);
  const [data, setData] = useState<TodayPlanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (s?: string) => {
    try {
      setLoading(true);
      setError(null);
      setData(await fetchTodayPlan(s, localISODate()));
    } catch (e) {
      console.error(e);
      setError("Couldn't load today's plan. Check the backend connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(split);
  }, [split, load]);

  const choose = (key: string) => {
    setSplit(key);
    const url = new URL(window.location.href);
    url.searchParams.set("split", key);
    window.history.replaceState(null, "", url.toString());
  };

  const todayLabel = new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

  if (error) {
    return (
      <div className="p-8 text-center bg-[#12151D] rounded-3xl border border-white/10 space-y-3 max-w-xl mx-auto">
        <p className="text-rose-300 text-sm">{error}</p>
        <button onClick={() => load(split)} className="px-4 py-2 rounded-xl bg-white/10 text-sm font-bold">
          Retry
        </button>
      </div>
    );
  }

  const plan = data?.plan;
  const main = plan?.exercises.filter((e) => !e.skipped_last_time) || [];
  const extra = plan?.exercises.filter((e) => e.skipped_last_time) || [];
  const selected = data?.splits.find((s) => s.key === data.selected_split);
  const allDone = data && data.pending.length === 0;

  return (
    <div className="space-y-5 max-w-3xl mx-auto animate-fadeIn">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-orange-400 tracking-wider uppercase mb-1">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Today&apos;s training</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">{todayLabel}</h1>
        {data && (
          <p className="text-xs text-gray-400 mt-1">
            Gym week: <strong className="text-white">{data.done_count}/{data.total_splits}</strong> done ·{" "}
            {data.days_left_in_week} {data.days_left_in_week === 1 ? "day" : "days"} left this week
          </p>
        )}
      </div>

      {/* Week rotation */}
      <div className="bg-[#12151D] rounded-3xl border border-white/5 p-3 sm:p-4">
        <span className="text-[11px] font-bold text-gray-400 block mb-2 px-1">What are you training today?</span>
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {(data?.splits || []).map((s) => {
            const isSel = data?.selected_split === s.key;
            return (
              <button
                key={s.key}
                onClick={() => choose(s.key)}
                className={`relative rounded-2xl border px-1 py-2.5 flex flex-col items-center gap-0.5 transition-all active:scale-95 ${
                  isSel
                    ? "bg-orange-500/20 border-orange-400/70 shadow-lg shadow-orange-500/10"
                    : s.done_this_week
                    ? "bg-emerald-500/[0.07] border-emerald-500/25"
                    : "bg-[#0A0C10] border-white/10"
                }`}
              >
                <span className="text-xl leading-none">{s.emoji}</span>
                <span className={`text-[11px] font-bold ${isSel ? "text-white" : "text-gray-300"}`}>{s.short}</span>
                <span className="text-[9px] leading-none h-3">
                  {s.done_this_week ? (
                    <span className="text-emerald-400 font-bold">✓ {fmtShortDate(s.done_on).split(" ")[1]}</span>
                  ) : s.is_suggested ? (
                    <span className="text-orange-300 font-bold">next</span>
                  ) : (
                    <span className="text-gray-600">—</span>
                  )}
                </span>
              </button>
            );
          })}
          {!data &&
            [...Array(5)].map((_, i) => <div key={i} className="h-[74px] rounded-2xl bg-white/5 animate-pulse" />)}
        </div>
      </div>

      {data?.week && <WeekStrip days={data.week} unscheduled={data.unscheduled || []} />}

      {/* Status banners */}
      {data && data.trained_today.length > 0 && (
        <Link
          href={`/activities/${data.trained_today[0].id}`}
          className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm text-emerald-100 flex-1">
            Already trained today: <strong>{data.trained_today.map((t) => t.name).join(", ")}</strong>
          </span>
          <ChevronRight className="w-4 h-4 text-emerald-300" />
        </Link>
      )}
      {allDone && (
        <div className="flex items-center gap-3 rounded-2xl border border-yellow-500/30 bg-yellow-500/10 px-4 py-3">
          <PartyPopper className="w-5 h-5 text-yellow-300 shrink-0" />
          <span className="text-sm text-yellow-100">
            All {data!.total_splits} gym days done this week. Rest, run or pick any day above to repeat it.
          </span>
        </div>
      )}

      {/* Plan */}
      {loading && !data ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-36 bg-[#12151D] rounded-3xl animate-pulse border border-white/5" />
          ))}
        </div>
      ) : plan ? (
        <div className={`space-y-3 transition-opacity ${loading ? "opacity-50" : ""}`}>
          <div className="flex items-end justify-between gap-3 px-1">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                <span>{plan.emoji}</span>
                <span className="truncate">{plan.label}</span>
                {loading && <Loader2 className="w-4 h-4 animate-spin text-gray-400" />}
              </h2>
              {plan.reference_session ? (
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Based on your last {selected?.short.toLowerCase() || "session"} day:{" "}
                  <Link href={`/activities/${plan.reference_session.activity_id}`} className="text-orange-300 font-semibold">
                    {fmtShortDate(plan.reference_session.date)}
                  </Link>{" "}
                  ({plan.reference_session.days_ago} days ago)
                  {plan.reference_session.is_this_week && " · already done this week"}
                </p>
              ) : (
                <p className="text-[11px] text-gray-400 mt-0.5">No previous session for this day yet.</p>
              )}
            </div>
            {selected && !selected.is_suggested && data?.suggested_split && (
              <button
                onClick={() => choose(data.suggested_split!)}
                className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-gray-400 hover:text-white"
              >
                <RotateCcw className="w-3.5 h-3.5" /> suggested
              </button>
            )}
          </div>

          {plan.load_context && plan.load_context.notes.length > 0 && <LoadBanner ctx={plan.load_context} />}

          {plan.exercises.length > 0 && <GarminPush split={plan.split} label={plan.label} forTomorrow={(data?.trained_today.length || 0) > 0} />}

          {/* Legend */}
          {main.length > 0 && (
            <div className="flex items-center gap-3 text-[10px] text-gray-500 px-1">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-gray-500" /> last time
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-orange-400" /> this week
              </span>
            </div>
          )}

          {main.map((ex) => (
            <ExerciseTarget key={ex.exercise_id} ex={ex} />
          ))}

          {extra.length > 0 && (
            <div className="pt-2 space-y-2">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider px-1 block">
                Also in this routine · not done last time
              </span>
              {extra.map((ex) => (
                <ExerciseTarget key={ex.exercise_id} ex={ex} compact />
              ))}
            </div>
          )}

          {plan.exercises.length === 0 && (
            <div className="p-8 text-center bg-[#12151D] rounded-3xl border border-white/5 text-sm text-gray-400">
              No exercises logged for this day yet. Train it once and next week you&apos;ll see targets here.
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function ExerciseTarget({ ex, compact = false }: { ex: PlanExercise; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const sug = ex.suggestion;
  const last = ex.last;
  const up = sug.action === "INCREASE_WEIGHT";
  const retry = sug.action === "RETRY_WEIGHT";
  const down = sug.action === "DELOAD";
  const adj = sug.running_adjustment;
  const hist = sug.history;
  const repsLine = last.sets.length ? last.sets.map((s) => s.reps).join(" · ") : "—";
  const lighter = last.sets.some((s) => s.weight < last.weight);

  return (
    <div className={`bg-[#12151D] rounded-3xl border border-white/5 ${compact ? "p-3 opacity-80" : "p-3.5 sm:p-4"}`}>
      <div className="flex items-center gap-3">
        <Thumb url={ex.image_url} name={ex.name} />
        <div className="min-w-0 flex-1">
          <Link href={`/exercises/${ex.exercise_id}`} className="text-sm sm:text-base font-black text-white leading-tight hover:text-orange-300 inline-flex items-center gap-1">
            <span className="truncate">{ex.name}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-gray-600 shrink-0" />
          </Link>
          <span className="block text-[10px] text-gray-500">{ex.muscle_group} · last on {fmtShortDate(last.date)}</span>
        </div>
        <span
          className={`shrink-0 text-[11px] font-black px-2 py-1 rounded-lg border ${
            up
              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
              : retry
              ? "bg-sky-500/15 border-sky-500/40 text-sky-300"
              : down
              ? "bg-violet-500/15 border-violet-500/40 text-violet-300"
              : sug.action === "HOLD"
              ? "bg-white/5 border-white/10 text-gray-300"
              : "bg-orange-500/10 border-orange-500/30 text-orange-300"
          }`}
        >
          {up ? `⬆ +${sug.increment ?? 5} lb` : retry ? "↺ retry" : down ? "⬇ lighter" : sug.action === "HOLD" ? "hold" : "+1 rep"}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-[#0A0C10] border border-white/5 px-3 py-2">
          <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500 block">Last time</span>
          <span className="text-lg font-black text-gray-200 leading-tight">
            {last.weight > 0 ? `${fmtWeight(last.weight)} lb` : "Bodyweight"}
          </span>
          <span className="block text-[11px] font-mono text-gray-400 truncate">
            {repsLine}
            {lighter ? " *" : ""}
          </span>
        </div>
        <div className="rounded-2xl bg-orange-500/10 border border-orange-500/30 px-3 py-2">
          <span className="text-[9px] font-bold uppercase tracking-wider text-orange-300 block">This week</span>
          <span className="text-lg font-black text-white leading-tight">
            {sug.suggested_weight > 0 ? `${fmtWeight(sug.suggested_weight)} lb` : "Bodyweight"}
          </span>
          <span className="block text-[11px] font-mono text-orange-200 truncate">
            {sug.suggested_sets} × {sug.suggested_reps} reps
          </span>
        </div>
      </div>

      {adj?.changed && adj.original && (
        <div className="mt-2 flex items-center gap-1.5 text-[10px] text-sky-200 bg-sky-500/10 border border-sky-500/20 rounded-xl px-2.5 py-1.5">
          <Footprints className="w-3.5 h-3.5 shrink-0" />
          <span>
            Adjusted for running (was {adj.original.weight > 0 ? `${fmtWeight(adj.original.weight)} lb` : "BW"} × {adj.original.reps})
          </span>
        </div>
      )}

      <button onClick={() => setOpen((v) => !v)} className="mt-2 text-[10px] font-semibold text-gray-500 hover:text-gray-300">
        {open ? "Hide why" : "Why?"}
      </button>
      {open && (
        <ul className="mt-1 space-y-0.5 text-[11px] text-gray-400">
          {sug.reasons.map((r, i) => (
            <li key={i}>• {r}</li>
          ))}
          {hist && hist.sessions > 1 && (
            <li className="text-gray-500">
              Last {hist.sessions} sessions (since {fmtShortDate(hist.since)})
              {hist.best_weight ? ` · best ${fmtWeight(hist.best_weight)} lb on ${fmtShortDate(hist.best_date)}` : ""}
              {hist.e1rm_change_pct !== null ? ` · strength ${hist.e1rm_change_pct >= 0 ? "+" : ""}${hist.e1rm_change_pct}%` : ""}
            </li>
          )}
          {lighter && <li className="text-gray-500">* some sets were done with less weight</li>}
          {last.warmup_sets > 0 && <li className="text-gray-500">{last.warmup_sets} warm-up sets not counted</li>}
        </ul>
      )}
    </div>
  );
}

const LOAD_STYLE: Record<string, string> = {
  fresh: "border-emerald-500/30 bg-emerald-500/10 text-emerald-100",
  caution: "border-yellow-500/30 bg-yellow-500/10 text-yellow-100",
  fatigued: "border-orange-500/30 bg-orange-500/10 text-orange-100",
  heavy: "border-rose-500/30 bg-rose-500/10 text-rose-100",
};

function LoadBanner({ ctx }: { ctx: LoadContext }) {
  return (
    <div className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${LOAD_STYLE[ctx.level]}`}>
      <Footprints className="w-5 h-5 shrink-0 mt-0.5" />
      <div className="text-sm">
        <strong>{ctx.label}</strong>: {ctx.notes.join(", ")}.
        <span className="block text-[11px] opacity-80 mt-0.5">
          {ctx.level === "caution"
            ? "Loads as planned, leave 1-2 reps in reserve."
            : ctx.level === "fatigued"
            ? "No weight increases today: same loads as last time."
            : ctx.level === "heavy"
            ? "One step lighter on every exercise today."
            : ""}
        </span>
      </div>
    </div>
  );
}

function WeekStrip({ days, unscheduled }: { days: WeekPlanDay[]; unscheduled: string[] }) {
  return (
    <div className="bg-[#12151D] rounded-3xl border border-white/5 p-3 sm:p-4">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-[11px] font-bold text-gray-400 flex items-center gap-1.5">
          <CalendarDays className="w-3.5 h-3.5" /> This week · gym + runs
        </span>
        <Link href="/runs" className="text-[11px] font-bold text-orange-300 hover:text-orange-200">
          Plan runs →
        </Link>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => (
          <div
            key={d.date}
            className={`rounded-xl border px-0.5 py-1.5 flex flex-col items-center gap-0.5 min-w-0 ${
              d.is_today ? "border-orange-400/60 bg-orange-500/10" : "border-white/5 bg-[#0A0C10]"
            } ${d.is_past && !d.is_today ? "opacity-60" : ""}`}
          >
            <span className="text-[9px] font-bold text-gray-500 uppercase">{d.weekday}</span>
            <span className="text-base leading-none h-5" title={d.gym ? `${d.gym.short} (${d.gym.status})` : "Rest"}>
              {d.gym ? d.gym.emoji : "·"}
            </span>
            <span className={`text-[9px] font-bold truncate max-w-full ${d.gym?.status === "done" ? "text-emerald-400" : "text-gray-300"}`}>
              {d.gym ? d.gym.short : "—"}
            </span>
            <span className="text-[10px] leading-none h-3" title={d.run ? `${d.run.label} (${d.run.source})` : ""}>
              {d.run ? d.run.emoji : ""}
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 px-1 text-[9px] text-gray-500">
        <span>🟢 easy</span>
        <span>🔴 intervals</span>
        <span>🟠 tempo</span>
        <span>🔵 long</span>
        <span>🏁 race</span>
        {unscheduled.length > 0 && <span className="text-yellow-400/80">No day left for: {unscheduled.join(", ")}</span>}
      </div>
    </div>
  );
}

function GarminPush({ split, label, forTomorrow }: { split: string; label: string; forTomorrow: boolean }) {
  const day = forTomorrow ? "tomorrow" : "today";
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<WorkoutPushResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<WorkoutPushLog | null>(null);
  const { owner } = useOwner();

  useEffect(() => {
    fetchWorkoutPushes(1)
      .then((rows) => setLast(rows[0] || null))
      .catch(() => setLast(null));
  }, [result]);

  const send = async () => {
    try {
      setSending(true);
      setError(null);
      setResult(await pushWorkoutToGarmin({ date: localISODate(forTomorrow ? new Date(Date.now() + 86400000) : new Date()), split }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send to Garmin");
    } finally {
      setSending(false);
    }
  };

  if (!owner) return null;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#12151D] px-4 py-3 flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <Watch className="w-5 h-5 text-orange-300 shrink-0" />
        <div className="flex-1 min-w-0 text-[11px] text-gray-400">
          {last ? (
            <span>
              Last sent: <strong className="text-gray-200">{last.workout_name}</strong> for {fmtShortDate(last.date)}{" "}
              <span className={last.status === "SUCCESS" ? "text-emerald-400" : "text-rose-400"}>
                {last.status === "SUCCESS" ? "✓" : last.status.toLowerCase()}
              </span>
            </span>
          ) : (
            <span>Tomorrow&apos;s session is sent automatically every evening.</span>
          )}
        </div>
        <button
          onClick={send}
          disabled={sending}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-60 text-black text-xs font-black px-3 py-2"
        >
          {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Watch className="w-3.5 h-3.5" />}
          Send for {day}
        </button>
      </div>
      {error && <p className="text-[11px] text-rose-300">{error}</p>}
      {result && (
        <p className={`text-[11px] ${result.status === "SUCCESS" ? "text-emerald-300" : "text-yellow-300"}`}>
          {result.status === "SUCCESS"
            ? `${label} sent: "${result.workout_name}" updated (${result.changes?.length || 0} exercises) and scheduled for ${day}. Sync your watch.`
            : result.message}
        </p>
      )}
    </div>
  );
}

function Thumb({ url, name }: { url: string | null; name: string }) {
  if (!url) {
    return (
      <div className="w-11 h-11 rounded-xl bg-orange-950/40 border border-orange-800/30 flex items-center justify-center text-orange-400 shrink-0">
        <Dumbbell className="w-5 h-5" />
      </div>
    );
  }
  return (
    <div className="w-11 h-11 rounded-xl bg-white/[0.04] border border-white/10 shrink-0 p-1 flex items-center justify-center">
      <img
        src={assetUrl(url)}
        alt={name}
        className="max-h-full max-w-full object-contain"
        loading="lazy"
        onError={(e) => {
          const t = e.currentTarget;
          if (BACKEND_URL && !t.src.startsWith(BACKEND_URL)) t.src = `${BACKEND_URL}${url}`;
        }}
      />
    </div>
  );
}

export default function TodayPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-400">Loading today&apos;s plan...</div>}>
      <TodayContent />
    </Suspense>
  );
}
