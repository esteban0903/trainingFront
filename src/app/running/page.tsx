"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Footprints,
  Trophy,
  Flame,
  Heart,
  Clock,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  ArrowRight,
  Filter,
  Search,
  Zap,
  Activity,
  ChevronRight,
  ShieldAlert,
  BarChart3,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import {
  fetchRunningAnalytics,
  RunningAnalyticsResponse,
  DistanceBracketItem,
  WeeklyWorkloadItem,
  MonthlyWorkloadItem,
  RunLogItem,
} from "@/lib/api";

export default function RunningAnalyticsPage() {
  const [data, setData] = useState<RunningAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [selectedBracket, setSelectedBracket] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"weekly" | "monthly">("weekly");

  // Workload Filters
  const [selectedYear, setSelectedYear] = useState<string>("ALL");
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetchRunningAnalytics();
        setData(res);
      } catch (err: any) {
        console.error("Failed to fetch running analytics:", err);
        setError("Unable to load running analytics. Check backend connectivity.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // Compute available years from monthly workload
  const availableYears = useMemo(() => {
    if (!data?.monthly_workload) return [];
    const years = Array.from(
      new Set(data.monthly_workload.map((m) => String(m.year || "")).filter(Boolean))
    );
    return years.sort().reverse();
  }, [data]);

  // Compute available months from weekly workload (for month multi-filter)
  const availableMonths = useMemo(() => {
    if (!data?.weekly_workload) return [];
    const map = new Map<string, string>();
    for (const w of data.weekly_workload) {
      if (w.month_key) {
        const label = w.month_name && w.year ? `${w.month_name.slice(0, 3)} ${w.year}` : w.month_key;
        map.set(w.month_key, label);
      }
    }
    return Array.from(map.entries())
      .map(([key, label]) => ({ key, label }))
      .reverse();
  }, [data]);

  const toggleMonth = (monthKey: string) => {
    setSelectedMonths((prev) =>
      prev.includes(monthKey) ? prev.filter((m) => m !== monthKey) : [...prev, monthKey]
    );
  };

  const clearMonths = () => {
    setSelectedMonths([]);
  };

  if (loading) {
    return (
      <div className="space-y-8 animate-fadeIn max-w-7xl mx-auto">
        <div className="h-20 bg-[#12151D] rounded-3xl animate-pulse border border-white/5" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="h-28 bg-[#12151D] rounded-2xl animate-pulse border border-white/5" />
          ))}
        </div>
        <div className="h-72 bg-[#12151D] rounded-3xl animate-pulse border border-white/5" />
        <div className="h-96 bg-[#12151D] rounded-3xl animate-pulse border border-white/5" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-12 text-center bg-[#12151D] rounded-3xl border border-white/10 max-w-2xl mx-auto">
        <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Error Loading Running Analytics</h2>
        <p className="text-gray-400 text-sm mb-6">{error || "No data received."}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold transition-all"
        >
          Retry
        </button>
      </div>
    );
  }

  const { summary, distance_brackets, weekly_workload, monthly_workload, history } = data;

  // Selected Bracket Data for Comparative Runs
  const selectedBracketData = distance_brackets.find((b) => b.bracket === selectedBracket);

  // Filtered Weeks
  const filteredWeeks = (() => {
    if (selectedMonths.length > 0) {
      return weekly_workload.filter((w) => w.month_key && selectedMonths.includes(w.month_key));
    }
    // Default to last 16 weeks if no specific month selected
    return weekly_workload.slice(-16);
  })();

  // Filtered Months
  const filteredMonths = (() => {
    if (selectedYear !== "ALL") {
      return monthly_workload.filter((m) => String(m.year) === selectedYear);
    }
    return monthly_workload;
  })();

  // Filtered History
  const filteredHistory = history.filter((run) => {
    const matchesBracket =
      selectedBracket === "ALL" || run.distance_bracket === selectedBracket;
    const matchesSearch =
      searchQuery.trim() === "" ||
      run.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      run.date.includes(searchQuery);
    return matchesBracket && matchesSearch;
  });

  return (
    <div className="space-y-8 animate-fadeIn max-w-7xl mx-auto pb-12">
      {/* 1. HEADER & OVERVIEW */}
      <div className="bg-[#12151D] p-6 sm:p-8 rounded-3xl border border-white/5 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-xs font-black px-3 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider flex items-center gap-1.5">
              <Footprints className="w-3.5 h-3.5" />
              Running Analytics
            </span>
            <span className="text-xs text-gray-400 font-medium">
              Coach & Performance Hub • 109 Activities
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
            Running Performance & Workload
          </h1>

          <p className="text-xs text-gray-400 mt-2 max-w-2xl leading-relaxed">
            Comprehensive physiological analysis for your coach: distance category brackets, Personal Records (PRs),
            weekly & monthly workload progression, and injury risk overload alerts based on the 10% rule.
          </p>
        </div>

        {/* Coach Status Badge */}
        <div className="bg-[#0A0C10] p-4 rounded-2xl border border-white/5 shrink-0 min-w-[240px]">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">
            Coach Overload Assessment
          </span>
          <div className="flex items-center gap-2">
            {summary.workload_status === "BALANCED_PROGRESSION" && (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <span className="text-sm font-black text-emerald-400 block leading-tight">
                    Balanced Load
                  </span>
                  <span className="text-[11px] text-gray-400">Low injury risk (≤ 10% surges)</span>
                </div>
              </>
            )}
            {summary.workload_status === "MODERATE_OVERLOAD" && (
              <>
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <span className="text-sm font-black text-amber-400 block leading-tight">
                    Moderate Overload
                  </span>
                  <span className="text-[11px] text-gray-400">10-20% weekly increase noted</span>
                </div>
              </>
            )}
            {summary.workload_status === "HIGH_INJURY_RISK" && (
              <>
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                <div>
                  <span className="text-sm font-black text-rose-400 block leading-tight">
                    High Injury Risk
                  </span>
                  <span className="text-[11px] text-gray-400">&gt;20% consecutive spikes</span>
                </div>
              </>
            )}
            {summary.workload_status === "NO_DATA" && (
              <span className="text-sm text-gray-400 font-medium">No running data</span>
            )}
          </div>
        </div>
      </div>

      {/* 2. SUMMARY STATS TILES */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Total Mileage */}
        <div className="bg-[#12151D] p-4 rounded-2xl border border-white/5 shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs font-semibold">
            <span>Total Distance</span>
            <Footprints className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-white">
              {summary.total_distance_km} <span className="text-sm font-normal text-emerald-400">km</span>
            </span>
            <span className="text-[11px] text-gray-400 block mt-0.5">
              across {summary.total_runs} runs
            </span>
          </div>
        </div>

        {/* Total Time */}
        <div className="bg-[#12151D] p-4 rounded-2xl border border-white/5 shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs font-semibold">
            <span>Active Time</span>
            <Clock className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-white">
              {summary.total_duration_hours} <span className="text-sm font-normal text-cyan-300">hrs</span>
            </span>
            <span className="text-[11px] text-gray-400 block mt-0.5">
              {(summary.total_calories || 0).toLocaleString()} kcal
            </span>
          </div>
        </div>

        {/* All-Time Best Pace */}
        <div className="bg-[#12151D] p-4 rounded-2xl border border-white/5 shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs font-semibold">
            <span>Fastest Pace</span>
            <Zap className="w-4 h-4 text-yellow-400" />
          </div>
          <div className="mt-3">
            <span className="text-xl sm:text-2xl font-black text-white">
              {summary.all_time_best_pace || "-:--"}
            </span>
            {summary.all_time_best_pace_activity_id ? (
              <Link
                href={`/activities/${summary.all_time_best_pace_activity_id}`}
                className="text-[11px] text-cyan-400 hover:underline block mt-0.5 truncate"
              >
                View record run →
              </Link>
            ) : (
              <span className="text-[11px] text-gray-500 block mt-0.5">all-time record</span>
            )}
          </div>
        </div>

        {/* Longest Single Run */}
        <div className="bg-[#12151D] p-4 rounded-2xl border border-white/5 shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs font-semibold">
            <span>Longest Run</span>
            <Trophy className="w-4 h-4 text-orange-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-white">
              {summary.longest_run_km} <span className="text-sm font-normal text-orange-300">km</span>
            </span>
            <span className="text-[11px] text-gray-400 block mt-0.5 truncate">
              {summary.longest_run_date || "single session"}
            </span>
          </div>
        </div>

        {/* Peak Weekly Mileage */}
        <div className="bg-[#12151D] p-4 rounded-2xl border border-white/5 shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs font-semibold">
            <span>Peak Week</span>
            <TrendingUp className="w-4 h-4 text-purple-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-white">
              {summary.peak_weekly_km} <span className="text-sm font-normal text-purple-300">km</span>
            </span>
            <span className="text-[11px] text-gray-400 block mt-0.5 truncate">
              {summary.peak_week_label || "single week"}
            </span>
          </div>
        </div>

        {/* Peak Monthly Mileage */}
        <div className="bg-[#12151D] p-4 rounded-2xl border border-white/5 shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs font-semibold">
            <span>Peak Month</span>
            <Calendar className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-white">
              {summary.peak_monthly_km} <span className="text-sm font-normal text-rose-300">km</span>
            </span>
            <span className="text-[11px] text-gray-400 block mt-0.5 truncate">
              {summary.peak_month_label || "single month"}
            </span>
          </div>
        </div>
      </div>

      {/* 3. DISTANCE BRACKETS & COMPARATIVE VIEW */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <span>Distance Categories & Personal Records (PRs)</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Select any category to inspect the PR and compare all recorded runs in order.
            </p>
          </div>

          {/* Quick Filter Reset */}
          {selectedBracket !== "ALL" && (
            <button
              onClick={() => setSelectedBracket("ALL")}
              className="text-xs font-bold text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 px-3 py-1.5 rounded-xl border border-cyan-500/30 transition-all self-start sm:self-auto flex items-center gap-1.5"
            >
              <span>Reset filter (Showing {selectedBracket})</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Distance Bracket Cards Grid (10 brackets) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {distance_brackets.map((b) => {
            const isSelected = selectedBracket === b.bracket;
            return (
              <div
                key={b.bracket}
                onClick={() => setSelectedBracket(isSelected ? "ALL" : b.bracket)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between hover:scale-[1.02] active:scale-95 ${
                  isSelected
                    ? "bg-[#182030] border-cyan-500 shadow-lg shadow-cyan-500/20 ring-2 ring-cyan-500"
                    : "bg-[#12151D] border-white/10 hover:border-white/20 shadow-md"
                }`}
              >
                <div>
                  {/* Card Header: Bracket Name & Session Count */}
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/5">
                    <span className="text-sm font-black text-white flex items-center gap-1">
                      <span className="text-cyan-400">⚡</span>
                      <span>{b.bracket}</span>
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/5 text-gray-300 border border-white/10">
                      {b.runs_count} {b.runs_count === 1 ? "run" : "runs"}
                    </span>
                  </div>

                  {/* PR Best Time & Pace */}
                  <div className="mb-2">
                    <span className="text-[9px] text-gray-400 uppercase font-semibold tracking-wider block">
                      Best Time (PR)
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-lg sm:text-xl font-black text-yellow-400">
                        {b.best_time_formatted}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-cyan-300 block">
                      @ {b.best_pace_formatted}
                    </span>
                    <span className="text-[9px] text-gray-500 block truncate mt-0.5">
                      {b.best_time_date}
                    </span>
                  </div>

                  {/* Secondary Metrics: Avg HR & Volume */}
                  <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-white/5 text-center">
                    <div>
                      <span className="text-[8px] text-gray-400 uppercase block">Avg HR</span>
                      <span className="text-xs font-bold text-rose-300 flex items-center justify-center gap-0.5 mt-0.5">
                        <Heart className="w-2.5 h-2.5 text-rose-400 inline" />
                        {b.average_hr || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[8px] text-gray-400 uppercase block">Total</span>
                      <span className="text-xs font-bold text-emerald-300 mt-0.5 block">
                        {b.total_km}k
                      </span>
                    </div>
                  </div>
                </div>

                {/* Compare Button */}
                <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between text-[10px] text-cyan-400 font-bold">
                  <span>{isSelected ? "Comparing" : "Compare"}</span>
                  <ChevronRight className="w-3 h-3" />
                </div>
              </div>
            );
          })}
        </div>

        {/* COMPARATIVE RUNS TABLE FOR SELECTED BRACKET */}
        {selectedBracketData && (
          <div className="bg-[#12151D] p-5 sm:p-6 rounded-3xl border border-cyan-500/30 shadow-xl space-y-4 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400">
                  <Trophy className="w-5 h-5 text-yellow-400" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <span>{selectedBracketData.bracket} Bracket: All {selectedBracketData.runs_count} Runs Ranked</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      Fastest to Slowest Pace
                    </span>
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Click any run or "View Activity" to open detailed split laps and elevation metrics.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedBracket("ALL")}
                className="text-xs font-semibold text-gray-400 hover:text-white bg-white/5 px-3 py-1.5 rounded-xl border border-white/10 transition-colors self-start sm:self-auto flex items-center gap-1"
              >
                <span>Close Comparison</span>
                <X className="w-3 h-3" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0E1118] text-gray-400 uppercase text-[10px] font-bold border-b border-white/5">
                  <tr>
                    <th className="py-3 px-3 rounded-l-xl">Rank</th>
                    <th className="py-3 px-3">Date & Workout</th>
                    <th className="py-3 px-3">Distance</th>
                    <th className="py-3 px-3">Time</th>
                    <th className="py-3 px-3">Pace</th>
                    <th className="py-3 px-3">Avg / Max HR</th>
                    <th className="py-3 px-3">Cadence</th>
                    <th className="py-3 px-3">Calories</th>
                    <th className="py-3 px-3 text-right rounded-r-xl">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(selectedBracketData.runs || []).map((r) => (
                    <tr
                      key={r.id}
                      className={`transition-colors hover:bg-white/5 ${r.is_pr ? "bg-yellow-500/5 font-semibold" : ""}`}
                    >
                      <td className="py-3 px-3">
                        {r.is_pr ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-500/40 text-[10px] font-black inline-flex items-center gap-1 shadow-sm">
                            🏆 PR #{r.rank}
                          </span>
                        ) : (
                          <span className="text-gray-400 font-mono font-bold text-xs px-2 py-0.5 bg-white/5 rounded-md border border-white/5">
                            #{r.rank}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-white truncate max-w-[200px]">{r.name}</div>
                        <div className="text-[10px] text-gray-400">{r.date_formatted} • {r.time}</div>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-emerald-400">
                        {r.distance_km} km
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-white">
                        {r.duration_formatted}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-cyan-300">
                        {r.pace_formatted}
                      </td>
                      <td className="py-3 px-3">
                        <span className="text-rose-300 font-mono font-semibold">
                          {r.average_hr ? `${r.average_hr} bpm` : "-"}
                        </span>
                        {r.max_hr && (
                          <span className="text-[10px] text-gray-500 ml-1">
                            (max {r.max_hr})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-cyan-400">
                        {r.cadence ? `${r.cadence} spm` : "-"}
                      </td>
                      <td className="py-3 px-3 font-mono text-orange-300">
                        {r.calories ? `${r.calories} kcal` : "-"}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Link
                          href={`/activities/${r.id}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 px-3 py-1.5 rounded-lg border border-cyan-500/20 hover:border-cyan-500/40 transition-colors"
                        >
                          <span>Splits</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 4. TRAINING LOAD & WORKLOAD PROGRESSION (WEEKLY & MONTHLY) */}
      <div className="bg-[#12151D] p-5 sm:p-7 rounded-3xl border border-white/10 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/5">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-400" />
              <h2 className="text-lg sm:text-xl font-bold text-white">
                Training Load & Workload Progression
              </h2>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Monitors weekly mileage, peak loading periods, and sudden volume surges to prevent overuse injuries.
            </p>
          </div>

          {/* View Toggle */}
          <div className="flex items-center gap-1 bg-[#0A0C10] p-1 rounded-xl border border-white/10 self-start sm:self-auto">
            <button
              onClick={() => setActiveTab("weekly")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === "weekly"
                  ? "bg-emerald-500 text-black shadow-md font-black"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Weekly Load (km)
            </button>
            <button
              onClick={() => setActiveTab("monthly")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === "monthly"
                  ? "bg-emerald-500 text-black shadow-md font-black"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Monthly Volume (km)
            </button>
          </div>
        </div>

        {/* TAB 1: WEEKLY WORKLOAD CHART WITH MONTH SELECTOR */}
        {activeTab === "weekly" && (
          <div className="space-y-4">
            {/* Month Filter Selector Pills */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0A0C10] p-3 rounded-2xl border border-white/5">
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="text-xs font-bold text-gray-300">Filter by Month(s):</span>
                {selectedMonths.length > 0 && (
                  <button
                    onClick={clearMonths}
                    className="text-[10px] text-cyan-400 hover:underline font-semibold ml-2"
                  >
                    Clear ({selectedMonths.length} active)
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-thin">
                <button
                  onClick={clearMonths}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all ${
                    selectedMonths.length === 0
                      ? "bg-emerald-500 text-black shadow"
                      : "bg-white/5 text-gray-400 hover:text-white border border-white/5"
                  }`}
                >
                  All Months
                </button>
                {availableMonths.map((m) => {
                  const isChecked = selectedMonths.includes(m.key);
                  return (
                    <button
                      key={m.key}
                      onClick={() => toggleMonth(m.key)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all ${
                        isChecked
                          ? "bg-cyan-500 text-black shadow font-black"
                          : "bg-white/5 text-gray-400 hover:text-white border border-white/5"
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Legend & Count */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-gray-400">
              <span>
                Showing {filteredWeeks.length} weeks (km/week){selectedMonths.length > 0 ? ` for selected months` : ` (recent window)`}:
              </span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1 text-[11px]">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Safe (≤ 10%)
                </span>
                <span className="flex items-center gap-1 text-[11px]">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Moderate (+10-20%)
                </span>
                <span className="flex items-center gap-1 text-[11px]">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> Overload Surge (&gt;20%)
                </span>
              </div>
            </div>

            {/* Weekly Bar Chart */}
            <div className="h-64 sm:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filteredWeeks} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#232936" vertical={false} />
                  <XAxis
                    dataKey="week_label"
                    stroke="#6B7280"
                    fontSize={10}
                    tickLine={false}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                  />
                  <YAxis stroke="#6B7280" fontSize={11} tickLine={false} unit=" km" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#161B26",
                      borderColor: "rgba(255,255,255,0.1)",
                      borderRadius: "1rem",
                      boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.5)",
                    }}
                    formatter={(value: any, name: any, item: any) => [
                      `${value} km (${item.payload.runs_count} runs, ${item.payload.total_minutes} min)`,
                      "Volume",
                    ]}
                    labelFormatter={(label) => `Week: ${label}`}
                  />
                  <Bar dataKey="distance_km" radius={[6, 6, 0, 0]}>
                    {filteredWeeks.map((entry, index) => {
                      let color = "#10B981"; // Emerald
                      if (entry.overload_flag === "SPIKE") color = "#F43F5E"; // Rose
                      else if (entry.overload_flag === "MODERATE") color = "#F59E0B"; // Amber
                      return <Cell key={`cell-${index}`} fill={color} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Coach Insight Box */}
            <div className="p-4 rounded-2xl bg-[#0E1118] border border-white/5 flex items-start gap-3">
              <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 shrink-0 mt-0.5">
                <Zap className="w-4 h-4" />
              </div>
              <div className="text-xs text-gray-300 leading-relaxed">
                <strong className="text-white">Coach Physiological Note (10% Rule):</strong> Sports science recommends capping weekly running volume increases to 10% – 15% above the previous week. Surges marked in <span className="text-rose-400 font-bold">red</span> represent rapid volume jumps (&gt;20%), which increase stress on joints and connective tissue. Use cross-training or active recovery during weeks immediately following high surges.
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MONTHLY VOLUME BAR CHART & FILTER BY YEAR */}
        {activeTab === "monthly" && (
          <div className="space-y-6">
            {/* Year Filter Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0A0C10] p-3 rounded-2xl border border-white/5">
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="text-xs font-bold text-gray-300">Filter by Year:</span>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  onClick={() => setSelectedYear("ALL")}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                    selectedYear === "ALL"
                      ? "bg-emerald-500 text-black shadow font-black"
                      : "bg-white/5 text-gray-400 hover:text-white border border-white/5"
                  }`}
                >
                  All Years
                </button>
                {availableYears.map((yr) => (
                  <button
                    key={yr}
                    onClick={() => setSelectedYear(yr)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      selectedYear === yr
                        ? "bg-cyan-500 text-black shadow font-black"
                        : "bg-white/5 text-gray-400 hover:text-white border border-white/5"
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>

            {/* Monthly Bar Chart */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>Monthly mileage (km/month) for {selectedYear === "ALL" ? "all recorded years" : selectedYear}:</span>
                <span className="text-emerald-400 font-bold">{filteredMonths.length} months</span>
              </div>

              <div className="h-64 sm:h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={filteredMonths} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#232936" vertical={false} />
                    <XAxis
                      dataKey="month_label"
                      stroke="#6B7280"
                      fontSize={11}
                      tickLine={false}
                      angle={-20}
                      textAnchor="end"
                    />
                    <YAxis stroke="#6B7280" fontSize={11} tickLine={false} unit=" km" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#161B26",
                        borderColor: "rgba(255,255,255,0.1)",
                        borderRadius: "1rem",
                        boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.5)",
                      }}
                      formatter={(value: any, name: any, item: any) => [
                        `${value} km (${item.payload.runs_count} runs, ${item.payload.total_hours} hrs, pace ${item.payload.avg_pace_formatted})`,
                        "Monthly Volume",
                      ]}
                      labelFormatter={(label) => `Month: ${label}`}
                    />
                    <Bar dataKey="distance_km" fill="#10B981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Monthly Breakdown Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-gray-300">
                <thead className="bg-[#0E1118] text-gray-400 uppercase text-[10px] font-bold border-b border-white/5">
                  <tr>
                    <th className="py-3 px-4 rounded-l-xl">Month</th>
                    <th className="py-3 px-4">Total Distance</th>
                    <th className="py-3 px-4">Runs Count</th>
                    <th className="py-3 px-4">Active Time</th>
                    <th className="py-3 px-4">Avg Pace</th>
                    <th className="py-3 px-4 rounded-r-xl">Avg Heart Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredMonths.map((m) => (
                    <tr key={m.month_key} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-4 font-bold text-white">{m.month_label}</td>
                      <td className="py-3 px-4 font-black text-emerald-400">{m.distance_km} km</td>
                      <td className="py-3 px-4">{m.runs_count} runs</td>
                      <td className="py-3 px-4">{m.total_hours} hrs</td>
                      <td className="py-3 px-4 font-mono text-cyan-300">{m.avg_pace_formatted}</td>
                      <td className="py-3 px-4 font-mono text-rose-300">
                        {m.average_hr ? `${m.average_hr} bpm` : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 5. RUNNING SESSION HISTORY TABLE */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-cyan-400" />
              <span>Running Session Log ({filteredHistory.length} sessions)</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Chronological workout log with pace, heart rate, cadence, and split details.
            </p>
          </div>

          {/* Search Input */}
          <div className="flex items-center gap-2 bg-[#12151D] px-3 py-2 rounded-xl border border-white/10 w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Search workout name or date..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-xs text-white placeholder-gray-500 focus:outline-none w-full"
            />
          </div>
        </div>

        {/* History Table */}
        <div className="bg-[#12151D] rounded-3xl border border-white/10 shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="bg-[#0E1118] text-gray-400 uppercase text-[10px] font-bold border-b border-white/5">
                <tr>
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4">Workout</th>
                  <th className="py-3.5 px-4">Distance</th>
                  <th className="py-3.5 px-4">Duration</th>
                  <th className="py-3.5 px-4">Avg Pace</th>
                  <th className="py-3.5 px-4">Heart Rate</th>
                  <th className="py-3.5 px-4">Cadence</th>
                  <th className="py-3.5 px-4">Calories</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredHistory.map((run) => (
                  <tr key={run.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-semibold text-white">{run.date_formatted}</div>
                      <div className="text-[10px] text-gray-500">{run.time}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-white max-w-[220px] truncate">{run.name}</div>
                      <span className="text-[10px] font-semibold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                        {run.distance_bracket}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                      {run.distance_km} km
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-white">
                      {run.duration_formatted}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-cyan-300">
                      {run.pace_formatted}
                    </td>
                    <td className="py-3 px-4">
                      {run.average_hr ? (
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-bold ${
                              run.average_hr >= 170
                                ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                                : run.average_hr >= 150
                                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                            }`}
                          >
                            {run.average_hr} bpm
                          </span>
                          {run.max_hr && (
                            <span className="text-[10px] text-gray-500">max {run.max_hr}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-500">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-cyan-400">
                      {run.cadence ? `${run.cadence} spm` : "-"}
                    </td>
                    <td className="py-3 px-4 font-mono text-orange-300">
                      {run.calories ? `${run.calories} kcal` : "-"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/activities/${run.id}`}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 px-2.5 py-1.5 rounded-lg border border-cyan-500/20 hover:border-cyan-500/40 transition-colors"
                      >
                        <span>Splits</span>
                        <ChevronRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
