"use client";

import { useEffect, useState, use, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Flame,
  Dumbbell,
  ChevronRight,
  X,
  Image as ImageIcon,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";
import { fetchActivityDetail, ActivityDetailResponse, BACKEND_URL } from "@/lib/api";


function ActivityDetailContent({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const fromParam = searchParams.get("from");
  const bracketParam = searchParams.get("bracket");
  const dateParam = searchParams.get("date");

  // Determine back navigation href and human-readable label
  let backLabel = "Back to Calendar";
  let fallbackHref = "/";

  if (fromParam === "running") {
    backLabel = bracketParam ? `Back to ${bracketParam} Running` : "Back to Running";
    fallbackHref = bracketParam ? `/running?bracket=${encodeURIComponent(bracketParam)}` : "/running";
  } else if (fromParam === "calendar" || (fromParam && fromParam.includes("-"))) {
    const targetDate = dateParam || (fromParam !== "calendar" ? fromParam : null);
    backLabel = "Back to Calendar";
    fallbackHref = targetDate ? `/?date=${targetDate}` : "/";
  } else if (dateParam) {
    backLabel = "Back to Calendar";
    fallbackHref = `/?date=${dateParam}`;
  }

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  };

  const [activity, setActivity] = useState<ActivityDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImageModal, setSelectedImageModal] = useState<{ url: string; name: string } | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const data = await fetchActivityDetail(id);
        setActivity(data);
      } catch (err: any) {
        console.error(err);
        setError("Failed to load activity details.");
      } finally {
        setLoading(false);
      }
    }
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

  if (error || !activity) {
    return (
      <div className="p-8 text-center bg-[#12151D] rounded-2xl border border-white/10 space-y-4">
        <p className="text-red-400 font-medium">{error || "Activity not found"}</p>
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{backLabel}</span>
        </button>
      </div>
    );
  }

  const isRunning = activity.type === "RUNNING";

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Back button - Preserves context (running hub or calendar date) */}
      <div>
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white transition-colors group cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>{backLabel}</span>
        </button>
      </div>

      {/* Header Banner */}
      <div
        className={`p-5 sm:p-8 rounded-3xl border shadow-xl relative overflow-hidden ${
          isRunning
            ? "bg-gradient-to-br from-[#0c2336] via-[#0E1520] to-[#12151D] border-cyan-500/30"
            : "bg-gradient-to-br from-[#2b170c] via-[#1c1410] to-[#12151D] border-orange-500/30"
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                  isRunning
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                    : "bg-orange-500/20 text-orange-300 border border-orange-500/30"
                }`}
              >
                {isRunning ? "🏃 Running" : "🏋️ Strength Training"}
              </span>
              <span className="text-xs text-gray-400">Garmin ID: {activity.garmin_activity_id}</span>
            </div>

            <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight">
              {activity.name}
            </h1>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm text-gray-300 mt-2">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-gray-400" />
                {new Date(activity.start_time_local).toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-gray-400" />
                {activity.duration_formatted}
              </span>
              {activity.calories && (
                <span className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-rose-400" />
                  {activity.calories} kcal
                </span>
              )}
            </div>
          </div>

          {/* Quick Stat Highlight */}
          <div className="flex items-center gap-3">
            {isRunning && activity.running && (
              <div className="px-5 py-3 rounded-2xl bg-cyan-950/60 border border-cyan-500/30 text-right">
                <span className="text-xs text-cyan-400 font-semibold block uppercase">Distance</span>
                <span className="text-2xl sm:text-3xl font-black text-white">{activity.running.distance_km} km</span>
              </div>
            )}
            {!isRunning && activity.strength && (
              <div className="px-5 py-3 rounded-2xl bg-orange-950/60 border border-orange-500/30 text-right">
                <span className="text-xs text-orange-400 font-semibold block uppercase">Total Volume</span>
                <span className="text-2xl sm:text-3xl font-black text-white">
                  {(activity.strength.total_volume_lb ?? activity.strength.total_volume_kg).toLocaleString()} lb
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* RUNNING SPECIFIC VIEW */}
      {/* ============================================================== */}
      {isRunning && activity.running && (
        <div className="space-y-8">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-[#12151D] p-4 rounded-2xl border border-white/5">
              <span className="text-xs text-gray-400 font-medium block mb-1">Average Pace</span>
              <span className="text-xl sm:text-2xl font-bold text-cyan-400">{activity.running.average_pace}</span>
            </div>
            <div className="bg-[#12151D] p-4 rounded-2xl border border-white/5">
              <span className="text-xs text-gray-400 font-medium block mb-1">Avg / Max Heart Rate</span>
              <span className="text-xl sm:text-2xl font-bold text-rose-400">
                {activity.average_hr || "—"} / {activity.max_hr || "—"} <span className="text-xs text-gray-400">bpm</span>
              </span>
            </div>
            <div className="bg-[#12151D] p-4 rounded-2xl border border-white/5">
              <span className="text-xs text-gray-400 font-medium block mb-1">Avg Cadence</span>
              <span className="text-xl sm:text-2xl font-bold text-white">
                {activity.running.avg_cadence ? `${activity.running.avg_cadence} spm` : "N/A"}
              </span>
            </div>
            <div className="bg-[#12151D] p-4 rounded-2xl border border-white/5">
              <span className="text-xs text-gray-400 font-medium block mb-1">Elevation Gain</span>
              <span className="text-xl sm:text-2xl font-bold text-white">
                +{activity.running.elevation_gain || 0} m
              </span>
            </div>
          </div>

          {/* Splits Table */}
          <div className="bg-[#12151D] rounded-2xl p-4 sm:p-6 border border-white/5 shadow-md">
            <h3 className="text-base sm:text-lg font-bold text-white mb-4 flex items-center gap-2">
              <span>Kilometer Splits (Garmin Laps)</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    <th className="pb-3 px-3">Km</th>
                    <th className="pb-3 px-3">Time</th>
                    <th className="pb-3 px-3">Pace</th>
                    <th className="pb-3 px-3">Avg HR</th>
                    <th className="pb-3 px-3">Max HR</th>
                    <th className="pb-3 px-3">Calories</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {activity.running.splits.map((split) => (
                    <tr key={split.lap_index} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-3 font-bold text-white">Km {split.lap_index}</td>
                      <td className="py-3 px-3 text-gray-300 font-mono">{split.duration_formatted}</td>
                      <td className="py-3 px-3 text-cyan-400 font-bold font-mono">{split.pace_formatted}</td>
                      <td className="py-3 px-3 text-rose-300">{split.average_hr ? `${split.average_hr} bpm` : "—"}</td>
                      <td className="py-3 px-3 text-rose-400">{split.max_hr ? `${split.max_hr} bpm` : "—"}</td>
                      <td className="py-3 px-3 text-gray-400">{split.calories || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Graphs (Pace & Heart Rate) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Pace per KM */}
            <div className="bg-[#12151D] rounded-2xl p-4 sm:p-6 border border-white/5">
              <h4 className="text-sm font-bold text-gray-200 mb-4">Pace Progression (Sec per Km)</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activity.running.splits}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#252938" />
                    <XAxis dataKey="lap_index" stroke="#6B7280" tickFormatter={(v) => `Km ${v}`} />
                    <YAxis stroke="#6B7280" domain={["auto", "auto"]} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#181C26", borderColor: "#374151", borderRadius: "12px" }}
                      formatter={(val: any) => [`${Math.floor(val / 60)}:${(val % 60).toFixed(0).padStart(2, "0")} /km`, "Pace"]}
                    />
                    <Bar dataKey="pace_sec_km" fill="#0284C7" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Heart Rate per KM */}
            <div className="bg-[#12151D] rounded-2xl p-4 sm:p-6 border border-white/5">
              <h4 className="text-sm font-bold text-gray-200 mb-4">Heart Rate per Km</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={activity.running.splits}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#252938" />
                    <XAxis dataKey="lap_index" stroke="#6B7280" tickFormatter={(v) => `Km ${v}`} />
                    <YAxis stroke="#6B7280" domain={["auto", "auto"]} />
                    <Tooltip contentStyle={{ backgroundColor: "#181C26", borderColor: "#374151", borderRadius: "12px" }} />
                    <Line type="monotone" dataKey="average_hr" name="Avg HR" stroke="#F43F5E" strokeWidth={3} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="max_hr" name="Max HR" stroke="#FB7185" strokeWidth={2} strokeDasharray="4 4" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* STRENGTH SPECIFIC VIEW */}
      {/* ============================================================== */}
      {!isRunning && activity.strength && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-orange-400" />
              <span>Logged Exercises ({activity.strength.exercise_count})</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {activity.strength.exercises.map((ex, index) => {
              const prog = ex.progression;
              return (
                <div
                  key={ex.exercise_instance_id}
                  className="bg-[#12151D] rounded-3xl p-4 sm:p-6 border border-white/5 shadow-md hover:border-white/10 transition-all space-y-4"
                >
                  {/* Top Exercise Header with Image Thumbnail */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/5">
                    <div className="flex items-center gap-3">
                      {ex.image_url ? (
                        <div
                          onClick={() => setSelectedImageModal({ url: ex.image_url!, name: ex.exercise_name })}
                          className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-white/[0.04] border border-white/10 shrink-0 p-1 flex items-center justify-center cursor-pointer hover:border-orange-500/50 hover:scale-105 transition-all shadow-sm"
                          title="Click to view full image"
                        >
                          <img
                            src={ex.image_url}
                            alt={ex.exercise_name}
                            className="max-h-full max-w-full object-contain filter drop-shadow"
                            onError={(e) => {
                              const target = e.currentTarget;
                              if (!target.src.includes(BACKEND_URL) && BACKEND_URL) {
                                target.src = `${BACKEND_URL}${ex.image_url}`;
                              }
                            }}
                          />
                        </div>
                      ) : (
                        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-orange-950/40 border border-orange-800/30 flex items-center justify-center text-orange-400 shrink-0">
                          <Dumbbell className="w-5 h-5" />
                        </div>
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-300 border border-orange-500/30">
                            {ex.muscle_group}
                          </span>
                          <span className="text-xs text-gray-400">Exercise #{index + 1}</span>
                          {ex.image_url && (
                            <button
                              type="button"
                              onClick={() => setSelectedImageModal({ url: ex.image_url!, name: ex.exercise_name })}
                              className="text-[10px] font-semibold text-orange-400 hover:text-orange-300 inline-flex items-center gap-1 bg-orange-500/10 hover:bg-orange-500/20 px-2 py-0.5 rounded-md border border-orange-500/20 transition-colors"
                            >
                              <ImageIcon className="w-3 h-3" />
                              <span>View Image</span>
                            </button>
                          )}
                        </div>
                        <h3 className="text-base sm:text-lg font-black text-white">{ex.exercise_name}</h3>
                      </div>
                    </div>

                    {/* Automatic Comparison Badge vs Last Valid Session */}
                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <div className="text-left sm:text-right">
                        <span className="text-xs font-semibold px-3 py-1 rounded-xl bg-white/5 border border-white/10 text-emerald-400 block whitespace-nowrap">
                          {prog.badge_text}
                        </span>
                        {prog.has_previous && prog.previous && (
                          <span className="text-[11px] text-gray-400 block mt-1">
                            Previous: {prog.previous.weight_lb ?? prog.previous.weight_kg} lb × {prog.previous.max_reps} reps
                          </span>
                        )}
                      </div>

                      <Link
                        href={`/exercises/${ex.exercise_id}`}
                        className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-colors"
                        title="View complete progression history"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </Link>
                    </div>
                  </div>

                  {/* Summary Metric Strip for this exercise */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 bg-[#0A0C10] p-3 rounded-2xl border border-white/5 text-center text-xs">
                    <div>
                      <span className="text-gray-400 block mb-0.5 text-[11px]">Best Weight</span>
                      <span className="text-sm sm:text-base font-black text-white">{ex.best_weight_lb ?? ex.best_weight_kg} lb</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5 text-[11px]">Max Reps</span>
                      <span className="text-sm sm:text-base font-black text-white">{ex.max_reps} reps</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5 text-[11px]">Active Sets</span>
                      <span className="text-sm sm:text-base font-black text-white">{ex.total_active_sets}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5 text-[11px]">Estimated 1RM</span>
                      <span className="text-sm sm:text-base font-black text-orange-400">
                        {prog.current.estimated_1rm} lb
                      </span>
                    </div>
                  </div>

                  {/* Sets Table with Dedicated Rest Column in Minutes */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-white/5 text-gray-400 font-medium">
                          <th className="py-2.5 px-3">Set</th>
                          <th className="py-2.5 px-3">Weight (lb)</th>
                          <th className="py-2.5 px-3">Reps</th>
                          <th className="py-2.5 px-3">Rest</th>
                          <th className="py-2.5 px-3 text-right">Volume (lb)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {ex.sets
                          .filter((s) => s.set_type === "ACTIVE")
                          .map((s, idx) => {
                            const weightVal = s.weight_lb ?? s.weight_kg ?? 0;
                            const repsVal = s.reps ?? 0;
                            const setVol = weightVal * repsVal;
                            const restMinText =
                              s.rest_minutes !== undefined && s.rest_minutes !== null
                                ? `${s.rest_minutes} min`
                                : s.rest_seconds
                                ? `${Math.round((s.rest_seconds / 60) * 10) / 10} min`
                                : "—";

                            return (
                              <tr
                                key={s.set_order || idx}
                                className="hover:bg-white/5 transition-colors"
                              >
                                <td className="py-2.5 px-3 font-semibold text-white">
                                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-white/5 text-xs text-orange-300 font-bold">
                                    {idx + 1}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 font-black text-white">
                                  {weightVal > 0 ? `${weightVal} lb` : "Bodyweight"}
                                </td>
                                <td className="py-2.5 px-3 font-bold text-gray-200">
                                  {repsVal > 0 ? `${repsVal} reps` : "—"}
                                </td>
                                <td className="py-2.5 px-3 text-cyan-300 font-medium">
                                  {restMinText !== "—" ? (
                                    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-cyan-950/40 border border-cyan-800/30">
                                      ⏱️ {restMinText}
                                    </span>
                                  ) : (
                                    <span className="text-gray-500">—</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-right text-gray-300">
                                  {setVol > 0 ? `${setVol.toLocaleString()} lb` : "—"}
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Exercise Image Lightbox Modal */}
      {selectedImageModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
          onClick={() => setSelectedImageModal(null)}
        >
          <div
            className="bg-[#181C26] rounded-3xl p-5 sm:p-7 max-w-lg w-full border border-white/10 shadow-2xl relative space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <span className="text-[10px] uppercase font-bold text-orange-400 tracking-wider">
                  Exercise Reference
                </span>
                <h3 className="text-lg sm:text-xl font-black text-white">{selectedImageModal.name}</h3>
              </div>
              <button
                onClick={() => setSelectedImageModal(null)}
                className="p-1.5 rounded-xl hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="w-full h-64 sm:h-80 rounded-2xl bg-gradient-to-b from-white/[0.04] to-transparent border border-white/5 flex items-center justify-center p-4">
              <img
                src={selectedImageModal.url}
                alt={selectedImageModal.name}
                className="max-h-full max-w-full object-contain filter drop-shadow-[0_12px_24px_rgba(0,0,0,0.7)]"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.includes(BACKEND_URL) && BACKEND_URL) {
                    target.src = `${BACKEND_URL}${selectedImageModal.url}`;
                  }
                }}
              />
            </div>

            <div className="text-center pt-2">
              <button
                onClick={() => setSelectedImageModal(null)}
                className="px-6 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ActivityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-gray-400">Loading activity details...</div>
      }
    >
      <ActivityDetailContent id={id} />
    </Suspense>
  );
}
