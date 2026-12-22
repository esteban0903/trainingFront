"use client";

import { Segmented } from "@/components/ui";
import { ExportWeekButton } from "@/components/RunExport";
import { useEffect, useMemo, useRef, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createPortal } from "react-dom";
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
  ChevronLeft,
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

const ITEMS_PER_PAGE = 10;
type Section = "load" | "bests" | "history";

function RunningAnalyticsContent() {
  const searchParams = useSearchParams();
  const urlBracket = searchParams.get("bracket");

  const [data, setData] = useState<RunningAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal Pop-up for Distance Bracket
  const [modalBracket, setModalBracket] = useState<DistanceBracketItem | null>(null);

  // Table Filters & Pagination
  const [selectedBracket, setSelectedBracket] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [section, setSection] = useState<Section>(urlBracket ? "bests" : "load");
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

  // Synchronize modal state with URL query parameter (for direct links, phone back button, etc.)
  useEffect(() => {
    if (data?.distance_brackets) {
      if (urlBracket) {
        const match = data.distance_brackets.find(
          (b) => b.bracket.toUpperCase() === urlBracket.toUpperCase()
        );
        if (match) {
          setModalBracket(match);
        }
      } else {
        setModalBracket(null);
      }
    }
  }, [data, urlBracket]);

  // Window popstate listener for phone back button navigation
  useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const bParam = params.get("bracket");
        if (data?.distance_brackets) {
          if (bParam) {
            const match = data.distance_brackets.find(
              (b) => b.bracket.toUpperCase() === bParam.toUpperCase()
            );
            setModalBracket(match || null);
          } else {
            setModalBracket(null);
            pushedBracket.current = false;
          }
        }
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [data]);

  const pushedBracket = useRef(false);

  const openBracketModal = (b: DistanceBracketItem) => {
    setModalBracket(b);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("bracket", b.bracket);
      window.history.pushState(null, "", url.toString());
      pushedBracket.current = true;
    }
  };

  const closeBracketModal = () => {
    if (typeof window === "undefined") return;
    if (pushedBracket.current) {
      // we pushed an entry when opening: pop it (the popstate listener clears the modal)
      pushedBracket.current = false;
      window.history.back();
      return;
    }
    setModalBracket(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("bracket");
    window.history.replaceState(null, "", url.toString());
  };

  // Close modal on Escape key (only while it is open)
  useEffect(() => {
    if (!modalBracket) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeBracketModal();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalBracket]);

  // Lock page scroll behind the modal (prevents the background "moving" on phones)
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = modalBracket ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [modalBracket]);

  // Reset pagination when search or category filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedBracket]);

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
        <div className="h-20 bg-surface rounded-2xl animate-pulse border border-line" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="h-28 bg-surface rounded-xl animate-pulse border border-line" />
          ))}
        </div>
        <div className="h-72 bg-surface rounded-2xl animate-pulse border border-line" />
        <div className="h-96 bg-surface rounded-2xl animate-pulse border border-line" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-12 text-center bg-surface rounded-2xl border border-line-strong max-w-2xl mx-auto">
        <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Error Loading Running Analytics</h2>
        <p className="text-gray-400 text-sm mb-6">{error || "No data received."}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-black text-xs font-bold transition-all"
        >
          Retry
        </button>
      </div>
    );
  }

  const { summary, distance_brackets, weekly_workload, monthly_workload, history } = data;

  // Filtered Weeks
  const filteredWeeks = (() => {
    if (selectedMonths.length > 0) {
      return weekly_workload.filter((w) => w.month_key && selectedMonths.includes(w.month_key));
    }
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

  // Pagination for Running Session Table (10 per page max)
  const totalPages = Math.ceil(filteredHistory.length / ITEMS_PER_PAGE) || 1;
  const paginatedHistory = filteredHistory.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="space-y-6 animate-fadeIn pb-6">
      {/* 1. HEADER & OVERVIEW */}
      <div className="hero hero-run p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="eyebrow mb-1.5 flex items-center gap-1.5">
            <Footprints className="h-3.5 w-3.5" />
            Running · {data.summary.total_runs} runs
          </p>

          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Running analytics</h1>

          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-gray-400">
            Your performance and weekly workload. Tap a distance (3K, 4K, 5K…) to compare your best efforts, and watch the
            weekly load compared with your usual level (the 4 weeks before).
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/runs" className="btn-secondary btn-sm">
              Plan your running days →
            </Link>
            <ExportWeekButton />
          </div>
        </div>

        {/* Coach Status Badge */}
        <div className="bg-canvas p-4 rounded-xl border border-line shrink-0 min-w-[240px]">
          <span className="text-xs text-gray-400 font-bold uppercase tracking-wider block mb-1.5">
            Running load
          </span>
          <div className="flex items-center gap-2">
            {summary.workload_status === "BALANCED_PROGRESSION" && (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <span className="text-sm font-bold text-emerald-400 block leading-tight">
                    Balanced Load
                  </span>
                  <span className="text-xs text-gray-400">Close to your usual weeks</span>
                </div>
              </>
            )}
            {summary.workload_status === "MODERATE_OVERLOAD" && (
              <>
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <span className="text-sm font-bold text-amber-400 block leading-tight">
                    Moderate Overload
                  </span>
                  <span className="text-xs text-gray-400">One recent week well above your usual</span>
                </div>
              </>
            )}
            {summary.workload_status === "HIGH_INJURY_RISK" && (
              <>
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                <div>
                  <span className="text-sm font-bold text-rose-400 block leading-tight">
                    High Injury Risk
                  </span>
                  <span className="text-xs text-gray-400">Several weeks far above your usual</span>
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
        <div className="bg-surface p-4 rounded-xl border border-line shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs font-semibold">
            <span>Total Distance</span>
            <Footprints className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-white">
              {summary.total_distance_km} <span className="text-sm font-normal text-emerald-400">km</span>
            </span>
            <span className="text-xs text-gray-400 block mt-0.5">
              across {summary.total_runs} runs
            </span>
          </div>
        </div>

        {/* Total Time */}
        <div className="bg-surface p-4 rounded-xl border border-line shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs font-semibold">
            <span>Active Time</span>
            <Clock className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-white">
              {summary.total_duration_hours} <span className="text-sm font-normal text-sky-300">hrs</span>
            </span>
            <span className="text-xs text-gray-400 block mt-0.5">
              {(summary.total_calories || 0).toLocaleString()} kcal
            </span>
          </div>
        </div>

        {/* All-Time Best Pace */}
        <div className="bg-surface p-4 rounded-xl border border-line shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs font-semibold">
            <span>Fastest Pace</span>
            <Zap className="w-4 h-4 text-yellow-400" />
          </div>
          <div className="mt-3">
            <span className="text-xl sm:text-2xl font-bold text-white">
              {summary.all_time_best_pace || "-:--"}
            </span>
            {summary.all_time_best_pace_activity_id ? (
              <Link
                href={`/activities/${summary.all_time_best_pace_activity_id}?from=running`}
                className="text-xs text-sky-400 hover:underline block mt-0.5 truncate"
              >
                View record run →
              </Link>
            ) : (
              <span className="text-xs text-gray-400 block mt-0.5">all-time record</span>
            )}
          </div>
        </div>

        {/* Longest Single Run */}
        <div className="bg-surface p-4 rounded-xl border border-line shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs font-semibold">
            <span>Longest Run</span>
            <Trophy className="w-4 h-4 text-orange-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-white">
              {summary.longest_run_km} <span className="text-sm font-normal text-orange-300">km</span>
            </span>
            <span className="text-xs text-gray-400 block mt-0.5 truncate">
              {summary.longest_run_date || "single session"}
            </span>
          </div>
        </div>

        {/* Peak Weekly Mileage */}
        <div className="bg-surface p-4 rounded-xl border border-line shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs font-semibold">
            <span>Peak Week</span>
            <TrendingUp className="w-4 h-4 text-purple-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-white">
              {summary.peak_weekly_km} <span className="text-sm font-normal text-purple-300">km</span>
            </span>
            <span className="text-xs text-gray-400 block mt-0.5 truncate">
              {summary.peak_week_label || "single week"}
            </span>
          </div>
        </div>

        {/* Peak Monthly Mileage */}
        <div className="bg-surface p-4 rounded-xl border border-line shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 text-xs font-semibold">
            <span>Peak Month</span>
            <Calendar className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-white">
              {summary.peak_monthly_km} <span className="text-sm font-normal text-rose-300">km</span>
            </span>
            <span className="text-xs text-gray-400 block mt-0.5 truncate">
              {summary.peak_month_label || "single month"}
            </span>
          </div>
        </div>
      </div>

      <Segmented<Section>
        label="Section"
        value={section}
        onChange={setSection}
        options={[
          { value: "load", label: "Weekly load" },
          { value: "bests", label: "Best times" },
          { value: "history", label: "All runs" },
        ]}
      />

      {section === "bests" && (<>
      {/* 3. DISTANCE BRACKETS CARDS (CLICK TO OPEN POP-UP) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <span>Distance Categories & PRs</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Click any category card to open a pop-up with all runs ranked from fastest to slowest.
            </p>
          </div>
        </div>

        {/* Distance Bracket Cards Grid (10 brackets) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {distance_brackets.map((b) => (
            <div
              key={b.bracket}
              onClick={() => openBracketModal(b)}
              className="p-3.5 rounded-xl border border-line-strong hover:border-sky-500/50 bg-surface hover:bg-surface-2 transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between hover:scale-[1.02] active:scale-95 shadow-md group"
            >
              <div>
                {/* Card Header: Bracket Name & Session Count */}
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-line">
                  <span className="text-sm font-bold text-white flex items-center gap-1">
                    <span className="text-sky-400">⚡</span>
                    <span>{b.bracket}</span>
                  </span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/5 text-gray-300 border border-line-strong group-hover:border-sky-500/30 group-hover:text-sky-300 transition-colors">
                    {b.runs_count} {b.runs_count === 1 ? "run" : "runs"}
                  </span>
                </div>

                {/* PR Best Time & Pace */}
                <div className="mb-2">
                  <span className="text-xs text-gray-400 uppercase font-semibold tracking-wider block">
                    Best Time (PR)
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-lg sm:text-xl font-bold text-yellow-400">
                      {b.best_time_formatted}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-semibold text-sky-300 block">
                    @ {b.best_pace_formatted}
                  </span>
                  <span className="text-xs text-gray-400 block truncate mt-0.5">
                    {b.best_time_date}
                  </span>
                </div>

                {/* Secondary Metrics: Avg HR & Volume */}
                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-line text-center">
                  <div>
                    <span className="text-xs text-gray-400 uppercase block">Avg HR</span>
                    <span className="text-xs font-bold text-rose-300 flex items-center justify-center gap-0.5 mt-0.5">
                      <Heart className="w-2.5 h-2.5 text-rose-400 inline" />
                      {b.average_hr || "-"}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-gray-400 uppercase block">Total</span>
                    <span className="text-xs font-bold text-emerald-300 mt-0.5 block">
                      {b.total_km}k
                    </span>
                  </div>
                </div>
              </div>

              {/* View Pop-up Indicator */}
              <div className="mt-3 pt-2 border-t border-line flex items-center justify-between text-xs text-sky-400 font-bold group-hover:text-sky-300">
                <span>View {b.runs_count} runs</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      </div>
      </>)}

      {/* POP-UP MODAL FOR DISTANCE BRACKET RUNS */}
      {modalBracket && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
          onClick={closeBracketModal}
        >
          {/* Modal Container */}
          <div
            className="bg-surface border border-sky-500/40 rounded-2xl max-w-4xl w-full max-h-[85dvh] min-h-0 flex flex-col shadow-2xl overflow-hidden animate-scaleUp"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-6 border-b border-line-strong flex items-start justify-between gap-4 bg-canvas">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5 text-yellow-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg sm:text-xl font-bold text-white">
                      {modalBracket.bracket} Category
                    </h3>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                      {modalBracket.runs_count} {modalBracket.runs_count === 1 ? "Run" : "Runs"}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    PR: <strong className="text-yellow-400">{modalBracket.best_time_formatted}</strong> (@ {modalBracket.best_pace_formatted}) • Ranked from fastest to slowest
                  </p>
                </div>
              </div>

              {/* Close Button */}
              <button
                onClick={closeBracketModal}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-line-strong transition-colors"
                title="Close (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: Scrollable Runs List */}
            <div className="p-3 sm:p-5 overflow-y-auto overscroll-contain space-y-2 min-h-0 flex-1">
              {(modalBracket.runs || []).map((r) => (
                <RunCard
                  key={r.id}
                  run={r}
                  href={`/activities/${r.id}?from=running&bracket=${encodeURIComponent(modalBracket.bracket)}`}
                  rank={r.rank}
                  isPr={r.is_pr}
                />
              ))}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-line bg-canvas flex items-center justify-between text-xs text-gray-400">
              <span>Showing all {modalBracket.runs_count} runs in {modalBracket.bracket}</span>
              <button
                onClick={closeBracketModal}
                className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold transition-all text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {section === "load" && (<>
      {/* 4. TRAINING LOAD & WORKLOAD PROGRESSION (WEEKLY & MONTHLY) */}
      <div className="bg-surface p-5 sm:p-7 rounded-2xl border border-line-strong shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-line">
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
          <div className="flex items-center gap-1 bg-canvas p-1 rounded-xl border border-line-strong self-start sm:self-auto">
            <button
              onClick={() => setActiveTab("weekly")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === "weekly"
                  ? "bg-emerald-500 text-black shadow-md font-bold"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Weekly Load (km)
            </button>
            <button
              onClick={() => setActiveTab("monthly")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === "monthly"
                  ? "bg-emerald-500 text-black shadow-md font-bold"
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-canvas p-3 rounded-xl border border-line">
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="text-xs font-bold text-gray-300">Filter by Month(s):</span>
                {selectedMonths.length > 0 && (
                  <button
                    onClick={clearMonths}
                    className="text-xs text-sky-400 hover:underline font-semibold ml-2"
                  >
                    Clear ({selectedMonths.length} active)
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-thin">
                <button
                  onClick={clearMonths}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                    selectedMonths.length === 0
                      ? "bg-emerald-500 text-black shadow"
                      : "bg-white/5 text-gray-400 hover:text-white border border-line"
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
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                        isChecked
                          ? "bg-sky-500 text-black shadow font-bold"
                          : "bg-white/5 text-gray-400 hover:text-white border border-line"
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
                <span className="flex items-center gap-1 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Usual
                </span>
                <span className="flex items-center gap-1 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Above usual (+25%)
                </span>
                <span className="flex items-center gap-1 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> Far above (+50%)
                </span>
              </div>
            </div>

            {/* Weekly Bar Chart */}
            <div className="h-64 sm:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filteredWeeks} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#232936" vertical={false} />
                  <XAxis
                    dataKey="week_label"
                    stroke="#6B7280"
                    fontSize={10}
                    tickLine={false}
                    interval="preserveStartEnd"
                    minTickGap={18}
                    tickFormatter={(v: string) => String(v).split(" - ")[0]}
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
            <div className="p-4 rounded-xl bg-canvas-2 border border-line flex items-start gap-3">
              <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 shrink-0 mt-0.5">
                <Zap className="w-4 h-4" />
              </div>
              <div className="text-xs text-gray-300 leading-relaxed">
                <strong className="text-white">How to read it:</strong> each week is compared with your usual level, the average of the 4 weeks before it
                (weeks off count as 0). <span className="text-rose-400 font-bold">Red</span> weeks went far above it: follow them with an easier one.
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MONTHLY VOLUME BAR CHART & FILTER BY YEAR */}
        {activeTab === "monthly" && (
          <div className="space-y-6">
            {/* Year Filter Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-canvas p-3 rounded-xl border border-line">
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="text-xs font-bold text-gray-300">Filter by Year:</span>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  onClick={() => setSelectedYear("ALL")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    selectedYear === "ALL"
                      ? "bg-emerald-500 text-black shadow font-bold"
                      : "bg-white/5 text-gray-400 hover:text-white border border-line"
                  }`}
                >
                  All Years
                </button>
                {availableYears.map((yr) => (
                  <button
                    key={yr}
                    onClick={() => setSelectedYear(yr)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      selectedYear === yr
                        ? "bg-sky-500 text-black shadow font-bold"
                        : "bg-white/5 text-gray-400 hover:text-white border border-line"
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

            {/* Monthly breakdown (newest first) */}
            <div className="space-y-1.5">
              {[...filteredMonths].reverse().map((m) => (
                <div
                  key={m.month_key}
                  className="grid grid-cols-[1fr_auto] sm:grid-cols-[160px_1fr_auto] items-center gap-x-3 gap-y-1 rounded-xl bg-canvas border border-line px-3 py-2.5"
                >
                  <span className="text-sm font-bold text-white">{m.month_label}</span>
                  <span className="text-base font-bold text-emerald-400 text-right sm:order-last">{m.distance_km} km</span>
                  <span className="col-span-2 sm:col-span-1 text-xs text-gray-400 flex flex-wrap gap-x-3">
                    <span>{m.runs_count} runs</span>
                    <span>{m.total_hours} h</span>
                    <span className="text-sky-300 font-mono">{m.avg_pace_formatted}</span>
                    {m.average_hr ? <span className="text-rose-300 font-mono">♥ {m.average_hr}</span> : null}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      </>)}

      {section === "history" && (<>
      {/* 5. RUNNING SESSION HISTORY TABLE (COMPACT, NO CADENCE/TITLE, PAGINATED MAX 10) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-sky-400" />
              <span>Running Session Log ({filteredHistory.length} sessions)</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Tap a run to see its laps.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Bracket Filter Pills */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => setSelectedBracket("ALL")}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                  selectedBracket === "ALL"
                    ? "bg-sky-500 text-black shadow"
                    : "bg-surface text-gray-400 hover:text-white border border-line"
                }`}
              >
                All Distances
              </button>
              {distance_brackets.map((b) => (
                <button
                  key={b.bracket}
                  onClick={() => setSelectedBracket(b.bracket)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                    selectedBracket === b.bracket
                      ? "bg-sky-500 text-black shadow font-bold"
                      : "bg-surface text-gray-400 hover:text-white border border-line"
                  }`}
                >
                  {b.bracket}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="flex items-center gap-2 bg-surface px-3 py-1.5 rounded-xl border border-line-strong w-full sm:w-48">
              <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <input
                type="text"
                placeholder="Search date or name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent text-xs text-white placeholder-gray-500 focus:outline-none w-full"
              />
            </div>
          </div>
        </div>

        {/* Run cards (mobile friendly, no horizontal scrolling) */}
        <div className="bg-surface rounded-2xl border border-line-strong shadow-xl overflow-hidden">
          <div className="p-2.5 sm:p-4 space-y-2">
            {paginatedHistory.length === 0 && (
              <div className="py-10 text-center text-sm text-gray-400">No runs match these filters.</div>
            )}
            {paginatedHistory.map((run) => (
              <RunCard
                key={run.id}
                run={run}
                href={`/activities/${run.id}?from=running${run.distance_bracket ? `&bracket=${encodeURIComponent(run.distance_bracket)}` : ""}`}
              />
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="p-3 sm:p-4 border-t border-line bg-canvas flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-400">
              <div>
                Showing{" "}
                <strong className="text-white">
                  {(currentPage - 1) * ITEMS_PER_PAGE + 1} -{" "}
                  {Math.min(currentPage * ITEMS_PER_PAGE, filteredHistory.length)}
                </strong>{" "}
                of <strong className="text-white">{filteredHistory.length}</strong> runs
              </div>

              <div className="flex items-center gap-1 self-center sm:self-auto">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 disabled:opacity-40 disabled:hover:bg-white/5 border border-line transition-all"
                  title="Previous Page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {/* Page Number Chips */}
                <div className="flex items-center gap-1 px-1">
                  {[...Array(totalPages)].map((_, i) => {
                    const pageNum = i + 1;
                    if (
                      pageNum === 1 ||
                      pageNum === totalPages ||
                      (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                    ) {
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                            currentPage === pageNum
                              ? "bg-sky-500 text-black shadow font-bold"
                              : "bg-white/5 text-gray-400 hover:text-white border border-line"
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                    if (
                      (pageNum === currentPage - 2 && pageNum > 1) ||
                      (pageNum === currentPage + 2 && pageNum < totalPages)
                    ) {
                      return (
                        <span key={pageNum} className="text-gray-500 px-1 text-xs">
                          ...
                        </span>
                      );
                    }
                    return null;
                  })}
                </div>

                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 disabled:opacity-40 disabled:hover:bg-white/5 border border-line transition-all"
                  title="Next Page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      </>)}
    </div>
  );
}

function hrTone(hr: number | null) {
  if (!hr) return "text-gray-400";
  if (hr >= 170) return "text-rose-300";
  if (hr >= 150) return "text-amber-300";
  return "text-emerald-300";
}

function RunCard({
  run,
  href,
  rank,
  isPr,
}: {
  run: RunLogItem;
  href: string;
  rank?: number;
  isPr?: boolean;
}) {
  const [y, m, d] = run.date.split("-").map(Number);
  const weekday = new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short" });
  return (
    <Link
      href={href}
      className={`block rounded-xl border px-3 py-2.5 sm:px-4 sm:py-3 transition-colors active:bg-white/10 ${
        isPr ? "bg-yellow-500/[0.07] border-yellow-500/30" : "bg-canvas border-line hover:border-white/15"
      }`}
    >
      <div className="flex items-center gap-2">
        {rank !== undefined && (
          <span
            className={`shrink-0 text-xs font-bold px-1.5 py-0.5 rounded-md ${
              isPr ? "bg-yellow-500/20 text-yellow-300" : "bg-white/5 text-gray-400"
            }`}
          >
            {isPr ? "🏆" : ""}#{rank}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-gray-400">
              {weekday} {run.date_formatted}
            </span>
            {run.distance_bracket && (
              <span className="text-xs font-bold text-sky-300 bg-sky-500/10 px-1.5 rounded border border-sky-500/20">
                {run.distance_bracket}
              </span>
            )}
          </div>
          <span className="block text-sm font-bold text-white truncate">{run.name}</span>
        </div>
        <ChevronRight className="w-4 h-4 text-gray-500 shrink-0" />
      </div>
      <div className="grid grid-cols-4 gap-1 mt-2">
        <Metric value={`${run.distance_km}`} unit="km" tone="text-emerald-400" />
        <Metric value={run.duration_formatted} unit="time" tone="text-white" />
        <Metric value={run.pace_formatted.replace(" /km", "")} unit="/km" tone="text-sky-300" />
        <Metric value={run.average_hr ? `${run.average_hr}` : "—"} unit="bpm" tone={hrTone(run.average_hr)} />
      </div>
    </Link>
  );
}

function Metric({ value, unit, tone }: { value: string; unit: string; tone: string }) {
  return (
    <div className="min-w-0">
      <span className={`block text-sm sm:text-base font-bold font-mono leading-tight truncate ${tone}`}>{value}</span>
      <span className="block text-xs uppercase tracking-wider text-gray-400">{unit}</span>
    </div>
  );
}

export default function RunningAnalyticsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-8 animate-fadeIn max-w-7xl mx-auto">
          <div className="h-20 bg-surface rounded-2xl animate-pulse border border-line" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="h-28 bg-surface rounded-xl animate-pulse border border-line" />
            ))}
          </div>
          <div className="h-72 bg-surface rounded-2xl animate-pulse border border-line" />
        </div>
      }
    >
      <RunningAnalyticsContent />
    </Suspense>
  );
}
