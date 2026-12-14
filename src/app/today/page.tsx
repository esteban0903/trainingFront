"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  Footprints,
  HeartPulse,
  PartyPopper,
  Pencil,
  RotateCcw,
  Watch, TriangleAlert,
} from "lucide-react";
import {
  fetchTodayPlan,
  saveDayPlan,
  fetchWorkoutPushes,
  pushWorkoutToGarmin,
  TodayPlanResponse,
  PlanExercise,
  PlanSplit,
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
import { InjuryCheckinCard } from "@/components/InjuryCheckin";
import { RunTargetsCard } from "@/components/RunTargets";
import { fetchInjuries, type Injury as ActiveInjury } from "@/lib/api";
import RoutineEditor, { EMPTY_ROUTINE, isEdited, toOverrides, type RoutineState } from "@/components/RoutineEditor";
import { Badge, ErrorState, Notice, PageHeader, SectionHeader, Segmented, Skeleton, Spinner, cx } from "@/components/ui";

/* Last plan seen on this device, per session choice; only used for the same day. */
const planKey = (split?: string) => `today-plan:${split || ""}`;

function readPlan(split: string | undefined, day: string): TodayPlanResponse | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(planKey(split)) || "null");
    return saved && saved.today === day ? saved : null;
  } catch {
    return null;
  }
}

function savePlan(split: string | undefined, plan: TodayPlanResponse) {
  try {
    window.localStorage.setItem(planKey(split), JSON.stringify(plan));
  } catch {}
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
function TodayContent() {
  const searchParams = useSearchParams();
  const [split, setSplit] = useState<string | undefined>(searchParams.get("split") || undefined);
  const [data, setData] = useState<TodayPlanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { owner: isOwner } = useOwner();
  const [editing, setEditing] = useState(false);
  const [routine, setRoutine] = useState<RoutineState>(EMPTY_ROUTINE);

  const wanted = useRef(0);
  const load = useCallback(async (s?: string) => {
    const request = ++wanted.current;
    const today = localISODate();
    // the last copy shows at once while the fresh plan (a few seconds) is on its way
    const saved = readPlan(s, today);
    if (saved) setData(saved);
    try {
      setLoading(true);
      setError(null);
      const fresh = await fetchTodayPlan(s, today);
      if (request !== wanted.current) return;
      setData(fresh);
      savePlan(s, fresh);
    } catch (e) {
      console.error(e);
      if (request === wanted.current && !saved) setError("Couldn't load today's plan. Check the backend connection.");
    } finally {
      if (request === wanted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(split);
  }, [split, load]);

  // injury check-ins that are due ("how is it going?") show up here too
  const [dueInjuries, setDueInjuries] = useState<ActiveInjury[]>([]);
  useEffect(() => {
    fetchInjuries()
      .then((d) => setDueInjuries(d.active.filter((i) => i.checkin_due)))
      .catch(() => setDueInjuries([]));
  }, []);

  // a different session starts again from its own plan
  useEffect(() => {
    setRoutine(EMPTY_ROUTINE);
    setEditing(false);
  }, [data?.plan?.split]);

  const choose = (key: string) => {
    setSplit(key);
    const url = new URL(window.location.href);
    url.searchParams.set("split", key);
    window.history.replaceState(null, "", url.toString());
  };

  const todayLabel = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  if (error) {
    return <ErrorState message={error} onRetry={() => load(split)} />;
  }

  const plan = data?.plan;
  const main = plan?.exercises.filter((e) => !e.skipped_last_time) || [];
  const extra = plan?.exercises.filter((e) => e.skipped_last_time) || [];
  const selected = data?.splits.find((s) => s.key === data.selected_split);
  const allDone = !!data && data.pending.length === 0;
  const trainedToday = (data?.trained_today.length || 0) > 0;

  return (
    <div className="animate-fadeIn space-y-6">
      <PageHeader
        eyebrow="Today"
        title={todayLabel}
        subtitle={
          data ? (
            <>
              Gym week: <strong className="font-semibold text-white">{data.done_count} of {data.total_splits}</strong> sessions done ·{" "}
              {data.days_left_in_week} {data.days_left_in_week === 1 ? "day" : "days"} left
            </>
          ) : undefined
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        {/* ---------------- Main column ---------------- */}
        <div className="min-w-0 space-y-5">
          {/* Session card: what to train + how to change it + send to watch */}
          <section className="card overflow-hidden">
            <div className="p-4 sm:p-5">
              {loading && !data ? (
                <div className="flex items-center gap-4">
                  <Skeleton className="h-14 w-14" />
                  <div className="space-y-2">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-6 w-44" />
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-orange-400/25 bg-orange-500/10 text-3xl">
                    {plan?.emoji || "🎉"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="eyebrow text-orange-300">
                      {data?.mode === "schedule" || data?.mode === "auto"
                        ? selected?.is_suggested || (!selected && plan?.split === data?.suggested_split)
                          ? "Today's session"
                          : data?.rest_day && !selected
                          ? "Rest day in your week"
                          : "Your choice"
                        : selected?.is_suggested
                        ? trainedToday
                          ? "Next in your rotation"
                          : "Up next in your rotation"
                        : "Your choice"}
                    </p>
                    <h2 className="mt-0.5 flex items-center gap-2 truncate text-2xl font-semibold tracking-tight text-white">
                      {plan?.label || "Rest day"}
                      {loading && <Spinner className="text-gray-400" />}
                    </h2>
                    {plan?.reference_session ? (
                      <p className="mt-0.5 text-sm text-gray-400">
                        Last time:{" "}
                        <Link href={`/activities/${plan.reference_session.activity_id}`} className="font-medium text-gray-200 underline-offset-2 hover:text-orange-300 hover:underline">
                          {fmtShortDate(plan.reference_session.date)}
                        </Link>{" "}
                        ({plan.reference_session.days_ago === 0 ? "today" : `${plan.reference_session.days_ago} days ago`})
                      </p>
                    ) : (
                      plan && <p className="mt-0.5 text-sm text-gray-400">No previous session of this day yet.</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Rotation selector */}
            <div className="border-t border-line bg-canvas/40 p-2.5 sm:p-4">
              <div className="mb-2 flex items-center justify-between gap-3 px-1">
                <span className="text-xs font-semibold text-gray-300">{data?.mode === "schedule" ? "Sessions" : "Rotation"}</span>
                {selected && !selected.is_suggested && data?.suggested_split && (
                  <button onClick={() => choose(data.suggested_split!)} className="inline-flex items-center gap-1 text-xs font-semibold text-orange-300 hover:text-orange-200">
                    <RotateCcw className="h-3.5 w-3.5" /> Back to suggested
                  </button>
                )}
              </div>
              <div className="grid grid-cols-5 gap-1 sm:gap-2" role="radiogroup" aria-label="Choose the session to train">
                {(data?.splits || []).map((s) => (
                  <SplitButton key={s.key} s={s} selected={data?.selected_split === s.key} onPick={() => choose(s.key)} />
                ))}
                {!data && [...Array(5)].map((_, i) => <Skeleton key={i} className="h-[72px]" />)}
              </div>
              <p className="mt-2.5 px-1 text-xs text-gray-400">
                The rotation moves forward one session per day. Pick any other session to train it instead — the rotation continues from there.
              </p>
            </div>

            {plan && plan.exercises.length > 0 && (
              <GarminPush split={plan.split} label={plan.label} defaultTomorrow={trainedToday} exercises={plan.exercises} routine={routine} />
            )}
          </section>

          {/* Status */}
          {data && trainedToday && (
            <Link
              href={`/activities/${data.trained_today[0].id}`}
              className="flex items-center gap-3 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 transition-colors hover:bg-emerald-500/15"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
              <span className="flex-1 text-sm text-emerald-100">
                Already trained today: <strong className="font-semibold">{data.trained_today.map((t) => t.name).join(", ")}</strong>
              </span>
              <ChevronRight className="h-4 w-4 text-emerald-300" />
            </Link>
          )}
          {allDone && (
            <Notice tone="amber" icon={<PartyPopper className="h-5 w-5" />}>
              All {data!.total_splits} gym sessions are done this week. Rest, run, or pick any session above to repeat it.
            </Notice>
          )}
          {dueInjuries.map((i) => (
            <InjuryCheckinCard
              key={i.id}
              injury={i}
              canEdit={isOwner}
              onDone={(d) => {
                setDueInjuries(d.active.filter((x) => x.checkin_due));
                load(split);
              }}
            />
          ))}
          {plan?.load_context?.injuries && plan.load_context.injuries.length > 0 && (
            <Link href="/injuries" className="block">
              <Notice tone="rose" icon={<HeartPulse className="h-5 w-5" />}>
                <strong className="font-semibold">Injury plan active</strong>:{" "}
                {plan.load_context.injuries.map((i) => `${i.label} (${i.phase_label.toLowerCase()})`).join(", ")}. Exercises that load it are skipped or lighter today.
                {plan.load_context.injuries.filter((i) => i.running).map((i) => (
                  <span key={i.id} className="mt-0.5 block text-xs text-gray-300">🏃 {i.running}</span>
                ))}
              </Notice>
            </Link>
          )}
          {data?.data_status?.stale && (
            <Notice tone="rose" icon={<TriangleAlert className="h-5 w-5" />}>
              <strong className="font-semibold">Loads may be out of date.</strong>{" "}
              {data.data_status.last_sync_failed ? "The last Garmin sync failed" : "Garmin has not synced for more than a day"}
              {data.data_status.last_ok
                ? ` (last good sync: ${new Date(data.data_status.last_ok).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}).`
                : "."}{" "}
              Your latest runs and recovery may be missing, and the workout on your watch may be old.
            </Notice>
          )}
          {plan?.rest_suggested && (
            <Notice tone="rose" icon={<PartyPopper className="h-5 w-5" />}>
              <strong className="font-semibold">Better rest today.</strong> Everything points to very high fatigue. If you train anyway,
              only the first exercises below, light; the rest are skipped (also on your watch).
            </Notice>
          )}
          {plan?.load_context && (plan.load_context.notes.length > 0 || plan.load_context.signals) && <LoadBanner ctx={plan.load_context} />}

          {/* Exercises */}
          {loading && !data ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-36" />
              ))}
            </div>
          ) : plan ? (
            <section className={cx("space-y-3 transition-opacity", loading && "opacity-50")}>
              <SectionHeader
                title="Exercises"
                hint={main.length > 0 ? `${main.length} exercises · targets are based on your last sessions` : undefined}
                action={
                  isOwner && plan.exercises.length > 0 ? (
                    <button onClick={() => setEditing((v) => !v)} className="btn-ghost">
                      <Pencil className="h-4 w-4" />
                      {editing ? "Done" : "Edit routine"}
                    </button>
                  ) : undefined
                }
              />

              {editing && isOwner ? (
                <div className="space-y-2">
                  <RoutineEditor split={plan!.split} plan={plan.exercises} value={routine} onChange={setRoutine} />
                  {isEdited(routine) && (
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-orange-200">Your changes are sent with &ldquo;Send&rdquo; below.</p>
                      <button onClick={() => setRoutine(EMPTY_ROUTINE)} className="text-xs font-semibold text-gray-400 underline">
                        Reset
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                main.map((ex) => <ExerciseTarget key={ex.exercise_id} ex={ex} />)
              )}

              {!editing && extra.length > 0 && (
                <div className="space-y-2 pt-2">
                  <p className="eyebrow px-1">Also in this routine · skipped last time</p>
                  {extra.map((ex) => (
                    <ExerciseTarget key={ex.exercise_id} ex={ex} compact />
                  ))}
                </div>
              )}

              {plan.exercises.length === 0 && (
                <div className="card p-8 text-center text-sm text-gray-400">
                  No exercises logged for this session yet. Train it once and the targets will appear here.
                </div>
              )}
            </section>
          ) : null}
        </div>

        {/* ---------------- Side column ---------------- */}
        <aside className="space-y-5 lg:sticky lg:top-20">
          <RunTargetsCard days={3} compact />
          {data?.week ? <WeekStrip days={data.week} unscheduled={data.unscheduled || []} onChanged={() => load(split)} /> : <Skeleton className="h-44" />}
        </aside>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Rotation button                                                     */
/* ------------------------------------------------------------------ */
function SplitButton({ s, selected, onPick }: { s: PlanSplit; selected: boolean; onPick: () => void }) {
  let caption: React.ReactNode;
  if (s.done_this_week) {
    caption = (
      <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-400">
        <Check className="h-3 w-3" /> Done
      </span>
    );
  } else if (s.is_suggested) {
    caption = <span className="font-semibold text-orange-300">Next</span>;
  } else if (s.last_session_date) {
    caption = <span className="text-gray-400">{fmtShortDate(s.last_session_date)}</span>;
  } else {
    caption = <span className="text-gray-500">New</span>;
  }

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onPick}
      className={cx(
        "flex min-w-0 flex-col items-center gap-0.5 rounded-xl border px-0.5 py-2.5 transition-all active:scale-95",
        selected
          ? "border-orange-400/70 bg-orange-500/15 ring-1 ring-orange-400/40"
          : s.done_this_week
          ? "border-emerald-400/20 bg-emerald-500/[0.06] hover:border-emerald-400/40"
          : "border-line bg-surface hover:border-line-strong hover:bg-surface-2"
      )}
    >
      <span className="text-xl leading-none">{s.emoji}</span>
      <span className={cx("max-w-full truncate text-[11px] font-semibold tracking-tight sm:text-xs", selected ? "text-white" : "text-gray-200")}>{s.short}</span>
      <span className="text-xs leading-tight">{caption}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Exercise target                                                     */
/* ------------------------------------------------------------------ */
function ExerciseTarget({ ex, compact = false }: { ex: PlanExercise; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const sug = ex.suggestion;
  const last = ex.last;
  const adj = sug.running_adjustment;
  const hist = sug.history;
  const repsLine = last.sets.length ? last.sets.map((s) => s.reps).join(" · ") : "—";
  const lighter = last.sets.some((s) => s.weight < last.weight);

  const injury = sug.injury_adjustment;
  const action =
    sug.action === "SKIP"
      ? { tone: "rose" as const, text: sug.fatigue_skip ? "Skip (tired)" : "Skip (injury)" }
      : injury
      ? { tone: "rose" as const, text: `Injury ~${Math.round((injury.factor ?? 1) * 100)}%` }
      : sug.action === "INCREASE_WEIGHT"
      ? { tone: "emerald" as const, text: `+${sug.increment ?? 5} lb` }
      : sug.action === "RETRY_WEIGHT"
      ? { tone: "sky" as const, text: "Retry weight" }
      : sug.action === "DELOAD"
      ? { tone: "violet" as const, text: "Lighter" }
      : sug.action === "HOLD"
      ? { tone: "neutral" as const, text: "Hold" }
      : { tone: "orange" as const, text: "+1 rep" };

  return (
    <article className={cx("card", compact ? "p-3 opacity-80" : "p-3.5 sm:p-4")}>
      <div className="flex items-start gap-3">
        <Thumb url={ex.image_url} name={ex.name} />
        <div className="min-w-0 flex-1">
          <Link href={`/exercises/${ex.exercise_id}`} className="group inline-flex max-w-full items-center gap-1 font-semibold leading-snug text-white hover:text-orange-300">
            <span className="truncate">{ex.name}</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-gray-500 group-hover:text-orange-300" />
          </Link>
          <p className="text-xs text-gray-400">
            {ex.muscle_group} · last done {fmtShortDate(last.date)}
          </p>
        </div>
        <Badge tone={action.tone}>{action.text}</Badge>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="well px-3 py-2">
          <span className="eyebrow block">Last time</span>
          <span className="tabular mt-0.5 block text-lg font-semibold leading-tight text-gray-100">
            {last.weight > 0 ? `${fmtWeight(last.weight)} lb` : "Bodyweight"}
          </span>
          <span className="tabular block truncate text-xs text-gray-400">
            {repsLine}
            {lighter ? " *" : ""}
          </span>
        </div>
        <div className="rounded-xl border border-orange-400/30 bg-orange-500/10 px-3 py-2">
          <span className="eyebrow block text-orange-300">Target today</span>
          <span className="tabular mt-0.5 block text-lg font-semibold leading-tight text-white">
            {sug.action === "SKIP" ? "Skip today" : sug.suggested_weight > 0 ? `${fmtWeight(sug.suggested_weight)} lb` : "Bodyweight"}
          </span>
          <span className="tabular block truncate text-xs text-orange-200">
            {sug.action === "SKIP"
              ? sug.fatigue_skip
                ? "Very tired: shorter session"
                : `Injury: ${injury?.label ?? "rest the area"}`
              : sug.set_plan && sug.set_plan.length
              ? `${sug.set_plan.map((x) => x.reps).join("-")} reps`
              : `${sug.suggested_sets} × ${sug.suggested_reps} reps`}
          </span>
          {sug.set_plan && sug.set_plan.some((x) => x.weight !== sug.set_plan![0].weight) && (
            <span className="tabular block truncate text-[11px] text-orange-200/80">
              last {sug.set_plan.filter((x) => x.weight !== sug.set_plan![0].weight).map((x) => `${fmtWeight(x.weight)}×${x.reps}`).join(", ")}
            </span>
          )}
        </div>
      </div>

      {adj?.changed && adj.original && (
        <p className="mt-2 flex items-center gap-1.5 rounded-lg border border-sky-400/20 bg-sky-500/10 px-2.5 py-1.5 text-xs text-sky-200">
          <Footprints className="h-3.5 w-3.5 shrink-0" />
          Adjusted for running (was {adj.original.weight > 0 ? `${fmtWeight(adj.original.weight)} lb` : "BW"} × {adj.original.reps})
        </p>
      )}

      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="mt-2 text-xs font-semibold text-gray-400 hover:text-gray-200">
        {open ? "Hide details" : "Why this target?"}
      </button>
      {open && (
        <ul className="mt-1.5 space-y-1 text-xs text-gray-400">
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
          {hist?.all_time && hist.all_time.sessions > 1 && (
            <li className="text-gray-500">
              All time ({hist.all_time.sessions} sessions since {fmtShortDate(hist.all_time.first_date)}): max{" "}
              {fmtWeight(hist.all_time.max_weight)} lb × {hist.all_time.max_weight_reps} ({fmtShortDate(hist.all_time.max_weight_date)})
              {" · "}min {fmtWeight(hist.all_time.min_weight)} lb
            </li>
          )}
          {lighter && <li className="text-gray-500">* some sets were done with less weight</li>}
          {last.warmup_sets > 0 && <li className="text-gray-500">{last.warmup_sets} warm-up sets not counted</li>}
        </ul>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Running load banner                                                 */
/* ------------------------------------------------------------------ */
const LOAD_TONE = { fresh: "emerald", caution: "amber", fatigued: "orange", heavy: "rose" } as const;

function LoadBanner({ ctx }: { ctx: LoadContext }) {
  return (
    <Notice tone={LOAD_TONE[ctx.level]} icon={<Footprints className="h-5 w-5" />}>
      <strong className="font-semibold">{ctx.label}</strong>
      {ctx.notes.length ? `: ${ctx.notes.join(", ")}.` : " — no fatigue signals today: normal progression."}
      <span className="mt-0.5 block text-xs text-gray-300">
        {ctx.level === "caution"
          ? "Loads as planned, leave 1-2 reps in reserve."
          : ctx.level === "fatigued"
          ? "No weight increases today: hold your working weights."
          : ctx.level === "heavy"
          ? "One lighter day: one step down and one set less. Your working weights don't change."
          : ""}
      </span>
      {ctx.signals && (
        <span className="mt-0.5 block text-[11px] text-gray-400">
          {ctx.signals.missing_watch_data
            ? "No recovery data from the watch for today (sync to include sleep, HRV, Body Battery)."
            : `Watch data used${ctx.signals.watch_day ? ` (${ctx.signals.watch_day})` : ""}: ${ctx.signals.watch_data.join(", ")}.`}
        </span>
      )}
    </Notice>
  );
}

/* ------------------------------------------------------------------ */
/* Week overview                                                       */
/* ------------------------------------------------------------------ */
const DAY_SPLITS = [
  { key: "chest", label: "Chest", emoji: "💪" },
  { key: "back", label: "Back", emoji: "🧗" },
  { key: "legs", label: "Legs", emoji: "🦵" },
  { key: "glutes", label: "Glutes", emoji: "🍑" },
  { key: "shoulders", label: "Shoulders", emoji: "🏋️" },
  { key: "extra", label: "Refuerzo", emoji: "➕" },
];

/** Change what one day of this week holds: one session, two combined (chest + back), rest, or the usual. */
function DayEditor({ day, onSaved }: { day: WeekPlanDay; onSaved: () => void }) {
  const current = day.override ?? (day.gym ? day.gym.split.split("+") : []);
  const [picked, setPicked] = useState<string[]>(current);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggle = (k: string) =>
    setPicked((p) => {
      if (p.includes(k)) return p.filter((x) => x !== k);
      if (k === "extra") return [k]; // the refuerzo session is a whole day on its own
      const rest = p.filter((x) => x !== "extra");
      return rest.length >= 2 ? [rest[1], k] : [...rest, k];
    });

  const save = async (splits: string[] | null) => {
    setBusy(true);
    setErr(null);
    try {
      await saveDayPlan(day.date, splits);
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 rounded-xl border border-line-strong bg-canvas p-3">
      <p className="text-xs font-semibold text-white">{day.weekday}: what do you train?</p>
      <p className="mt-0.5 text-xs text-gray-400">Pick one session, or two to do them together (e.g. Chest + Back).</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {DAY_SPLITS.map((s) => (
          <button
            key={s.key}
            onClick={() => toggle(s.key)}
            aria-pressed={picked.includes(s.key)}
            className={cx(
              "rounded-lg border px-2.5 py-1.5 text-xs font-semibold",
              picked.includes(s.key) ? "border-orange-400 bg-orange-500/15 text-orange-200" : "border-line text-gray-300"
            )}
          >
            {s.emoji} {s.label}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button onClick={() => save(picked)} disabled={busy} className="btn-primary">
          {picked.length === 0 ? "Rest this day" : picked.length === 2 ? "Combine" : "Save"}
        </button>
        {day.override != null && (
          <button onClick={() => save(null)} disabled={busy} className="text-xs font-semibold text-orange-300 hover:text-orange-200">
            Back to the usual week
          </button>
        )}
        {err && <span className="text-xs text-rose-300">{err}</span>}
      </div>
    </div>
  );
}

function WeekStrip({ days, unscheduled, onChanged }: { days: WeekPlanDay[]; unscheduled: string[]; onChanged: () => void }) {
  const [editDate, setEditDate] = useState<string | null>(null);
  const editing = days.find((d) => d.date === editDate);
  return (
    <section className="card p-4">
      <SectionHeader
        title="This week"
        icon={<CalendarDays className="h-4 w-4 text-gray-400" />}
        action={
          <Link href="/runs" className="text-xs font-semibold text-orange-300 hover:text-orange-200">
            Plan runs →
          </Link>
        }
      />
      <div className="mt-3 grid grid-cols-7 gap-1">
        {days.map((d) => (
          <button
            type="button"
            key={d.date}
            disabled={d.is_past && !d.is_today}
            onClick={() => setEditDate(editDate === d.date ? null : d.date)}
            aria-label={`Change ${d.weekday}`}
            className={cx(
              "flex min-w-0 flex-col items-center gap-0.5 rounded-lg border px-0.5 py-2",
              d.is_today ? "border-orange-400/60 bg-orange-500/10" : "border-line bg-canvas/60",
              d.is_past && !d.is_today && "opacity-60",
              editDate === d.date && "ring-1 ring-orange-400",
              d.override != null && "border-sky-400/50"
            )}
          >
            <span className={cx("text-xs font-semibold", d.is_today ? "text-orange-300" : "text-gray-400")}>{d.weekday.slice(0, 3)}</span>
            <span className="h-6 text-lg leading-6" title={d.gym ? `${d.gym.short} (${d.gym.status})` : "Rest"}>
              {d.gym ? d.gym.emoji : <span className="text-gray-600">·</span>}
            </span>
            <span className={cx("max-w-full truncate text-xs", d.gym?.status === "done" ? "font-semibold text-emerald-400" : "text-gray-300")}>
              {d.gym ? d.gym.short : "Rest"}
            </span>
            <span className="h-4 text-xs leading-4" title={d.run ? `${d.run.label} (${d.run.source})` : ""}>
              {d.run ? d.run.emoji : ""}
            </span>
          </button>
        ))}
      </div>
      {editing && (
        <DayEditor
          key={editing.date + JSON.stringify(editing.override)}
          day={editing}
          onSaved={() => {
            setEditDate(null);
            onChanged();
          }}
        />
      )}
      <p className="mt-3 text-xs text-gray-400">
        Gym session on top, run below: 🟢 easy · 🔴 intervals · 🟠 tempo · 🔵 long · 🏁 race. Tap a day to change it (blue = changed this week).
      </p>
      {unscheduled.length > 0 && <p className="mt-1.5 text-xs text-amber-300">Not enough days left for: {unscheduled.join(", ")}</p>}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Send to Garmin                                                      */
/* ------------------------------------------------------------------ */
function GarminPush({ split, label, defaultTomorrow, exercises, routine }: { split: string; label: string; defaultTomorrow: boolean; exercises: PlanExercise[]; routine: RoutineState }) {
  const [when, setWhen] = useState<"today" | "tomorrow">(defaultTomorrow ? "tomorrow" : "today");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<WorkoutPushResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<WorkoutPushLog | null>(null);
  const { owner } = useOwner();

  useEffect(() => {
    setWhen(defaultTomorrow ? "tomorrow" : "today");
  }, [defaultTomorrow]);

  useEffect(() => {
    fetchWorkoutPushes(1)
      .then((rows) => setLast(rows[0] || null))
      .catch(() => setLast(null));
  }, [result]);

  const send = async () => {
    try {
      setSending(true);
      setError(null);
      setResult(null);
      const day = new Date(Date.now() + (when === "tomorrow" ? 86400000 : 0));
      setResult(await pushWorkoutToGarmin({ date: localISODate(day), split, overrides: toOverrides(exercises, routine) }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send to Garmin");
    } finally {
      setSending(false);
    }
  };

  if (!owner) return null;

  return (
    <div className="space-y-3 border-t border-line p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.06] text-orange-300">
            <Watch className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-white">Send to your watch</p>
            <p className="text-xs text-gray-400">
              {last ? (
                <>
                  Last sent: {last.workout_name || "workout"} for {fmtShortDate(last.date)}{" "}
                  {last.status === "SUCCESS" ? <span className="text-emerald-400">✓</span> : <span className="text-rose-400">({last.status.toLowerCase()})</span>}
                </>
              ) : (
                "Tomorrow's session is also sent automatically every evening."
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Segmented
            label="Day to send"
            value={when}
            onChange={setWhen}
            options={[
              { value: "today", label: "Today" },
              { value: "tomorrow", label: "Tomorrow" },
            ]}
          />
          <button onClick={send} disabled={sending} className="btn-primary">
            {sending ? <Spinner /> : <Watch className="h-4 w-4" />}
            Send
          </button>
        </div>
      </div>

      {isEdited(routine) && <Notice tone="amber">Sending with your edits (added, removed or changed exercises).</Notice>}

      {error && (
        <Notice tone="rose">
          <strong className="font-semibold">Couldn&apos;t send it:</strong> {error}
        </Notice>
      )}
      {result && (
        <Notice tone={result.status === "SUCCESS" ? "emerald" : "amber"}>
          {result.status === "SUCCESS"
            ? `${label} sent: "${result.workout_name}" updated (${result.changes?.length || 0} exercises) and scheduled for ${when}. Sync your watch.`
            : result.message}
        </Notice>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
function Thumb({ url, name }: { url: string | null; name: string }) {
  if (!url) {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-white/[0.04] text-orange-300">
        <Dumbbell className="h-5 w-5" />
      </div>
    );
  }
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-white p-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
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
    <Suspense fallback={<div className="p-8 text-center text-sm text-gray-400">Loading today&apos;s plan...</div>}>
      <TodayContent />
    </Suspense>
  );
}
