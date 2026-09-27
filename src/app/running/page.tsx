"use client";

import { useEffect, useState } from "react";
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

  if (loading) {
    return (
      <div className="space-y-8 animate-fadeIn max-w-7xl mx-auto">
        <div className="h-20 bg-[#12151D] rounded-3xl animate-pulse border border-white/5" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[...Array(6)].map((_, i) => (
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

  // Filter history
  const filteredHistory = history.filter((run) => {
    const matchesBracket = selectedBracket === "ALL" || run.distance_bracket === selectedBracket;
    const matchesSearch =
      searchQuery === "" ||
      run.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      run.date.includes(searchQuery);
    return matchesBracket && matchesSearch;
  });

  // Last 16 weeks for chart
  const recentWeeks = weekly_workload.slice(-16);

  return (
    <div className="space-y-8 animate-fadeIn max-w-7xl mx-auto">
      {/* 1. HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 tracking-wider uppercase mb-1">
            <Footprints className="w-3.5 h-3.5" />
            <span>Endurance & Physiology</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
            RUNNING ANALYTICS & COACH HUB
          </h1>
          <p className="text-sm text-gray-400 mt-1 max-w-3xl">
            Distance category segmentation, Personal Records (PRs), weekly workload volume, and injury risk monitoring for athlete and coach.
          </p>
        </div>

        {/* Workload Health Badge */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          {summary.workload_status === "BALANCED_PROGRESSION" ? (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <div>
                <span className="block font-bold">Safe Progression</span>
                <span className="text-[10px] text-emerald-400/80">Optimal tissue adaptation</span>
              </div>
            </div>
          ) : summary.workload_status === "MODERATE_OVERLOAD" ? (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold shadow-sm">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <div>
                <span className="block font-bold">Moderate Increase</span>
                <span className="text-[10px] text-amber-400/80">10-20% weekly volume surge</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold shadow-sm">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <div>
                <span className="block font-bold">High Overload Spike</span>
                <span className="text-[10px] text-rose-400/80">Watch for shin/tendon stress</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. KPI STRIP (6 Metrics) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Total Mileage */}
        <div className="bg-[#12151D] p-4 rounded-2xl border border-emerald-500/20 shadow-md relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
          <div className="flex items-center justify-between text-emerald-400 text-xs font-semibold">
            <span>Total Mileage</span>
            <Footprints className="w-4 h-4" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-white">
              {summary.total_distance_km} <span className="text-sm font-normal text-emerald-300">km</span>
            </span>
            <span className="text-[11px] text-gray-400 block mt-0.5">career volume</span>
          </div>
        </div>

        {/* Total Runs */}
        <div className="bg-[#12151D] p-4 rounded-2xl border border-white/5 shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs font-semibold">
            <span>Total Runs</span>
            <Activity className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-black text-white">{summary.total_runs}</span>
            <span className="text-[11px] text-gray-400 block mt-0.5">{summary.total_duration_hours} total hours</span>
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

      {/* 3. DISTANCE BRACKETS & PERSONAL RECORDS (PRs) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <span>Distance Brackets & Personal Records (PRs)</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Click any distance category card to filter the run log below.
            </p>
          </div>

          {/* Quick Filter Reset */}
          {selectedBracket !== "ALL" && (
            <button
              onClick={() => setSelectedBracket("ALL")}
              className="text-xs font-bold text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 px-3 py-1.5 rounded-xl border border-cyan-500/30 transition-all self-start sm:self-auto"
            >
              Reset filter (Showing {selectedBracket}) ✕
            </button>
          )}
        </div>

        {/* Distance Bracket Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {distance_brackets.map((b) => {
            const isSelected = selectedBracket === b.bracket;
            return (
              <div
                key={b.bracket}
                onClick={() => setSelectedBracket(isSelected ? "ALL" : b.bracket)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between hover:scale-[1.02] active:scale-95 ${
                  isSelected
                    ? "bg-[#182030] border-cyan-500 shadow-lg shadow-cyan-500/10 ring-1 ring-cyan-500"
                    : "bg-[#12151D] border-white/10 hover:border-white/20 shadow-md"
                }`}
              >
                <div>
                  {/* Card Header: Bracket Name & Session Count */}
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/5">
                    <span className="text-base font-black text-white flex items-center gap-1.5">
                      <span className="text-cyan-400">⚡</span>
                      <span>{b.bracket}</span>
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/5 text-gray-300 border border-white/10">
                      {b.runs_count} {b.runs_count === 1 ? "run" : "runs"}
                    </span>
                  </div>

                  {/* PR Best Time */}
                  <div className="mb-2">
                    <span className="text-[10px] text-gray-400 uppercase font-semibold tracking-wider block">
                      Best Time (PR)
                    </span>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-2xl font-black text-yellow-400">
                        {b.best_time_formatted}
                      </span>
                      <span className="text-xs font-semibold text-gray-300">
                        @ {b.best_pace_formatted}
                      </span>
                    </div>
                    <span className="text-[10px] text-gray-500 block">{b.best_time_date}</span>
                  </div>

                  {/* Secondary Metrics: Avg HR & Cadence */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/5 text-center">
                    <div>
                      <span className="text-[9px] text-gray-400 uppercase block">Avg HR</span>
                      <span className="text-xs font-bold text-rose-300 flex items-center justify-center gap-0.5 mt-0.5">
                        <Heart className="w-3 h-3 text-rose-400 inline" />
                        {b.average_hr || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-400 uppercase block">Cadence</span>
                      <span className="text-xs font-bold text-cyan-300 flex items-center justify-center gap-0.5 mt-0.5">
                        <Footprints className="w-3 h-3 text-cyan-400 inline" />
                        {b.average_cadence || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-400 uppercase block">Volume</span>
                      <span className="text-xs font-bold text-emerald-300 mt-0.5 block">
                        {b.total_km}k
                      </span>
                    </div>
                  </div>
                </div>

                {/* Direct Link to Best Run */}
                {b.best_time_activity_id && (
                  <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-cyan-400 font-semibold hover:underline">
                    <Link
                      href={`/activities/${b.best_time_activity_id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1"
                    >
                      <span>View PR Run</span>
                      <ChevronRight className="w-3 h-3" />
                    </Link>
                    <span className="text-[10px] text-gray-500 font-normal">
                      {isSelected ? "Active filter" : "Filter"}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. TRAINING LOAD & WORKLOAD PROGRESSION (INJURY PREVENTION) */}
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
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === "weekly"
                  ? "bg-emerald-500 text-black shadow-md font-black"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Weekly Load (km)
            </button>
            <button
              onClick={() => setActiveTab("monthly")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === "monthly"
                  ? "bg-emerald-500 text-black shadow-md font-black"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Monthly Volume
            </button>
          </div>
        </div>

        {/* TAB 1: WEEKLY WORKLOAD CHART */}
        {activeTab === "weekly" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>Showing last {recentWeeks.length} weeks (km/week):</span>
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

            <div className="h-64 sm:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={recentWeeks} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#232936" vertical={false} />
                  <XAxis
                    dataKey="week_label"
                    stroke="#6B7280"
                    fontSize={10}
                    tickLine={false}
                    interval={1}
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
                    {recentWeeks.map((entry, index) => {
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

        {/* TAB 2: MONTHLY VOLUME TABLE */}
        {activeTab === "monthly" && (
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
                {monthly_workload.map((m) => (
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
                  <th className="py-3.5 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-gray-500 text-xs">
                      No runs found matching the current criteria.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((run) => (
                    <tr key={run.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-4 font-mono text-gray-400 whitespace-nowrap">
                        <span className="text-white font-bold block">{run.date_formatted}</span>
                        <span className="text-[10px] text-gray-500">{run.time}</span>
                      </td>

                      <td className="py-3 px-4 font-semibold text-white max-w-[200px] truncate">
                        <span className="block truncate">{run.name}</span>
                        <span className="text-[10px] font-bold text-cyan-400 bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/40 inline-block mt-0.5">
                          {run.distance_bracket}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-black text-emerald-400 whitespace-nowrap">
                        <span className="text-sm">{run.distance_km}</span>{" "}
                        <span className="text-[10px] text-emerald-400/80 font-normal">km</span>
                      </td>

                      <td className="py-3 px-4 font-bold text-white whitespace-nowrap">
                        {run.duration_formatted}
                      </td>

                      <td className="py-3 px-4 font-mono text-cyan-300 font-bold whitespace-nowrap">
                        {run.pace_formatted}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {run.average_hr ? (
                          <div className="flex items-center gap-1">
                            <Heart className="w-3 h-3 text-rose-400" />
                            <span className="font-bold text-rose-300">{run.average_hr}</span>
                            {run.max_hr && (
                              <span className="text-[10px] text-gray-500">/ {run.max_hr}</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </td>

                      <td className="py-3 px-4 font-mono text-gray-300 whitespace-nowrap">
                        {run.cadence ? `${run.cadence} spm` : "-"}
                      </td>

                      <td className="py-3 px-4 font-mono text-gray-300 whitespace-nowrap">
                        {run.calories ? `${run.calories} kcal` : "-"}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <Link
                          href={`/activities/${run.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-cyan-500/20 text-gray-300 hover:text-cyan-300 border border-white/10 hover:border-cyan-500/30 text-[11px] font-bold transition-all"
                        >
                          <span>Splits</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
