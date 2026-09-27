"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Dumbbell,
  Trophy,
  TrendingUp,
  TrendingDown,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  fetchExerciseHistory,
  ExerciseHistoryResponse,
  BACKEND_URL,
} from "@/lib/api";

export default function ExerciseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [history, setHistory] = useState<ExerciseHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchExerciseHistory(id);
      setHistory(data);
    } catch (err: any) {
      console.error(err);
      setError("Failed to load exercise history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-6 w-32 bg-white/5 rounded-lg" />
        <div className="h-40 bg-[#12151D] rounded-2xl border border-white/5" />
        <div className="h-96 bg-[#12151D] rounded-2xl border border-white/5" />
      </div>
    );
  }

  if (error || !history) {
    return (
      <div className="p-8 text-center bg-[#12151D] rounded-2xl border border-white/10 space-y-4">
        <p className="text-red-400 font-medium">{error || "Exercise not found"}</p>
        <Link
          href="/exercises"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Exercises</span>
        </Link>
      </div>
    );
  }

  // Filter trained weeks for the chart
  const chartData = history.weeks
    .filter((w) => w.status === "TRAINED")
    .map((w) => ({
      week: w.week_label.split("-")[0].trim(),
      weight: w.best_weight_lb ?? w.best_weight_kg,
      orm: w.estimated_1rm,
      volume: w.volume_lb ?? w.volume_kg,
    }));

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Back button */}
      <div>
        <Link
          href="/exercises"
          className="inline-flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Exercises</span>
        </Link>
      </div>

      {/* Header Banner */}
      <div className="bg-[#12151D] p-5 sm:p-8 rounded-3xl border border-white/5 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          {/* Exercise Image or Placeholder */}
          {history.image_url ? (
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/[0.04] border border-white/10 shrink-0 p-1.5 flex items-center justify-center shadow-md">
              <img
                src={history.image_url}
                alt={history.exercise_name}
                className="max-h-full max-w-full object-contain filter drop-shadow-md"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.includes(BACKEND_URL) && BACKEND_URL) {
                    target.src = `${BACKEND_URL}${history.image_url}`;
                  }
                }}
              />
            </div>
          ) : (
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-orange-950/40 border border-orange-800/30 flex items-center justify-center text-orange-400 shrink-0 shadow-md">
              <Dumbbell className="w-8 h-8 sm:w-10 sm:h-10" />
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs font-bold px-3 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/30 uppercase tracking-wider">
                {history.muscle_group}
              </span>
              <span className="text-xs text-gray-400">
                {history.trained_weeks_count} trained weeks / {history.skipped_weeks_count} skipped
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
              {history.exercise_name}
            </h1>

            <p className="text-xs text-gray-400 mt-2">
              Historical performance tracking and progressive overload analytics across all synchronized Garmin sessions.
            </p>
          </div>
        </div>

        {/* PR highlight card */}
        <div className="flex items-center gap-4 bg-[#0A0C10] p-4 rounded-2xl border border-white/5 shrink-0">
          <div className="w-12 h-12 rounded-xl bg-yellow-500/10 flex items-center justify-center text-yellow-400">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 font-medium block">Personal Record (PR)</span>
            <span className="text-xl sm:text-2xl font-black text-white">
              {history.all_time_pr_weight_lb ?? history.all_time_pr_weight_kg} lb{" "}
              <span className="text-sm font-semibold text-gray-400">× {history.all_time_pr_reps} reps</span>
            </span>
          </div>
        </div>
      </div>

      {/* NEXT WEEK SUGGESTION CARD (If available) */}
      {history.recommendation && (
        <div className="bg-gradient-to-br from-[#1E1B4B]/60 via-[#181C26] to-[#12151D] p-5 sm:p-7 rounded-3xl border border-purple-500/30 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-purple-400 font-bold text-sm tracking-wide uppercase">
              <Sparkles className="w-4 h-4" />
              <span>Next Week Suggestion</span>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 self-start sm:self-auto">
              Confidence: {(history.recommendation.confidence * 100).toFixed(0)}%
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 bg-[#0A0C10]/60 p-4 rounded-2xl border border-white/5 text-center">
            <div>
              <span className="text-xs text-gray-400 block mb-1">Suggested Weight</span>
              <span className="text-xl sm:text-2xl font-black text-white">
                {history.recommendation.suggested_weight} lb
              </span>
            </div>
            <div>
              <span className="text-xs text-gray-400 block mb-1">Target Reps</span>
              <span className="text-xl sm:text-2xl font-black text-purple-300">
                {history.recommendation.suggested_reps} reps
              </span>
            </div>
            <div>
              <span className="text-xs text-gray-400 block mb-1">Recommended Sets</span>
              <span className="text-xl sm:text-2xl font-black text-white">
                {history.recommendation.suggested_sets} sets
              </span>
            </div>
          </div>

          <div>
            <span className="text-xs font-bold text-gray-300 uppercase tracking-wider block mb-2">
              Rationale & Progression Drivers
            </span>
            <ul className="space-y-1.5 text-xs text-gray-300">
              {history.recommendation.reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-purple-400 font-bold">•</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Progression Charts (Weight & 1RM) */}
      <div className="bg-[#12151D] rounded-3xl p-5 sm:p-6 border border-white/5 shadow-md space-y-4">
        <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-orange-400" />
          <span>Historical Evolution (Best Weight & Estimated 1RM)</span>
        </h3>

        <div className="h-64 sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#252938" />
              <XAxis dataKey="week" stroke="#6B7280" />
              <YAxis stroke="#6B7280" domain={["auto", "auto"]} unit=" lb" />
              <Tooltip contentStyle={{ backgroundColor: "#181C26", borderColor: "#374151", borderRadius: "12px" }} />
              <Line type="monotone" dataKey="weight" name="Best Weight (lb)" stroke="#F97316" strokeWidth={3} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="orm" name="Estimated 1RM (lb)" stroke="#8B5CF6" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Week-by-Week Table (Distinguishing NOT_TRAINED from TRAINED) */}
      <div className="bg-[#12151D] rounded-3xl p-5 sm:p-6 border border-white/5 shadow-md">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base sm:text-lg font-bold text-white">Week-by-Week History</h3>
          <span className="text-xs text-gray-400">Total weeks: {history.total_weeks_analyzed}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                <th className="pb-3 px-3">Week</th>
                <th className="pb-3 px-3">Weight</th>
                <th className="pb-3 px-3">Series Reps</th>
                <th className="pb-3 px-3">Sets</th>
                <th className="pb-3 px-3">Volume</th>
                <th className="pb-3 px-3">Estimated 1RM</th>
                <th className="pb-3 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {history.weeks.map((w, idx) => {
                const isTrained = w.status === "TRAINED";
                const displayWeight = w.weight_lb ?? w.best_weight_lb ?? w.best_weight_kg;
                return (
                  <tr
                    key={idx}
                    className={`transition-colors ${isTrained ? "hover:bg-white/5" : "bg-white/[0.01] text-gray-500"}`}
                  >
                    <td className="py-3 px-3 font-medium text-gray-200 whitespace-nowrap">{w.week_label}</td>
                    <td className="py-3 px-3">
                      {isTrained ? (
                        <div>
                          <span className="font-bold text-white text-sm">
                            {displayWeight} lb
                          </span>
                          {w.weight_dropped && (
                            <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20 mt-1 max-w-fit">
                              <TrendingDown className="w-3 h-3 text-amber-400 shrink-0" />
                              <span>{w.weight_drop_note || "Dropped weight in later set"}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {isTrained ? (
                        <div>
                          <span className="font-mono font-bold text-white text-xs bg-white/5 px-2.5 py-1 rounded-lg border border-white/10 inline-block tracking-wide">
                            {w.reps_breakdown || `${w.reps} reps`}
                          </span>
                          {w.sets_detail && w.sets_detail.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1 mt-1.5">
                              {w.sets_detail.map((s) => (
                                <span
                                  key={s.set_num}
                                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                                    s.is_drop
                                      ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                      : "bg-white/5 text-gray-400 border border-white/5"
                                  }`}
                                  title={`Set ${s.set_num}: ${s.weight_lb} lb × ${s.reps} reps${s.is_drop ? " (Weight dropped)" : ""}`}
                                >
                                  S{s.set_num}: {s.reps}r {s.is_drop ? `(↓${s.weight_lb}lb)` : ""}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3 px-3 text-gray-400">
                      {isTrained ? `${w.sets}` : "—"}
                    </td>
                    <td className="py-3 px-3 text-gray-300 font-mono">
                      {isTrained && (w.volume_lb ?? w.volume_kg) ? `${(w.volume_lb ?? w.volume_kg)!.toLocaleString()} lb` : "—"}
                    </td>
                    <td className="py-3 px-3 font-semibold text-orange-400 font-mono">
                      {isTrained ? `${w.estimated_1rm} lb` : "—"}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isTrained
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                            : "bg-gray-800 text-gray-400 border border-gray-700/50"
                        }`}
                      >
                        {isTrained ? "TRAINED" : "NOT TRAINED"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
