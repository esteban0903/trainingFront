"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Calendar as CalendarIcon,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Activity as ActivityIcon,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  fetchWeekCalendar,
  fetchMonthCalendar,
  fetchTodayPlan,
  triggerGarminSync,
  localISODate,
  WeekCalendarResponse,
  MonthCalendarResponse,
  TodayPlanResponse,
} from "@/lib/api";
import ManualSessionModal from "@/components/ManualSessionModal";
import { useOwner } from "@/lib/owner";
import { VisitorWelcome } from "@/components/OwnerAccess";
import { ErrorState, Notice, PageHeader, Segmented, Skeleton, StatCard, cx } from "@/components/ui";

const SPLIT_EMOJI: Record<string, string> = {
  chest: "🏋️",
  legs: "🦵",
  back: "🧗",
  glutes: "🍑",
  shoulders: "💪",
  upper: "⚡",
  recovery: "🩹",
};

type CalendarFilter = "all" | "running" | "gym" | "manual";
type ViewMode = "week" | "month";

/** Month options from Jul 2025 to the current month (date = first Monday, so week view lands inside the month). */
function buildMonthChips() {
  const chips: { label: string; date: string; monthKey: string }[] = [];
  const now = new Date();
  const cursor = new Date(2025, 6, 1);
  while (cursor.getFullYear() < now.getFullYear() || (cursor.getFullYear() === now.getFullYear() && cursor.getMonth() <= now.getMonth())) {
    const firstMonday = new Date(cursor);
    while (firstMonday.getDay() !== 1) firstMonday.setDate(firstMonday.getDate() + 1);
    chips.push({
      label: cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
      date: localISODate(firstMonday),
      monthKey: `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`,
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return chips.reverse(); // newest first
}

const HISTORICAL_MONTHS = buildMonthChips();

/* Colour per kind of activity: gym = orange, run = sky, therapy = violet */
const KIND = {
  run: "border-sky-400/25 bg-sky-500/10 hover:bg-sky-500/15 text-sky-200",
  gym: "border-orange-400/25 bg-orange-500/10 hover:bg-orange-500/15 text-orange-200",
  manual: "border-violet-400/25 bg-violet-500/10 hover:bg-violet-500/15 text-violet-200",
  planned: "border-dashed border-sky-400/40 bg-sky-500/[0.04] hover:bg-sky-500/10 text-sky-200",
};

/** A run inside a month cell: the distance is what matters, also on a phone. */
function RunCell({ km }: { km?: number | null }) {
  return (
    <span className="block text-center leading-none sm:flex sm:items-baseline sm:justify-between">
      <span className="hidden sm:inline">🏃</span>
      {km ? (
        <span>
          <span className="tabular text-[13px] font-semibold text-sky-100 sm:text-sm">{km >= 10 ? km.toFixed(1).replace(/\.0$/, "") : km.toFixed(1)}</span>
          <span className="block pt-0.5 text-[10px] text-sky-300 sm:ml-0.5 sm:inline sm:pt-0">km</span>
        </span>
      ) : (
        <span>Run</span>
      )}
    </span>
  );
}

/** Totals of one week of the month, above its days. */
function WeekTotals({ week }: { week: MonthCalendarResponse["weeks"][number] }) {
  const acts = week.flatMap((d) => d.activities);
  const runs = acts.filter((a) => a.type === "RUNNING");
  const km = runs.reduce((n, a) => n + (a.details?.distance_km ?? 0), 0);
  const gym = acts.filter((a) => a.type === "STRENGTH_TRAINING").length;
  if (!runs.length && !gym) return null;
  return (
    <p className="tabular flex justify-end gap-3 px-1 pb-1 pt-1.5 text-xs text-gray-400">
      {runs.length > 0 && (
        <span>
          <strong className="font-semibold text-sky-300">{km.toFixed(1)} km</strong> in {runs.length} {runs.length === 1 ? "run" : "runs"}
        </span>
      )}
      {gym > 0 && (
        <span>
          <strong className="font-semibold text-orange-300">{gym}</strong> gym
        </span>
      )}
    </p>
  );
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const queryDate = searchParams.get("date");
  const queryView = searchParams.get("view") as ViewMode | null;
  const queryFilter = searchParams.get("type") as CalendarFilter | null;

  const [viewMode, setViewMode] = useState<ViewMode>(queryView || "week");
  const [activityFilter, setActivityFilter] = useState<CalendarFilter>(queryFilter || "all");
  const [selectedDate, setSelectedDate] = useState<string | undefined>(queryDate || undefined);

  const [weekData, setWeekData] = useState<WeekCalendarResponse | null>(null);
  const [monthData, setMonthData] = useState<MonthCalendarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [todayPlan, setTodayPlan] = useState<TodayPlanResponse | null>(null);
  const [manualModal, setManualModal] = useState<{ open: boolean; id?: number | null; date?: string }>({ open: false });

  useEffect(() => {
    fetchTodayPlan()
      .then(setTodayPlan)
      .catch(() => setTodayPlan(null));
  }, []);

  const openManual = (id?: number | null, date?: string) => setManualModal({ open: true, id: id ?? null, date });
  const { owner } = useOwner();

  const handleQuickSync = async () => {
    try {
      setSyncing(true);
      setSyncError(null);
      await triggerGarminSync();
      await loadData(selectedDate, viewMode, activityFilter);
    } catch (err: unknown) {
      console.error("Sync error:", err);
      setSyncError(err instanceof Error ? err.message : "Garmin did not answer.");
    } finally {
      setSyncing(false);
    }
  };

  const loadData = async (dateStr?: string, view?: ViewMode, filter?: CalendarFilter) => {
    try {
      setLoading(true);
      setError(null);
      const curView = view || viewMode;
      const curFilter = filter || activityFilter;

      if (curView === "week") {
        setWeekData(await fetchWeekCalendar(dateStr, curFilter));
      } else {
        setMonthData(await fetchMonthCalendar(dateStr, curFilter));
      }
    } catch (err: unknown) {
      console.error(err);
      setError("Unable to connect to the training backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedDate, viewMode, activityFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, viewMode, activityFilter]);

  // Sync state if URL query params change
  useEffect(() => {
    if (queryDate && queryDate !== selectedDate) {
      setSelectedDate(queryDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryDate]);

  const updateUrlParams = (newDate?: string, newView?: ViewMode, newFilter?: CalendarFilter) => {
    const v = newView || viewMode;
    const f = newFilter || activityFilter;
    const d = newDate !== undefined ? newDate : selectedDate;

    const params = new URLSearchParams();
    if (d) params.append("date", d);
    if (v !== "week") params.append("view", v);
    if (f !== "all") params.append("type", f);

    const qs = params.toString() ? `/?${params.toString()}` : "/";
    if (typeof window !== "undefined") {
      window.history.pushState(null, "", qs);
    }
  };

  const navigateToDate = (newDate?: string) => {
    setSelectedDate(newDate);
    updateUrlParams(newDate, viewMode, activityFilter);
  };

  const handleViewToggle = (mode: ViewMode) => {
    setViewMode(mode);
    updateUrlParams(selectedDate, mode, activityFilter);
  };

  const handleFilterToggle = (type: CalendarFilter) => {
    setActivityFilter(type);
    updateUrlParams(selectedDate, viewMode, type);
  };

  // Active summary based on current view
  const activeSummary = viewMode === "week" ? weekData?.summary : monthData?.summary;
  const isCurrentSelection = viewMode === "week" ? weekData?.is_current_week : monthData?.is_current_month;
  const periodLabel = viewMode === "week" ? weekData?.week_label : monthData?.month_label;
  const periodName = viewMode === "week" ? "week" : "month";

  const currentRef = viewMode === "week" ? weekData?.days?.[3]?.date || weekData?.week_start : monthData?.first_day;
  const currentMonthKey = HISTORICAL_MONTHS.find((m) => currentRef?.startsWith(m.monthKey))?.date || "";

  const goPrev = () => {
    if (viewMode === "week" && weekData) navigateToDate(weekData.prev_week_date);
    if (viewMode === "month" && monthData) navigateToDate(monthData.prev_month_date);
  };
  const goNext = () => {
    if (viewMode === "week" && weekData) navigateToDate(weekData.next_week_date);
    if (viewMode === "month" && monthData) navigateToDate(monthData.next_month_date);
  };

  return (
    <div className="animate-fadeIn flex flex-col gap-6">
      <VisitorWelcome />

      <PageHeader
        eyebrow="Calendar"
        title="Training log"
        subtitle="Every gym session and run, synced from your Garmin."
        actions={
          owner ? (
            <>
              <Link href="/week" className="btn-secondary">
                <BarChart3 className="h-4 w-4" /> Summary
              </Link>
              <button onClick={handleQuickSync} disabled={syncing} className="btn-secondary" title="Sync latest activities from Garmin Connect">
                <RefreshCw className={cx("h-4 w-4", syncing && "animate-spin")} />
                {syncing ? "Syncing…" : "Sync"}
              </button>
              <button onClick={() => openManual(null, localISODate())} className="btn-primary">
                <Plus className="h-4 w-4" />
                Add<span className="hidden sm:inline"> training</span>
              </button>
            </>
          ) : undefined
        }
      />

      {syncError && (
        <Notice tone="rose">
          <strong className="font-semibold">The sync failed:</strong> {syncError}
        </Notice>
      )}

      {/* Today's suggestion */}
      {todayPlan && (
        <Link
          href={todayPlan.suggested_split ? `/today?split=${todayPlan.suggested_split}` : "/today"}
          className="card group flex items-center gap-4 p-4 transition-colors hover:border-orange-400/40 sm:p-5"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-orange-400/25 bg-orange-500/10 text-2xl">
            {todayPlan.trained_today.length > 0 ? "✅" : todayPlan.suggested_split ? SPLIT_EMOJI[todayPlan.suggested_split] || "🏋️" : todayPlan.day_status === "sick" ? "🤒" : todayPlan.run_session ? "🏃" : "🌙"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="eyebrow flex items-center gap-1.5 text-orange-300">
              <Sparkles className="h-3.5 w-3.5" /> Today
            </p>
            <p className="truncate text-base font-semibold text-white sm:text-lg">
              {todayPlan.trained_today.length > 0
                ? `Done today: ${todayPlan.trained_today.map((t) => t.name).join(", ")}`
                : todayPlan.suggested_split
                ? todayPlan.splits.find((x) => x.key === todayPlan.suggested_split)?.label
                : todayPlan.day_status === "sick"
                ? "Rest and recover"
                : todayPlan.run_session
                ? `Run ${todayPlan.run_session.distance_km ?? ""} km`
                : todayPlan.pending.length === 0
                ? "All gym sessions done this week"
                : "Rest day"}
            </p>
            <p className="text-xs text-gray-400">
              {todayPlan.done_count} of {todayPlan.total_splits} gym sessions this week ·{" "}
              {todayPlan.suggested_split ? "open it to see your weights and reps" : todayPlan.run_session ? "open it to see your heart rate target" : "open it to see your week"}
            </p>
          </div>
          <div className="hidden items-center gap-1 md:flex">
            {todayPlan.splits.map((x) => (
              <span
                key={x.key}
                title={x.label}
                className={cx(
                  "flex h-8 w-8 items-center justify-center rounded-lg text-base",
                  x.done_this_week ? "bg-emerald-500/15" : x.is_suggested ? "bg-orange-500/20 ring-1 ring-orange-400/50" : "bg-white/[0.04] opacity-60"
                )}
              >
                {x.emoji}
              </span>
            ))}
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 text-gray-500 transition-colors group-hover:text-orange-300" />
        </Link>
      )}

      {/* Toolbar: period navigation, view, filter */}
      <div className="card flex flex-col gap-3 p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-1 lg:justify-start">
          <button onClick={goPrev} className="btn-ghost p-2" aria-label={`Previous ${periodName}`} title={`Previous ${periodName}`}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="relative min-w-[10.5rem] rounded-lg px-2 text-center sm:min-w-[13rem]">
            <span className="block text-xs font-medium text-gray-400">
              {isCurrentSelection ? `This ${periodName}` : "Selected period"}
            </span>
            <span className="block whitespace-nowrap text-sm font-semibold text-white">{periodLabel || "…"}</span>
            <select
              aria-label="Jump to month"
              value={currentMonthKey}
              onChange={(e) => e.target.value && navigateToDate(e.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer text-base opacity-0 sm:hidden"
            >
              <option value="" disabled>
                Jump to month…
              </option>
              {HISTORICAL_MONTHS.map((m) => (
                <option key={m.date} value={m.date}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <button onClick={goNext} className="btn-ghost p-2" aria-label={`Next ${periodName}`} title={`Next ${periodName}`}>
            <ChevronRight className="h-4 w-4" />
          </button>
          {!isCurrentSelection && (
            <button onClick={() => navigateToDate(undefined)} className="btn-secondary btn-sm ml-1" title="Jump to the current period">
              Today
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 sm:flex-wrap sm:justify-start">
          <Segmented<ViewMode>
            label="View"
            value={viewMode}
            onChange={handleViewToggle}
            options={[
              { value: "week", label: <><CalendarIcon className="hidden h-3.5 w-3.5 sm:block" /> Week</> },
              { value: "month", label: <><CalendarDays className="hidden h-3.5 w-3.5 sm:block" /> Month</> },
            ]}
          />
          <Segmented<CalendarFilter>
            label="Show"
            value={activityFilter}
            onChange={handleFilterToggle}
            options={[
              { value: "all", label: "All" },
              { value: "running", label: <>🏃 <span className="hidden sm:inline">Running</span></>, title: "Runs only" },
              { value: "gym", label: <>🏋️ <span className="hidden sm:inline">Gym</span></>, title: "Gym only" },
              { value: "manual", label: <>🩺 <span className="hidden sm:inline">Therapy</span></>, title: "Therapy and other trainings" },
            ]}
          />
          <select
            aria-label="Jump to month"
            value={currentMonthKey}
            onChange={(e) => e.target.value && navigateToDate(e.target.value)}
            className="input hidden !w-auto !py-2 text-sm sm:block"
          >
            <option value="" disabled>
              Jump to month…
            </option>
            {HISTORICAL_MONTHS.map((m) => (
              <option key={m.date} value={m.date}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={() => loadData(selectedDate, viewMode, activityFilter)} />}

      {/* Summary */}
      {activeSummary && (
        <div className="order-last grid grid-cols-2 gap-3 sm:order-none sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Workouts" value={activeSummary.total_workouts} hint={`this ${periodName}`} icon={<ActivityIcon className="h-4 w-4" />} />
          <StatCard
            label="Distance"
            value={activeSummary.running_km}
            unit="km"
            tone="sky"
            icon={<span className="text-sm">🏃</span>}
            hint={`${activeSummary.running_workouts} ${activeSummary.running_workouts === 1 ? "run" : "runs"}`}
          />
          <StatCard
            label="Gym days"
            value={activeSummary.gym_days ?? 0}
            unit={activeSummary.gym_days === 1 ? "day" : "days"}
            tone="orange"
            icon={<Dumbbell className="h-4 w-4" />}
            hint={`${activeSummary.gym_workouts} ${activeSummary.gym_workouts === 1 ? "session" : "sessions"}`}
          />
          <StatCard
            label="Active time"
            value={
              activeSummary.total_minutes !== undefined && viewMode === "week"
                ? `${Math.round(activeSummary.total_minutes)} min`
                : `${activeSummary.total_hours} hrs`
            }
            icon={<Clock className="h-4 w-4" />}
            hint={viewMode === "week" ? `${activeSummary.total_hours} hrs total` : "total active"}
          />
          <StatCard
            label="Calories"
            value={activeSummary.total_calories?.toLocaleString() ?? 0}
            unit="kcal"
            tone="rose"
            icon={<Flame className="h-4 w-4" />}
            hint="burned"
          />
          <StatCard
            label="Therapy"
            value={activeSummary.manual_sessions ?? 0}
            tone="violet"
            icon={<span className="text-sm">🩺</span>}
            hint={`${(activeSummary.manual_sessions ?? 0) === 1 ? "session" : "sessions"} logged · tap to filter`}
            onClick={() => handleFilterToggle(activityFilter === "manual" ? "all" : "manual")}
            active={activityFilter === "manual"}
          />
        </div>
      )}

      {/* ============================ WEEK VIEW ============================ */}
      {viewMode === "week" && (
        <section className="space-y-3">
          {loading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7">
              {[...Array(7)].map((_, i) => (
                <Skeleton key={i} className="h-64" />
              ))}
            </div>
          ) : !weekData || !Array.isArray(weekData.days) ? null : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7">
              {weekData.days.map((day) => {
                const hasActivities = day.activities.length > 0;
                const planned = todayPlan?.week?.find((d) => d.date === day.date);
                const didGym = day.activities.some((a) => a.type !== "RUNNING" && a.type !== "MANUAL");
                const plannedGym = planned?.gym && planned.gym.status !== "done" && !planned.is_past && !didGym && (activityFilter === "all" || activityFilter === "gym") ? planned.gym : null;
                const showPlanned = !!day.planned_run && activityFilter !== "gym" && activityFilter !== "manual";
                return (
                  <div
                    key={day.date}
                    className={cx(
                      "flex flex-col rounded-2xl border p-3 transition-colors md:min-h-[260px]",
                      day.is_today
                        ? "border-orange-400/50 bg-surface-2"
                        : hasActivities
                        ? "border-line bg-surface hover:border-line-strong"
                        : "border-line bg-surface/50"
                    )}
                  >
                    <div className={cx("flex items-center justify-between", (hasActivities || showPlanned || plannedGym) && "mb-3 border-b border-line pb-2")}>
                      <span className={cx("text-xs font-semibold uppercase tracking-wider", day.is_today ? "text-orange-300" : "text-gray-400")}>
                        {day.day_name.slice(0, 3)}
                      </span>
                      <div className="flex items-center gap-1">
                        {owner && (
                          <button
                            type="button"
                            onClick={() => openManual(null, day.date)}
                            className="flex h-6 w-6 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-violet-500/10 hover:text-violet-300"
                            title="Add therapy / other training on this day"
                            aria-label="Add training on this day"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <span
                          className={cx(
                            "tabular flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold",
                            day.is_today ? "bg-orange-500 text-black" : "text-white"
                          )}
                        >
                          {day.day_number}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {day.activities.map((act) => {
                        if (act.type === "MANUAL") {
                          return (
                            <button
                              type="button"
                              key={`m-${act.id}`}
                              onClick={() => openManual(act.id)}
                              className={cx("block w-full rounded-xl border p-2.5 text-left transition-colors", KIND.manual)}
                            >
                              <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 text-xs font-medium">
                                <span className="truncate">
                                  {act.details?.emoji || "🩺"} {act.details?.category_label || "Therapy"}
                                </span>
                                <span className="tabular shrink-0 text-gray-400">{act.start_time}</span>
                              </div>
                              <h4 className="line-clamp-1 text-sm font-semibold text-white">{act.name}</h4>
                              <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-2 text-xs text-violet-300">
                                <span>{act.duration_minutes ? `${Math.round(act.duration_minutes)} min` : "logged"}</span>
                                {act.details?.has_photo && <span>📷 photo</span>}
                              </div>
                            </button>
                          );
                        }
                        const isRun = act.type === "RUNNING";
                        return (
                          <Link
                            key={act.id}
                            href={`/activities/${act.id}?from=calendar&date=${weekData.week_start}`}
                            className={cx("block rounded-xl border p-2.5 transition-colors", isRun ? KIND.run : KIND.gym)}
                          >
                            <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 text-xs font-medium">
                              <span className="truncate">{isRun ? "🏃 Run" : `${(act.split && SPLIT_EMOJI[act.split]) || "🏋️"} Gym`}</span>
                              <span className="tabular shrink-0 text-gray-400">{act.start_time}</span>
                            </div>
                            <h4 className="line-clamp-1 text-sm font-semibold text-white">{act.name}</h4>
                            {isRun && act.details && (
                              <div className="tabular mt-0.5 flex flex-wrap items-center justify-between gap-x-2 text-xs">
                                <span>{act.details.distance_km} km</span>
                                <span className="text-sky-300/80">{act.details.pace}</span>
                              </div>
                            )}
                            {!isRun && act.details && (
                              <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-2 text-xs">
                                <span>{act.details.exercise_count} exercises</span>
                                <span className="text-orange-300/80">{act.details.total_sets} sets</span>
                              </div>
                            )}
                          </Link>
                        );
                      })}

                      {showPlanned && day.planned_run && (
                        <Link href="/runs" className={cx("block rounded-xl border p-2.5 transition-colors", KIND.planned)} title="Planned run (from your run plan)">
                          <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 text-xs font-medium">
                            <span>{day.planned_run.emoji} Planned</span>
                            <span className="text-gray-400">{day.planned_run.sent ? "⌚ on watch" : "not sent"}</span>
                          </div>
                          <h4 className="line-clamp-1 text-sm font-semibold text-white">{day.planned_run.title || day.planned_run.label}</h4>
                          <div className="tabular mt-0.5 flex flex-wrap items-center justify-between gap-x-2 text-xs text-sky-300/80">
                            <span>{day.planned_run.label}</span>
                            <span>
                              {day.planned_run.distance_km
                                ? `~${day.planned_run.distance_km} km`
                                : day.planned_run.estimated_minutes
                                ? `~${day.planned_run.estimated_minutes} min`
                                : ""}
                            </span>
                          </div>
                        </Link>
                      )}

                      {plannedGym && (
                        <Link
                          href={day.is_today ? "/today" : `/plan?date=${day.date}&split=${encodeURIComponent(plannedGym.split)}`}
                          className="block rounded-xl border border-dashed border-orange-400/40 bg-orange-500/[0.04] p-2.5 text-orange-200 transition-colors hover:bg-orange-500/10"
                          title="Planned gym session"
                        >
                          <span className="mb-1 block text-xs font-medium">{plannedGym.emoji} Planned</span>
                          <h4 className="line-clamp-1 text-sm font-semibold text-white">{plannedGym.short}</h4>
                        </Link>
                      )}

                      {!hasActivities && !showPlanned && !plannedGym && (
                        <div className="flex items-center justify-center py-1 text-xs text-gray-500 md:h-20 md:py-0">Rest day</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ============================ MONTH VIEW ============================ */}
      {viewMode === "month" && (
        <section>
          {loading ? (
            <div className="grid grid-cols-7 gap-2">
              {[...Array(35)].map((_, i) => (
                <Skeleton key={i} className="h-24 sm:h-32" />
              ))}
            </div>
          ) : !monthData || !Array.isArray(monthData.weeks) ? null : (
            <div className="card space-y-1.5 p-2 sm:space-y-2 sm:p-4">
              <div className="grid grid-cols-7 gap-1 border-b border-line pb-2 text-center sm:gap-2">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <span key={d} className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                    {d}
                  </span>
                ))}
              </div>

              <div className="space-y-1 sm:space-y-2">
                {monthData.weeks.map((week, wIdx) => (
                  <div key={wIdx}>
                  <WeekTotals week={week} />
                  <div className="grid grid-cols-7 gap-1 sm:gap-2">
                    {week.map((day) => {
                      const hasActivities = day.activities.length > 0;
                      const plan = activityFilter === "all" || activityFilter === "gym" ? todayPlan?.week?.find((d) => d.date === day.date) : undefined;
                      const plannedGym = plan?.gym?.status === "suggested" && !plan.is_past ? plan.gym : null;
                      return (
                        <div
                          key={day.date}
                          className={cx(
                            "flex min-h-[76px] flex-col rounded-lg border p-1 transition-colors sm:min-h-[112px] sm:rounded-xl sm:p-2",
                            day.is_today
                              ? "border-orange-400/50 bg-surface-2"
                              : day.is_current_month
                              ? hasActivities
                                ? "border-line bg-surface-2/60 hover:border-line-strong"
                                : "border-line bg-canvas/50"
                              : "border-transparent bg-canvas/30 opacity-40"
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={cx(
                                "tabular text-xs font-semibold",
                                day.is_today
                                  ? "flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-black sm:h-6 sm:w-6"
                                  : day.is_current_month
                                  ? "text-white"
                                  : "text-gray-500"
                              )}
                            >
                              {day.day_number}
                            </span>
                            {hasActivities && day.activities.length > 1 && (
                              <span className="tabular hidden text-xs text-gray-400 sm:inline">{day.activities.length}</span>
                            )}
                          </div>

                          <div className="mt-1 space-y-1 overflow-hidden">
                            {day.activities.map((act) => {
                              const isRun = act.type === "RUNNING";
                              if (act.type === "MANUAL") {
                                return (
                                  <button
                                    type="button"
                                    key={`m-${act.id}`}
                                    onClick={() => openManual(act.id)}
                                    className={cx("block w-full truncate rounded-md border p-1 text-left text-xs font-medium sm:p-1.5", KIND.manual)}
                                    title={act.name}
                                  >
                                    <span className="flex items-center justify-center gap-1 truncate sm:justify-start">
                                      <span>{act.details?.emoji || "🩺"}</span>
                                      <span className="hidden truncate sm:inline">{act.name}</span>
                                    </span>
                                  </button>
                                );
                              }
                              if (activityFilter === "running") {
                                return (
                                  <Link
                                    key={act.id}
                                    href={`/activities/${act.id}?from=calendar&date=${day.date}`}
                                    className={cx("block w-full rounded-md border px-0.5 py-1 text-center", KIND.run)}
                                    title={`${act.name} (${act.start_time}) - ${act.details?.distance_km} km`}
                                  >
                                    <span className="tabular block text-sm font-semibold leading-none text-sky-100">
                                      {act.details?.distance_km != null ? `${act.details.distance_km}` : "Run"}
                                    </span>
                                    <span className="mt-0.5 block text-xs font-medium leading-none text-sky-400">km</span>
                                  </Link>
                                );
                              }
                              return (
                                <Link
                                  key={act.id}
                                  href={`/activities/${act.id}?from=calendar&date=${day.date}`}
                                  className={cx("block truncate rounded-md border p-1 text-xs font-medium sm:p-1.5", isRun ? KIND.run : KIND.gym)}
                                  title={`${act.name} (${act.start_time})`}
                                >
                                  {isRun ? (
                                    <RunCell km={act.details?.distance_km} />
                                  ) : (
                                    <span className="flex items-center justify-center gap-1 truncate sm:justify-start">
                                      <span>{(act.split && SPLIT_EMOJI[act.split]) || "🏋️"}</span>
                                      <span className="hidden truncate sm:inline">{act.name}</span>
                                    </span>
                                  )}
                                </Link>
                              );
                            })}
                            {day.planned_run && activityFilter !== "gym" && activityFilter !== "manual" && (
                              <Link
                                href="/runs"
                                className={cx("block w-full truncate rounded-md border p-1 text-xs font-medium sm:p-1.5", KIND.planned)}
                                title={`Planned: ${day.planned_run.title || day.planned_run.label}${day.planned_run.sent ? " (on watch)" : ""}`}
                              >
                                <RunCell km={day.planned_run.distance_km} />
                              </Link>
                            )}
                            {plannedGym && (
                              <Link
                                href={day.is_today ? "/today" : `/plan?date=${day.date}&split=${encodeURIComponent(plannedGym.split)}`}
                                className="block w-full rounded-md border border-dashed border-orange-400/40 bg-orange-500/[0.04] p-1 text-center text-xs font-medium text-orange-200 transition-colors hover:bg-orange-500/10 sm:p-1.5 sm:text-left"
                                title={`Planned: ${plannedGym.short}`}
                              >
                                <span className="leading-snug">{plannedGym.emoji}</span>
                                <span className="hidden sm:ml-1 sm:inline">{plannedGym.short}</span>
                              </Link>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  </div>
                ))}
              </div>
              <p className="px-1 pt-1 text-xs text-gray-400">Blue numbers are km. A dashed border is still planned: tap a gym day to see its exercises. Gym is planned one week at a time.</p>
            </div>
          )}
        </section>
      )}

      <ManualSessionModal
        open={manualModal.open}
        sessionId={manualModal.id}
        defaultDate={manualModal.date}
        onClose={() => setManualModal({ open: false })}
        onChanged={() => loadData(selectedDate, viewMode, activityFilter)}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-gray-400">Loading your training log…</div>}>
      <DashboardContent />
    </Suspense>
  );
}
