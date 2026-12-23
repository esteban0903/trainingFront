"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Footprints,
  HeartPulse,
  PartyPopper,
  Pencil,
  Repeat,
  RotateCcw,
  Watch, TriangleAlert,
} from "lucide-react";
import {
  fetchTodayPlan,
  saveDayPlan,
  DayPlanSaved,
  fetchWorkoutPushes,
  pushWorkoutToGarmin,
  TodayPlanResponse,
  PlanExercise,
  PlanSplit,
  LoadContext,
  WeekPlanDay,
  WorkoutPushLog,
  WorkoutPushResult,
  fmtShortDate,
  localISODate,
} from "@/lib/api";
import { useOwner } from "@/lib/owner";
import { InjuryCheckinCard } from "@/components/InjuryCheckin";
import { ExerciseList } from "@/components/ExerciseTargets";
import { RunTargetsCard } from "@/components/RunTargets";
import { FeelToday, heroOf, TodayHero } from "@/components/TodayHero";
import { WeekReportMini } from "@/components/WeekReport";
import { fetchInjuries, type Injury as ActiveInjury } from "@/lib/api";
import RoutineEditor, { EMPTY_ROUTINE, isEdited, toOverrides, type RoutineState } from "@/components/RoutineEditor";
import { ErrorState, Notice, PageHeader, SectionHeader, Segmented, Skeleton, Spinner, cx } from "@/components/ui";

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

  const backToPlan = () => {
    setSplit(undefined);
    const url = new URL(window.location.href);
    url.searchParams.delete("split");
    window.history.replaceState(null, "", url.toString());
  };

  // today's session changed for real: saved in the plan (the week moves around it) and on the watch
  const [changing, setChanging] = useState(false);
  const [dayMsg, setDayMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const dayChanged = (saved: DayPlanSaved, isToday: boolean) => {
    setChanging(false);
    if (isToday) {
      const w = saved.watch?.status;
      setDayMsg(
        w === "SUCCESS"
          ? { ok: true, text: "Today's session is changed and on your watch. Sync it before you start." }
          : w === "REMOVED"
          ? { ok: true, text: "Today is a rest day now, and the session is off your watch." }
          : w === "FAILED"
          ? { ok: false, text: 'Today\'s session is changed, but it did not reach your watch. Use "Send" below.' }
          : { ok: true, text: "Today's session is changed." }
      );
    }
    if (split) backToPlan();
    else load();
  };
  const todayDay = data?.week?.find((d) => d.is_today);

  const todayLabel = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  if (error) {
    return <ErrorState message={error} onRetry={() => load(split)} />;
  }

  const plan = data?.plan;
  const main = plan?.exercises.filter((e) => !e.skipped_last_time || e.superset) || [];
  const extra = plan?.exercises.filter((e) => e.skipped_last_time && !e.superset) || [];
  const allDone = !!data && data.pending.length === 0;
  const trainedToday = (data?.trained_today.length || 0) > 0;

  return (
    <div className="animate-fadeIn space-y-6">
      <PageHeader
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
          <section className={cx("hero", `hero-${heroOf(data)}`)}>
            {data ? (
              <TodayHero data={data} loading={loading} />
            ) : (
              <div className="space-y-3 p-5 sm:p-6">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-9 w-56" />
                <Skeleton className="h-14 w-full" />
              </div>
            )}
            {data && <FeelToday status={data.day_status ?? null} onChanged={() => load(split)} />}

            {isOwner && data && todayDay && data.trained_today.length === 0 && (
              <div className="border-t border-white/[0.07] px-4 py-3 sm:px-6">
                <button type="button" onClick={() => setChanging((v) => !v)} aria-expanded={changing} className="btn-secondary w-full justify-center sm:w-auto">
                  <Repeat className="h-4 w-4" /> Change today&apos;s session
                </button>
                {dayMsg && !changing && (
                  <p className={cx("mt-2 text-sm", dayMsg.ok ? "text-emerald-300" : "text-rose-300")} role="status">
                    {dayMsg.text}
                  </p>
                )}
                {changing && <DayEditor day={todayDay} week={data.week ?? []} onSaved={dayChanged} />}
              </div>
            )}

            {/* Sessions of the week: tap one to train it today instead */}
            <div className="border-t border-white/[0.07] bg-canvas/40 p-3 sm:px-6 sm:py-4">
              <div className="mb-2.5 flex items-center justify-between gap-3 px-1 sm:px-0">
                <span className="text-sm text-gray-200">{data?.mode === "rotation" ? "Rotation" : "Gym sessions this week"}</span>
                {split && data && split !== data.suggested_split && (
                  <button onClick={backToPlan} className="inline-flex items-center gap-1 text-xs font-semibold text-orange-300 hover:text-orange-200">
                    <RotateCcw className="h-3.5 w-3.5" /> Back to today&apos;s plan
                  </button>
                )}
              </div>
              <div
                className="grid gap-1.5 sm:gap-2"
                style={{ gridTemplateColumns: `repeat(${Math.min(data?.splits.length || 4, 5)}, minmax(0, 1fr))` }}
                role="radiogroup"
                aria-label="Choose the session to train"
              >
                {(data?.splits || []).map((s) => (
                  <SplitButton key={s.key} s={s} selected={data?.selected_split === s.key} onPick={() => choose(s.key)} />
                ))}
                {!data && [...Array(4)].map((_, i) => <Skeleton key={i} className="h-[72px]" />)}
              </div>
              <p className="mt-2.5 px-1 text-xs text-gray-400 sm:px-0">
                {data?.mode === "auto"
                  ? "The app decides which one goes each day from your runs and fatigue. Tap one to see it."
                  : data?.mode === "schedule"
                  ? "Each day has its session. Tap another one to train it today."
                  : "One session per training day, in order. Tap another one to train it instead."}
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
                hint={main.length > 0 ? "Tap one to see why it has that target" : undefined}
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
                      <p className="text-xs text-orange-200">Your changes are sent with &ldquo;Send&rdquo; above.</p>
                      <button onClick={() => setRoutine(EMPTY_ROUTINE)} className="text-xs font-semibold text-gray-400 underline">
                        Reset
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <ExerciseList exercises={main} />
              )}

              {!editing && extra.length > 0 && (
                <div className="space-y-2 pt-2">
                  <p className="px-1 text-sm text-gray-400">Also in this routine, skipped last time</p>
                  <ExerciseList exercises={extra} compact />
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
                    {data?.week ? <WeekStrip days={data.week} unscheduled={data.unscheduled || []} onChanged={dayChanged} /> : <Skeleton className="h-44" />}
          <WeekReportMini />
          <RunTargetsCard days={7} compact skipToday={heroOf(data) === "run"} />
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
/** Names that fit in a seventh of a phone screen. */
const TINY: Record<string, string> = { chest: "Chest", back: "Back", legs: "Legs", glutes: "Glute", shoulders: "Shldr", extra: "Extra" };
const shortName = (split: string, fallback: string) => (split.includes("+") ? split.split("+").map((k) => (TINY[k] ?? k)[0]).join(" + ") : TINY[split] ?? fallback);

const DAY_SPLITS = [
  { key: "chest", label: "Chest", emoji: "💪" },
  { key: "back", label: "Back", emoji: "🧗" },
  { key: "legs", label: "Legs", emoji: "🦵" },
  { key: "glutes", label: "Glutes", emoji: "🍑" },
  { key: "shoulders", label: "Shoulders", emoji: "🏋️" },
  { key: "extra", label: "Refuerzo", emoji: "➕" },
];

/** Change what one day of this week holds: one session, two combined (chest + back), rest, or the usual. */
function DayEditor({ day, week, onSaved }: { day: WeekPlanDay; week: WeekPlanDay[]; onSaved: (saved: DayPlanSaved, isToday: boolean) => void }) {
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
      onSaved(await saveDayPlan(day.date, splits, day.is_today), day.is_today);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(false);
    }
  };

  // sessions planned for other days of the week: one tap brings them to this day
  const others = week.filter((d) => !d.is_past && d.date !== day.date && d.gym?.status === "suggested" && d.gym.split !== day.gym?.split);

  return (
    <div className="mt-3 rounded-xl border border-line-strong bg-canvas p-3">
      <p className="text-xs font-semibold text-white">{day.weekday}: what do you train?</p>
      {!!day.why?.length && !day.override && <p className="mt-1 text-xs leading-snug text-gray-300">Why {day.gym?.short}: {day.why.join("; ")}.</p>}
      {others.length > 0 && (
        <div className="mt-2.5 space-y-1.5">
          {others.map((o) => (
            <button
              key={o.date}
              type="button"
              disabled={busy}
              onClick={() => save(o.gym!.split.split("+"))}
              className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-orange-400/40 bg-orange-500/10 px-3 py-2 text-left text-sm hover:bg-orange-500/15"
            >
              <span className="font-semibold text-white">
                {o.gym!.emoji} {o.gym!.short}
              </span>
              <span className="text-xs text-orange-200">bring it from {o.weekday.slice(0, 3)}</span>
            </button>
          ))}
        </div>
      )}
      <p className="mt-2.5 text-xs text-gray-400">Pick one session, or two to do them together (e.g. Chest + Back).</p>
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
        {busy && (
          <span className="inline-flex items-center gap-1.5 text-xs text-gray-300">
            <Spinner className="h-3.5 w-3.5" /> {day.is_today ? "Saving and updating your watch" : "Saving"}
          </span>
        )}
        {err && <span className="text-xs text-rose-300">{err}</span>}
      </div>
      {day.is_today && <p className="mt-2 text-xs text-gray-400">It replaces today&apos;s session on your watch, and the rest of the week is planned again.</p>}
    </div>
  );
}

function WeekStrip({ days, unscheduled, onChanged }: { days: WeekPlanDay[]; unscheduled: string[]; onChanged: (saved: DayPlanSaved, isToday: boolean) => void }) {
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
            <span className={cx("h-6 whitespace-nowrap leading-6", d.gym?.split.includes("+") ? "text-xs tracking-tighter" : "text-lg")} title={d.gym ? `${d.gym.short} (${d.gym.status})` : "Rest"}>
              {d.gym ? d.gym.emoji : <span className="text-gray-600">·</span>}
            </span>
            <span className={cx("max-w-full truncate text-[11px] tracking-tight", d.gym?.status === "done" ? "font-semibold text-emerald-400" : "text-gray-300")}>
              {d.gym ? shortName(d.gym.split, d.gym.short) : d.run ? "Run" : "Rest"}
            </span>
            <span className="h-4 text-xs leading-4" title={d.run ? `${d.run.label} (${d.run.source})` : ""}>
              {d.run ? d.run.emoji : ""}
            </span>
          </button>
        ))}
      </div>
      {editing?.gym?.status === "suggested" && !editing.is_today && (
        <Link href={`/plan?date=${editing.date}&split=${encodeURIComponent(editing.gym.split)}`} className="btn-primary mt-3 w-full justify-center">
          See {editing.gym.short} exercises <ChevronRight className="h-4 w-4" />
        </Link>
      )}
      {editing && (
        <DayEditor
          key={editing.date + JSON.stringify(editing.override)}
          day={editing}
          week={days}
          onSaved={(saved, isToday) => {
            setEditDate(null);
            onChanged(saved, isToday);
          }}
        />
      )}
      <p className="mt-3 text-xs text-gray-400">
        Gym session on top, run below: 🟢 easy · 🔴 intervals · 🟠 tempo · 🔵 long · 🏁 race. Tap a day to see its exercises or change it (blue = changed this week).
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
                "Today's session is also sent automatically every morning."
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

export default function TodayPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-gray-400">Loading today&apos;s plan...</div>}>
      <TodayContent />
    </Suspense>
  );
}
