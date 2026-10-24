"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Flame,
  Clock,
  Dumbbell,
  Trophy,
  Activity as ActivityIcon,
  ArrowRight,
  Zap,
  RotateCcw,
  CalendarDays,
  Filter,
  RefreshCw,
  Plus,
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

/** Month chips from Jul 2025 to the current month (date = first Monday, so week view lands inside the month). */
function buildMonthChips() {
  const chips: { label: string; date: string; monthKey: string }[] = [];
  const now = new Date();
  const cursor = new Date(2025, 6, 1);
  while (cursor.getFullYear() < now.getFullYear() || (cursor.getFullYear() === now.getFullYear() && cursor.getMonth() <= now.getMonth())) {
    const firstMonday = new Date(cursor);
    while (firstMonday.getDay() !== 1) firstMonday.setDate(firstMonday.getDate() + 1);
    chips.push({
      label: cursor.toLocaleDateString("en-US", { month: "short", year: "numeric" }),
      date: localISODate(firstMonday),
      monthKey: `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`,
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return chips.reverse(); // newest first
}

const HISTORICAL_MONTHS = buildMonthChips();

function DashboardContent() {
  const searchParams = useSearchParams();
  const queryDate = searchParams.get("date");
  const queryView = searchParams.get("view") as "week" | "month" | null;
  const queryFilter = searchParams.get("type") as CalendarFilter | null;

  const [viewMode, setViewMode] = useState<"week" | "month">(queryView || "week");
  const [activityFilter, setActivityFilter] = useState<CalendarFilter>(queryFilter || "all");
  const [selectedDate, setSelectedDate] = useState<string | undefined>(queryDate || undefined);

  const [weekData, setWeekData] = useState<WeekCalendarResponse | null>(null);
  const [monthData, setMonthData] = useState<MonthCalendarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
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
      await triggerGarminSync();
      await loadData(selectedDate, viewMode, activityFilter);
    } catch (err: any) {
      console.error("Sync error:", err);
    } finally {
      setSyncing(false);
    }
  };

  const loadData = async (dateStr?: string, view?: "week" | "month", filter?: CalendarFilter) => {
    try {
      setLoading(true);
      setError(null);
      const curView = view || viewMode;
      const curFilter = filter || activityFilter;

      if (curView === "week") {
        const data = await fetchWeekCalendar(dateStr, curFilter);
        setWeekData(data);
      } else {
        const data = await fetchMonthCalendar(dateStr, curFilter);
        setMonthData(data);
      }
    } catch (err: any) {
      console.error(err);
      setError("Unable to connect to the Garmin Analytics backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedDate, viewMode, activityFilter);
  }, [selectedDate, viewMode, activityFilter]);

  // Sync state if URL query params change
  useEffect(() => {
    if (queryDate && queryDate !== selectedDate) {
      setSelectedDate(queryDate);
    }
  }, [queryDate]);

  const updateUrlParams = (newDate?: string, newView?: "week" | "month", newFilter?: CalendarFilter) => {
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

  const handleViewToggle = (mode: "week" | "month") => {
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

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      <VisitorWelcome />

      {/* Header & Controls Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400 tracking-wider uppercase mb-1">
            <Zap className="w-3.5 h-3.5" />
            <span>Training Dashboard</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white">
            MY TRAINING
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Historical workout analytics, progressive overload tracking, and dual calendar view.
          </p>
        </div>

        {/* View Mode & Activity Type Filter Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Toggle: Week vs Month */}
          <div className="flex items-center bg-[#12151D] p-1 rounded-2xl border border-white/10 shadow-md">
            <button
              onClick={() => handleViewToggle("week")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                viewMode === "week"
                  ? "bg-cyan-500 text-black shadow-md shadow-cyan-500/20"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Week View</span>
            </button>
            <button
              onClick={() => handleViewToggle("month")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                viewMode === "month"
                  ? "bg-cyan-500 text-black shadow-md shadow-cyan-500/20"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Month View</span>
            </button>
          </div>

          {/* Activity Type Filter: All / Running / Gym */}
          <div className="flex items-center bg-[#12151D] p-1 rounded-2xl border border-white/10 shadow-md">
            <button
              onClick={() => handleFilterToggle("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activityFilter === "all"
                  ? "bg-white/20 text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              All
            </button>
            <button
              onClick={() => handleFilterToggle("running")}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activityFilter === "running"
                  ? "bg-cyan-500/30 text-cyan-300 border border-cyan-500/40"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <span>🏃</span>
              <span>Running</span>
            </button>
            <button
              onClick={() => handleFilterToggle("gym")}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activityFilter === "gym"
                  ? "bg-orange-500/30 text-orange-300 border border-orange-500/40"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <span>🏋️</span>
              <span>Gym</span>
            </button>
            <button
              onClick={() => handleFilterToggle("manual")}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activityFilter === "manual"
                  ? "bg-violet-500/30 text-violet-200 border border-violet-500/40"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <span>🩺</span>
              <span className="hidden sm:inline">Therapy</span>
            </button>
          </div>

          {/* Add a manual training (therapy / strengthening / mobility) */}
          {owner && (
            <button
              onClick={() => openManual(null, localISODate())}
              className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-violet-500 hover:bg-violet-400 text-black text-xs font-black shadow-lg shadow-violet-500/20 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add training</span>
            </button>
          )}
        </div>
      </div>

      {/* Date Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#12151D] p-3 rounded-2xl border border-white/10 shadow-lg">
        {/* Previous / Current Label / Next */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              if (viewMode === "week" && weekData) navigateToDate(weekData.prev_week_date);
              if (viewMode === "month" && monthData) navigateToDate(monthData.prev_month_date);
            }}
            className="p-2.5 hover:bg-white/10 rounded-xl text-gray-400 hover:text-white transition-colors active:scale-95"
            title={viewMode === "week" ? "Previous Week" : "Previous Month"}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="px-3 py-1 text-center min-w-[150px] sm:min-w-[190px]">
            <span className="text-[10px] font-bold uppercase text-cyan-400 block tracking-wider">
              {isCurrentSelection ? (viewMode === "week" ? "Current Week" : "Current Month") : "Selected Period"}
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-white whitespace-nowrap">
              {viewMode === "week" ? weekData?.week_label || "..." : monthData?.month_label || "..."}
            </span>
          </div>

          <button
            onClick={() => {
              if (viewMode === "week" && weekData) navigateToDate(weekData.next_week_date);
              if (viewMode === "month" && monthData) navigateToDate(monthData.next_month_date);
            }}
            className="p-2.5 hover:bg-white/10 rounded-xl text-gray-400 hover:text-white transition-colors active:scale-95"
            title={viewMode === "week" ? "Next Week" : "Next Month"}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Quick jump to Today / Reset */}
        <div className="flex items-center gap-2">
          {!isCurrentSelection && (
            <button
              onClick={() => navigateToDate(undefined)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 transition-all active:scale-95 shadow-sm"
              title="Jump to current date"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{viewMode === "week" ? "Current Week" : "Current Month"}</span>
            </button>
          )}

          {/* Date Picker Input */}
          <div className="flex items-center gap-1.5 bg-[#0A0C10] px-2.5 py-1.5 rounded-xl border border-white/10">
            <CalendarIcon className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <input
              type="date"
              value={
                viewMode === "week"
                  ? weekData?.week_start || ""
                  : monthData?.first_day || ""
              }
              min="2025-07-07"
              max={localISODate()}
              onChange={(e) => {
                if (e.target.value) navigateToDate(e.target.value);
              }}
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer"
              title="Pick specific date"
            />
          </div>

          {/* Quick Sync Button */}
          {owner && <button
            onClick={handleQuickSync}
            disabled={syncing}
            className="flex items-center gap-1.5 bg-[#0A0C10] hover:bg-cyan-500/10 px-2.5 py-1.5 rounded-xl border border-white/10 hover:border-cyan-500/40 text-xs font-bold text-gray-300 hover:text-cyan-300 transition-all active:scale-95 disabled:opacity-50"
            title="Sync latest activities from Garmin Connect"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin text-cyan-400" : "text-gray-400"}`} />
            <span className="hidden sm:inline">{syncing ? "Syncing..." : "Sync"}</span>
          </button>}
        </div>
      </div>

      {/* Historical Month Quick-Jump Chips (Jul 2025 - Present) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <span className="text-xs text-gray-400 font-semibold px-1 flex items-center gap-1.5 shrink-0">
          <CalendarIcon className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Month:</span>
        </span>
        {HISTORICAL_MONTHS.map((m) => {
          const currentRef =
            viewMode === "week"
              ? weekData?.days?.[3]?.date || weekData?.week_start
              : monthData?.first_day;
          const isSelected = currentRef?.startsWith(m.monthKey);
          return (
            <button
              key={m.date}
              onClick={() => navigateToDate(m.date)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all active:scale-95 ${
                isSelected
                  ? "bg-cyan-500 text-black shadow-md shadow-cyan-500/20 font-black"
                  : "bg-[#12151D] text-gray-300 hover:text-white hover:bg-white/10 border border-white/5"
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-800/50 text-red-300 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={() => loadData(selectedDate, viewMode, activityFilter)}
            className="px-3 py-1 rounded bg-red-800/40 hover:bg-red-800/60 text-xs font-medium"
          >
            Retry
          </button>
        </div>
      )}

      {/* TODAY'S TRAINING SUGGESTION */}
      {todayPlan && (
        <Link
          href={todayPlan.suggested_split ? `/today?split=${todayPlan.suggested_split}` : "/today"}
          className="block rounded-3xl border border-orange-500/30 bg-gradient-to-r from-orange-500/15 via-[#161A24] to-[#12151D] p-4 sm:p-5 hover:border-orange-400/60 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-orange-500/20 flex items-center justify-center text-2xl shrink-0">
              {todayPlan.trained_today.length > 0 ? "✅" : todayPlan.suggested_split ? SPLIT_EMOJI[todayPlan.suggested_split] || "🏋️" : "🎉"}
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-orange-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Today&apos;s suggestion
              </span>
              <span className="block text-base sm:text-lg font-black text-white truncate">
                {todayPlan.trained_today.length > 0
                  ? `Done today: ${todayPlan.trained_today.map((t) => t.name).join(", ")}`
                  : todayPlan.suggested_split
                  ? todayPlan.splits.find((x) => x.key === todayPlan.suggested_split)?.label
                  : "All gym days done this week"}
              </span>
              <span className="block text-[11px] text-gray-400">
                {todayPlan.done_count}/{todayPlan.total_splits} gym days this week ·{" "}
                {todayPlan.pending.length > 0 ? "tap to see your weights & reps" : "rest or run 🏃"}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-1">
              {todayPlan.splits.map((x) => (
                <span
                  key={x.key}
                  title={x.label}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm ${
                    x.done_this_week ? "bg-emerald-500/20" : x.is_suggested ? "bg-orange-500/25 ring-1 ring-orange-400/60" : "bg-white/5 opacity-50"
                  }`}
                >
                  {x.emoji}
                </span>
              ))}
            </div>
            <ArrowRight className="w-5 h-5 text-orange-300 shrink-0" />
          </div>
        </Link>
      )}

      {/* TOP METRIC CARDS */}
      {activeSummary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-4">
          {/* Card 1: Workouts */}
          <div className="bg-[#12151D] p-3 sm:p-4 rounded-2xl border border-white/5 shadow-md flex flex-col justify-between">
            <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
              <span>Workouts</span>
              <ActivityIcon className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-white">
                {activeSummary.total_workouts}
              </span>
              <span className="text-[11px] text-gray-400 block mt-0.5">
                {viewMode === "week" ? "this week" : "this month"}
              </span>
            </div>
          </div>

          {/* Card 2: Running Distance */}
          <div className="bg-[#12151D] p-3 sm:p-4 rounded-2xl border border-cyan-500/20 shadow-md flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-cyan-500" />
            <div className="flex items-center justify-between text-cyan-400 text-xs font-medium">
              <span>Distance</span>
              <span className="text-xs">🏃</span>
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-white">
                {activeSummary.running_km} <span className="text-sm font-normal text-cyan-300">km</span>
              </span>
              <span className="text-[11px] text-cyan-300/80 block mt-0.5 truncate">
                {activeSummary.running_workouts} {activeSummary.running_workouts === 1 ? "run" : "runs"} ({viewMode === "week" ? "week" : "month"})
              </span>
            </div>
          </div>

          {/* Card 3: Gym Days (Custom metric requested by user) */}
          <div className="bg-[#12151D] p-3 sm:p-4 rounded-2xl border border-orange-500/20 shadow-md flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-orange-500" />
            <div className="flex items-center justify-between text-orange-400 text-xs font-medium">
              <span>Gym Days</span>
              <Dumbbell className="w-4 h-4 text-orange-400" />
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-white">
                {activeSummary.gym_days ?? 0}{" "}
                <span className="text-sm font-normal text-orange-300">
                  {activeSummary.gym_days === 1 ? "day" : "days"}
                </span>
              </span>
              <span className="text-[11px] text-orange-300/80 block mt-0.5 truncate">
                {activeSummary.gym_workouts} {activeSummary.gym_workouts === 1 ? "session" : "sessions"} ({viewMode === "week" ? "week" : "month"})
              </span>
            </div>
          </div>

          {/* Card 4: Active Time */}
          <div className="bg-[#12151D] p-3 sm:p-4 rounded-2xl border border-white/5 shadow-md flex flex-col justify-between">
            <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
              <span>Active Time</span>
              <Clock className="w-4 h-4 text-purple-400" />
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-white">
                {activeSummary.total_minutes !== undefined && viewMode === "week"
                  ? `${Math.round(activeSummary.total_minutes)} min`
                  : `${activeSummary.total_hours} hrs`}
              </span>
              <span className="text-[11px] text-gray-400 block mt-0.5">
                {viewMode === "week" ? `${activeSummary.total_hours} hrs total` : "total active"}
              </span>
            </div>
          </div>

          {/* Card 5: Calories */}
          <div className="bg-[#12151D] p-3 sm:p-4 rounded-2xl border border-white/5 shadow-md flex flex-col justify-between">
            <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
              <span>Calories</span>
              <Flame className="w-4 h-4 text-rose-400" />
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-white">
                {activeSummary.total_calories?.toLocaleString() ?? 0}
              </span>
              <span className="text-[11px] text-gray-400 block mt-0.5">kcal burned</span>
            </div>
          </div>

          {/* Card 6: Therapy / manual sessions */}
          <button
            type="button"
            onClick={() => handleFilterToggle(activityFilter === "manual" ? "all" : "manual")}
            className="text-left bg-[#12151D] p-3 sm:p-4 rounded-2xl border border-violet-500/20 shadow-md flex flex-col justify-between relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-violet-500" />
            <div className="flex items-center justify-between text-violet-300 text-xs font-medium">
              <span>Therapy</span>
              <span className="text-xs">🩺</span>
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-white">{activeSummary.manual_sessions ?? 0}</span>
              <span className="text-[11px] text-violet-300/80 block mt-0.5">
                {(activeSummary.manual_sessions ?? 0) === 1 ? "session" : "sessions"} logged
              </span>
            </div>
          </button>
        </div>
      )}

      {/* ============================================================== */}
      {/* 1. WEEK VIEW: 7 Detailed Columns (Monday to Sunday) */}
      {/* ============================================================== */}
      {viewMode === "week" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-cyan-400" />
              <span>Weekly Calendar (Monday — Sunday)</span>
            </h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
              {[...Array(7)].map((_, i) => (
                <div key={i} className="h-64 bg-[#12151D] rounded-2xl animate-pulse border border-white/5" />
              ))}
            </div>
          ) : !weekData || !Array.isArray(weekData.days) ? null : (
            <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
              {weekData.days.map((day) => {
                const hasActivities = day.activities.length > 0;
                return (
                  <div
                    key={day.date}
                    className={`rounded-2xl p-3 sm:p-4 flex flex-col justify-between transition-all md:min-h-[260px] ${
                      day.is_today
                        ? "bg-[#161B26] border-2 border-cyan-500/40 shadow-lg shadow-cyan-500/5"
                        : hasActivities
                        ? "bg-[#12151D] border border-white/10 hover:border-white/20 shadow-sm"
                        : "bg-[#0E1118]/60 border border-white/5 opacity-75"
                    }`}
                  >
                    <div>
                      {/* Day Header */}
                      <div className={`flex items-center justify-between ${hasActivities ? "pb-2 mb-3 border-b border-white/5" : "pb-1 mb-1 md:pb-2 md:mb-3 md:border-b md:border-white/5"}`}>
                        <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                          {day.day_name.slice(0, 3)}
                        </span>
                        <div className="flex items-center gap-1">
                          {owner && (
                            <button
                              type="button"
                              onClick={() => openManual(null, day.date)}
                              className="w-6 h-6 rounded-lg flex items-center justify-center text-gray-600 hover:text-violet-300 hover:bg-violet-500/10 transition-colors"
                              title="Add therapy / other training on this day"
                              aria-label="Add training on this day"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <span
                            className={`w-7 h-7 flex items-center justify-center rounded-full text-xs font-black ${
                              day.is_today
                                ? "bg-cyan-500 text-black shadow-md shadow-cyan-500/30"
                                : "text-white"
                            }`}
                          >
                            {day.day_number}
                          </span>
                        </div>
                      </div>

                      {/* List of Activities for this day */}
                      <div className="space-y-2">
                        {day.activities.map((act) => {
                          if (act.type === "MANUAL") {
                            return (
                              <button
                                type="button"
                                key={`m-${act.id}`}
                                onClick={() => openManual(act.id)}
                                className="block w-full text-left p-2.5 rounded-xl border bg-violet-950/40 hover:bg-violet-950/70 border-violet-700/40 text-violet-200 transition-all active:scale-[0.98]"
                              >
                                <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                                  <span className="flex items-center gap-1">
                                    {act.details?.emoji || "🩺"} {act.details?.category_label || "Therapy"}
                                  </span>
                                  <span className="text-gray-400 font-mono text-[10px]">{act.start_time}</span>
                                </div>
                                <h4 className="text-xs font-bold text-white line-clamp-1 mb-1">{act.name}</h4>
                                <div className="flex items-center justify-between text-[11px] text-violet-300">
                                  <span>{act.duration_minutes ? `${Math.round(act.duration_minutes)} min` : "logged"}</span>
                                  {act.details?.has_photo && <span className="text-[10px]">📷 photo</span>}
                                </div>
                              </button>
                            );
                          }
                          const isRun = act.type === "RUNNING";
                          return (
                            <Link
                              key={act.id}
                              href={`/activities/${act.id}?from=calendar&date=${weekData.week_start}`}
                              className={`block p-2.5 rounded-xl border transition-colors active:scale-[0.98] ${
                                isRun
                                  ? "bg-cyan-950/40 hover:bg-cyan-950/70 border-cyan-800/40 text-cyan-200"
                                  : "bg-orange-950/40 hover:bg-orange-950/70 border-orange-800/40 text-orange-200"
                              }`}
                            >
                              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                                <span className="flex items-center gap-1">
                                  {isRun ? "🏃 Run" : `${(act.split && SPLIT_EMOJI[act.split]) || "🏋️"} Gym`}
                                </span>
                                <span className="text-gray-400 font-mono text-[10px]">
                                  {act.start_time}
                                </span>
                              </div>

                              <h4 className="text-xs font-bold text-white line-clamp-1 mb-1">
                                {act.name}
                              </h4>

                              <div className="text-[11px] text-gray-300 font-medium">
                                {isRun && act.details && (
                                  <div className="flex items-center justify-between text-cyan-300">
                                    <span>{act.details.distance_km} km</span>
                                    <span className="font-mono text-[10px] text-cyan-400">{act.details.pace}</span>
                                  </div>
                                )}
                                {!isRun && act.details && (
                                  <div className="flex items-center justify-between text-orange-300">
                                    <span>{act.details.exercise_count} exercises</span>
                                    <span className="text-[10px] text-orange-400">{act.details.total_sets} sets</span>
                                  </div>
                                )}
                              </div>
                            </Link>
                          );
                        })}

                        {day.planned_run && activityFilter !== "gym" && activityFilter !== "manual" && (
                          <Link
                            href="/runs"
                            className="block p-2.5 rounded-xl border border-dashed border-cyan-700/50 bg-cyan-950/15 hover:bg-cyan-950/40 text-cyan-200 transition-colors"
                            title="Planned run (pasted in Run plan)"
                          >
                            <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                              <span>{day.planned_run.emoji} Planned</span>
                              <span className="text-[10px] text-gray-400">{day.planned_run.sent ? "⌚ on watch" : "not sent"}</span>
                            </div>
                            <h4 className="text-xs font-bold text-white line-clamp-1 mb-1">
                              {day.planned_run.title || day.planned_run.label}
                            </h4>
                            <div className="flex items-center justify-between text-[11px] text-cyan-300/80">
                              <span>{day.planned_run.label}</span>
                              <span className="font-mono text-[10px]">
                                {day.planned_run.distance_km ? `~${day.planned_run.distance_km} km` : day.planned_run.estimated_minutes ? `~${day.planned_run.estimated_minutes} min` : ""}
                              </span>
                            </div>
                          </Link>
                        )}

                        {!hasActivities && !(day.planned_run && activityFilter !== "gym" && activityFilter !== "manual") && (
                          <div className="md:h-20 flex items-center justify-center text-[11px] text-gray-600 italic">
                            Rest Day
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. MONTH VIEW: Full Calendar Grid (Mon to Sun) */}
      {/* ============================================================== */}
      {viewMode === "month" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-cyan-400" />
              <span>Monthly Calendar ({monthData?.month_label || "..."})</span>
            </h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-7 gap-2">
              {[...Array(35)].map((_, i) => (
                <div key={i} className="h-24 sm:h-32 bg-[#12151D] rounded-2xl animate-pulse border border-white/5" />
              ))}
            </div>
          ) : !monthData || !Array.isArray(monthData.weeks) ? null : (
            <div className="bg-[#12151D] rounded-2xl sm:rounded-3xl p-2 sm:p-5 border border-white/10 shadow-xl space-y-1.5 sm:space-y-2">
              {/* Day of week headers */}
              <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center pb-2 border-b border-white/5">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <span key={d} className="text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider">
                    {d}
                  </span>
                ))}
              </div>

              {/* Weeks Grid */}
              <div className="space-y-1 sm:space-y-2">
                {monthData.weeks.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-cols-7 gap-1 sm:gap-2">
                    {week.map((day) => {
                      const hasActivities = day.activities.length > 0;
                      return (
                        <div
                          key={day.date}
                          className={`rounded-xl sm:rounded-2xl p-1 sm:p-2.5 min-h-[75px] sm:min-h-[110px] flex flex-col justify-between transition-all border ${
                            day.is_today
                              ? "bg-[#161B26] border-cyan-500/50 shadow-md shadow-cyan-500/5"
                              : day.is_current_month
                              ? hasActivities
                                ? "bg-[#181D29]/70 border-white/10 hover:border-white/20"
                                : "bg-[#0E1118]/60 border-white/5"
                              : "bg-[#0A0C10]/40 border-transparent opacity-40"
                          }`}
                        >
                          {/* Day Number */}
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-[10px] sm:text-xs font-bold ${
                                day.is_today
                                  ? "w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-cyan-500 text-black flex items-center justify-center font-black text-[10px] sm:text-xs"
                                  : day.is_current_month
                                  ? "text-white"
                                  : "text-gray-500"
                              }`}
                            >
                              {day.day_number}
                            </span>
                            {hasActivities && (
                              <span className="text-[9px] sm:text-[10px] text-gray-400 font-mono hidden sm:inline">
                                {day.activities.length}
                              </span>
                            )}
                          </div>

                          {/* Activity Chips inside day cell */}
                          <div className="space-y-1 mt-1 overflow-hidden">
                            {day.activities.map((act) => {
                              const isRun = act.type === "RUNNING";
                              if (act.type === "MANUAL") {
                                return (
                                  <button
                                    type="button"
                                    key={`m-${act.id}`}
                                    onClick={() => openManual(act.id)}
                                    className="block w-full p-1 sm:p-1.5 rounded-lg text-[10px] sm:text-[11px] font-semibold truncate bg-violet-950/70 text-violet-200 border border-violet-700/40 text-left"
                                    title={act.name}
                                  >
                                    <div className="flex items-center justify-center sm:justify-start gap-1 truncate">
                                      <span className="text-[9px] sm:text-[10px]">{act.details?.emoji || "🩺"}</span>
                                      <span className="truncate hidden sm:inline">{act.name}</span>
                                    </div>
                                  </button>
                                );
                              }
                              if (activityFilter === "running") {
                                return (
                                  <Link
                                    key={act.id}
                                    href={`/activities/${act.id}?from=calendar&date=${day.date}`}
                                    className="block w-full py-0.5 sm:py-1 px-0.5 bg-gradient-to-b from-cyan-500/30 to-cyan-500/15 hover:from-cyan-500/40 hover:to-cyan-500/25 text-cyan-200 border border-cyan-500/50 rounded-md sm:rounded-lg text-center shadow-sm transition-colors active:scale-95"
                                    title={`${act.name} (${act.start_time}) - ${act.details?.distance_km} km`}
                                  >
                                    <div className="flex flex-col items-center justify-center leading-none py-0.5">
                                      <span className="text-[11px] sm:text-xs font-black text-cyan-100 tracking-tight">
                                        {act.details?.distance_km != null ? `${act.details.distance_km}` : "Run"}
                                      </span>
                                      <span className="text-[7.5px] sm:text-[9px] uppercase font-bold text-cyan-400 mt-0.5">km</span>
                                    </div>
                                  </Link>
                                );
                              }

                              return (
                                <Link
                                  key={act.id}
                                  href={`/activities/${act.id}?from=calendar&date=${day.date}`}
                                  className={`block p-1 sm:p-1.5 rounded-lg text-[10px] sm:text-[11px] font-semibold truncate transition-colors hover:brightness-125 ${
                                    isRun
                                      ? "bg-cyan-950/70 text-cyan-300 border border-cyan-800/40"
                                      : "bg-orange-950/70 text-orange-300 border border-orange-800/40"
                                  }`}
                                  title={`${act.name} (${act.start_time})`}
                                >
                                  {isRun ? (
                                    <div className="flex items-center justify-center sm:justify-between gap-0.5 truncate">
                                      <span className="text-[9px] sm:text-[10px]">🏃</span>
                                      <span className="font-bold text-[10px] sm:text-[11px] text-cyan-200 truncate">
                                        {act.details?.distance_km ? `${act.details.distance_km}k` : "Run"}
                                      </span>
                                    </div>
                                  ) : (
                                    <div className="flex items-center justify-center sm:justify-start gap-1 truncate">
                                      <span className="text-[9px] sm:text-[10px]">{(act.split && SPLIT_EMOJI[act.split]) || "🏋️"}</span>
                                      <span className="truncate hidden sm:inline">{act.name}</span>
                                    </div>
                                  )}
                                </Link>
                              );
                            })}
                            {day.planned_run && activityFilter !== "gym" && activityFilter !== "manual" && (
                              <Link
                                href="/runs"
                                className="block w-full p-1 sm:p-1.5 rounded-lg text-[10px] sm:text-[11px] font-semibold truncate border border-dashed border-cyan-700/60 text-cyan-300/90 bg-cyan-950/20 hover:bg-cyan-950/50"
                                title={`Planned: ${day.planned_run.title || day.planned_run.label}${day.planned_run.sent ? " (on watch)" : ""}`}
                              >
                                <div className="flex items-center justify-center sm:justify-start gap-1 truncate">
                                  <span className="text-[9px] sm:text-[10px]">{day.planned_run.emoji}</span>
                                  <span className="truncate hidden sm:inline">
                                    {day.planned_run.distance_km ? `${day.planned_run.distance_km}k` : day.planned_run.label}
                                  </span>
                                </div>
                              </Link>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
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
    <Suspense
      fallback={
        <div className="p-8 text-center text-gray-400">Loading training dashboard...</div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
