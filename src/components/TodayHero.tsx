"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bandage, Check, CheckCircle2, HeartPulse, Smile, Thermometer, Watch } from "lucide-react";
import { DayStatus, fetchRunTargets, fmtPace, fmtShortDate, localISODate, RunTarget, saveDayStatus, TodayPlanResponse } from "@/lib/api";
import { useOwner } from "@/lib/owner";
import { cx, Spinner } from "@/components/ui";

const LEVEL = {
  fresh: { label: "Fresh", tone: "text-emerald-300" },
  caution: { label: "A bit tired", tone: "text-amber-300" },
  fatigued: { label: "Tired", tone: "text-orange-300" },
  heavy: { label: "Very tired", tone: "text-rose-300" },
} as const;

function Figure({ value, unit, label }: { value: React.ReactNode; unit?: string; label: string }) {
  return (
    <div className="min-w-0">
      <p className="figure whitespace-nowrap text-[34px] sm:text-5xl">
        {value}
        {unit && <span className="ml-1 text-sm font-medium tracking-normal text-gray-300 sm:text-base">{unit}</span>}
      </p>
      <p className="mt-1.5 text-xs text-gray-300">{label}</p>
    </div>
  );
}

function Title({ kicker, tone, title, loading }: { kicker: string; tone: string; title: string; loading: boolean }) {
  return (
    <>
      <p className={cx("flex items-center gap-2 text-sm font-medium", tone)}>
        {kicker}
        {loading && <Spinner className="h-3.5 w-3.5 text-gray-400" />}
      </p>
      <h2 className="mt-1 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h2>
    </>
  );
}

function RunHero({ data, loading }: { data: TodayPlanResponse; loading: boolean }) {
  const [target, setTarget] = useState<RunTarget | null>(null);
  useEffect(() => {
    const day = localISODate();
    fetchRunTargets(day, day)
      .then((d) => setTarget(d.enabled ? d.targets[0] ?? null : null))
      .catch(() => setTarget(null));
  }, [data.day_status]);

  const run = data.run_session!;
  const done = data.run_today?.source === "done" ? data.run_today : null;
  const hr = target?.work?.hr ?? target?.hr ?? null;
  const pace = target?.work?.pace ?? target?.pace ?? null;
  // minutes at his own pace, not the generic 6:00 /km of the saved session
  const minutes = pace && run.distance_km && !target?.work ? Math.round((run.distance_km * (pace.fast + pace.slow)) / 120) : run.estimated_minutes ? Math.round(run.estimated_minutes) : null;
  return (
    <div className="p-5 sm:p-6">
      <Title kicker={done ? "Today's run is done" : "Today you run"} tone="text-sky-300" title={target?.label ?? run.label} loading={loading} />
      <div className="mt-6 flex flex-wrap gap-x-8 gap-y-4 sm:gap-x-12">
        <Figure value={(run.distance_km ?? 0).toFixed(1)} unit="km" label={minutes ? `about ${minutes} min` : "distance"} />
        {hr && <Figure value={`${hr.low}-${hr.high}`} unit="bpm" label={target?.work ? "in the fast parts" : "heart rate"} />}
      </div>
      {pace && (
        <p className="tabular mt-4 text-sm text-gray-200">
          Pace guide {fmtPace(pace.fast)}-{fmtPace(pace.slow)} /km{hr ? ", heart rate first" : ""}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-300">
        {done ? (
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {done.distance_km ? `You ran ${done.distance_km} km` : "Done"}
          </span>
        ) : (
          <span className={cx("inline-flex items-center gap-1.5", run.sent ? "text-emerald-300" : "text-gray-300")}>
            <Watch className="h-4 w-4" /> {run.sent ? "On your watch" : "Not on your watch yet"}
          </span>
        )}
        <Link href="/runs" className="font-semibold text-sky-300 hover:text-sky-200">
          Run plan
        </Link>
      </div>
      {target && target.notes.length > 0 && !done && <p className="mt-3 text-sm leading-snug text-gray-400">{target.notes.join(". ")}</p>}
    </div>
  );
}

function GymHero({ data, loading }: { data: TodayPlanResponse; loading: boolean }) {
  const plan = data.plan!;
  const suggested = plan.split === data.suggested_split;
  const active = plan.exercises.filter((e) => (!e.skipped_last_time || e.superset) && e.suggestion.action !== "SKIP");
  const sets = active.reduce((n, e) => n + (e.suggestion.set_plan?.length || e.suggestion.suggested_sets || 0), 0);
  const level = plan.load_context ? LEVEL[plan.load_context.level] : null;
  const ref = plan.reference_session;
  const why = suggested ? data.week?.find((d) => d.is_today)?.why ?? [] : [];
  return (
    <div className="p-5 sm:p-6">
      <Title kicker={suggested ? "Today's session" : "Your choice"} tone="text-orange-300" title={plan.label} loading={loading} />
      {active.length > 0 && (
        <div className="mt-6 grid grid-cols-3 gap-3">
          <Figure value={active.length} label="exercises" />
          <Figure value={sets} label="working sets" />
          {level && (
            <div className="min-w-0">
              <p className={cx("text-xl font-semibold leading-[34px] tracking-tight sm:text-2xl sm:leading-[48px]", level.tone)}>{level.label}</p>
              <p className="mt-1.5 text-xs text-gray-300">how you arrive</p>
            </div>
          )}
        </div>
      )}
      <p className="mt-5 text-sm text-gray-400">
        {ref ? (
          <>
            Last time:{" "}
            <Link href={`/activities/${ref.activity_id}`} className="font-medium text-gray-200 underline-offset-2 hover:text-orange-300 hover:underline">
              {fmtShortDate(ref.date)}
            </Link>{" "}
            ({ref.days_ago === 0 ? "today" : ref.days_ago === 1 ? "yesterday" : `${ref.days_ago} days ago`})
          </>
        ) : (
          "No previous session of this day yet."
        )}
      </p>
      {why.length > 0 && <p className="mt-2 text-sm leading-snug text-gray-300">Why today: {why.join("; ")}.</p>}
    </div>
  );
}

/** The one thing to do today: the gym session, the run, or rest. */
export function heroOf(data: TodayPlanResponse | null): "gym" | "run" | "sick" | "rest" {
  if (data?.plan && (data.day_status !== "sick" || data.selected_split)) return "gym";
  if (data?.day_status === "sick") return "sick";
  return data?.run_session ? "run" : "rest";
}

export function TodayHero({ data, loading }: { data: TodayPlanResponse; loading: boolean }) {
  const kind = heroOf(data);
  if (kind === "gym") return <GymHero data={data} loading={loading} />;
  if (kind === "run") return <RunHero data={data} loading={loading} />;
  const ran = data.run_today?.source === "done" ? data.run_today : null;
  return (
    <div className="p-5 sm:p-6">
      <Title
        kicker={kind === "sick" ? "You're sick today" : ran ? "Run done" : "Nothing planned today"}
        tone={kind === "sick" ? "text-rose-300" : "text-emerald-300"}
        title={kind === "sick" ? "Rest and recover" : ran?.distance_km ? `${ran.distance_km} km` : "Rest day"}
        loading={loading}
      />
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-gray-300">
        {kind === "sick"
          ? "No gym and no run today. It doesn't count as a skipped session: the pending ones move to other days, and the next two days start easier."
          : data.pending.length === 0
          ? "Every gym session of the week is done."
          : `Still pending this week: ${data.pending.map((k) => data.splits.find((s) => s.key === k)?.short ?? k).join(", ")}.`}
      </p>
    </div>
  );
}

const FEEL: { value: DayStatus | null; label: string; icon: typeof Smile; on: string }[] = [
  { value: null, label: "Fine", icon: Smile, on: "border-emerald-400/50 bg-emerald-500/15 text-emerald-200" },
  { value: "sore", label: "Sore", icon: Bandage, on: "border-amber-400/50 bg-amber-500/15 text-amber-200" },
  { value: "sick", label: "Sick", icon: Thermometer, on: "border-rose-400/50 bg-rose-500/15 text-rose-200" },
];

/** One tap and both plans (gym and running) adapt. */
export function FeelToday({ status, onChanged }: { status: DayStatus | null; onChanged: () => void }) {
  const { owner } = useOwner();
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<DayStatus | null>(status);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => setPicked(status), [status]);
  if (!owner) return null;

  const pick = async (v: DayStatus | null) => {
    if (v === picked || busy) return;
    const before = picked;
    setPicked(v);
    setBusy(true);
    setMsg(null);
    try {
      const r = await saveDayStatus(localISODate(), v);
      if (r.warning) setMsg(r.warning);
      onChanged();
    } catch (e) {
      setPicked(before);
      setMsg(e instanceof Error ? e.message : "Could not save it");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border-t border-white/[0.07] px-4 py-3 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        <p className="flex items-center gap-2 text-sm text-gray-200">
          <HeartPulse className="h-4 w-4 text-gray-400" /> How do you feel?
          {busy && <Spinner className="h-3.5 w-3.5 text-gray-400" />}
        </p>
        <div className="flex gap-2" role="radiogroup" aria-label="How do you feel today">
          {FEEL.map(({ value, label, icon: Icon, on }) => (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={picked === value}
              disabled={busy}
              onClick={() => pick(value)}
              className={cx(
                "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors",
                picked === value ? on : "border-line-strong bg-white/[0.03] text-gray-300 hover:bg-white/[0.08]"
              )}
            >
              {picked === value && value === null ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              {label}
            </button>
          ))}
        </div>
      </div>
      {picked === "sore" && <p className="mt-2 text-xs text-amber-200">Sore: today&apos;s weights and run are lighter.</p>}
      {msg && <p className="mt-2 text-xs text-rose-300">{msg}</p>}
    </div>
  );
}
