"use client";

import { useCallback, useEffect, useState, use, Suspense } from "react";
import Link from "next/link";
import { RunEffortCard } from "@/components/RunEffort";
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
  Heart,
  Zap,
  Loader2,
} from "lucide-react";
import {
  fetchActivityDetail,
  updateSetWarmup,
  ActivityDetailResponse,
  RunningSplitData,
  StrengthSetData,
  BACKEND_URL,
  assetUrl,
  fmtWeight,
} from "@/lib/api";
import { useOwner } from "@/lib/owner";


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

  const [savingSet, setSavingSet] = useState<number | null>(null);

  const loadData = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        const data = await fetchActivityDetail(id);
        setActivity(data);
      } catch (err: any) {
        console.error(err);
        setError("Failed to load activity details.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const { owner } = useOwner();

  const toggleWarmup = async (set: StrengthSetData) => {
    if (!set.id) return;
    try {
      setSavingSet(set.id);
      await updateSetWarmup(set.id, !set.is_warmup);
      await loadData(true);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingSet(null);
    }
  };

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
            </div>

            <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight">
              {activity.split_emoji ? `${activity.split_emoji} ` : ""}
              {activity.name}
            </h1>
            {activity.original_name && activity.original_name !== activity.name && (
              <p className="text-[11px] text-gray-500 mt-0.5">Garmin name: “{activity.original_name}”</p>
            )}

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

          {activity.effort && <RunEffortCard effort={activity.effort} />}

          {/* Laps */}
          <LapsList splits={activity.running.splits} />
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
                            src={assetUrl(ex.image_url)}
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
                        <span
                          className={`text-xs font-semibold px-3 py-1 rounded-xl border inline-block ${
                            prog.status === "NEW_PR"
                              ? "bg-yellow-500/10 border-yellow-500/30 text-yellow-300"
                              : prog.status.startsWith("PROGRESSION")
                              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                              : prog.status === "REGRESSION" || prog.status === "DELOAD_VOLUME"
                              ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
                              : "bg-white/5 border-white/10 text-gray-300"
                          }`}
                        >
                          {prog.badge_text}
                        </span>
                        {prog.has_previous && prog.previous && (
                          <span className="text-[11px] text-gray-400 block mt-1">
                            Last time: {fmtWeight(prog.previous.weight_lb ?? prog.previous.weight_kg)} lb × {prog.previous.max_reps} reps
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
                      <span className="text-gray-400 block mb-0.5 text-[11px]">Top Weight</span>
                      <span className="text-sm sm:text-base font-black text-white">{ex.best_weight_lb ?? ex.best_weight_kg} lb</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5 text-[11px]">Reps @ Top</span>
                      <span className="text-sm sm:text-base font-black text-white">{ex.max_reps} reps</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5 text-[11px]">Working Sets</span>
                      <span className="text-sm sm:text-base font-black text-white">{ex.total_active_sets}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5 text-[11px]">Estimated 1RM</span>
                      <span className="text-sm sm:text-base font-black text-orange-400">
                        {prog.current.estimated_1rm} lb
                      </span>
                    </div>
                  </div>

                  {/* Sets */}
                  <div className="space-y-1.5">
                    {(() => { let workNo = 0; return ex.sets
                      .filter((st) => st.set_type !== "REST")
                      .map((st, idx) => {
                        const w = st.weight_lb ?? st.weight_kg ?? 0;
                        const reps = st.reps ?? 0;
                        const warm = !!st.is_warmup || st.set_type === "WARMUP";
                        if (!warm) workNo += 1;
                        const rest =
                          st.rest_minutes != null
                            ? `${st.rest_minutes}′`
                            : st.rest_seconds
                            ? `${Math.round((st.rest_seconds / 60) * 10) / 10}′`
                            : null;
                        return (
                          <div
                            key={st.id ?? idx}
                            className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 border ${
                              warm ? "bg-transparent border-dashed border-white/10 opacity-60" : "bg-[#0A0C10] border-white/5"
                            }`}
                          >
                            <span
                              className={`w-6 h-6 shrink-0 rounded-lg flex items-center justify-center text-[11px] font-black ${
                                warm ? "bg-white/5 text-gray-500" : "bg-orange-500/15 text-orange-300"
                              }`}
                            >
                              {warm ? "W" : workNo}
                            </span>
                            <span className={`text-sm font-black ${warm ? "text-gray-400" : "text-white"}`}>
                              {w > 0 ? `${fmtWeight(w)} lb` : "Bodyweight"}
                            </span>
                            <span className="text-sm font-bold text-gray-400">× {reps || "—"}</span>
                            <span className="flex-1" />
                            {rest && !warm && (
                              <span className="text-[10px] font-semibold text-cyan-300/80 bg-cyan-950/40 border border-cyan-800/30 rounded-md px-1.5 py-0.5">
                                rest {rest}
                              </span>
                            )}
                            {!owner && warm && (
                              <span className="text-[10px] font-bold px-2 py-1 rounded-lg border border-amber-500/40 text-amber-300 bg-amber-500/10">
                                Warm-up
                              </span>
                            )}
                            {st.id && owner && (
                              <button
                                type="button"
                                onClick={() => toggleWarmup(st)}
                                disabled={savingSet === st.id}
                                className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition-colors ${
                                  warm
                                    ? "border-amber-500/40 text-amber-300 bg-amber-500/10"
                                    : "border-white/10 text-gray-500 hover:text-gray-300"
                                }`}
                                title={warm ? "Counted as warm-up (tap to count it as a working set)" : "Mark as warm-up"}
                              >
                                {savingSet === st.id ? <Loader2 className="w-3 h-3 animate-spin" /> : warm ? "Warm-up" : "W?"}
                              </button>
                            )}
                          </div>
                        );
                      }); })()}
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
                src={assetUrl(selectedImageModal.url)}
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


function lapLabel(sp: RunningSplitData, idx: number, allKm: boolean): { title: string; sub: string } {
  const meters = sp.distance_m ?? Math.round(sp.distance_km * 1000);
  if (allKm) return { title: `Km ${idx + 1}`, sub: sp.duration_formatted };
  const dist = meters >= 1000 ? `${(meters / 1000).toFixed(2)} km` : `${meters} m`;
  return { title: `Lap ${idx + 1}`, sub: `${dist} · ${sp.duration_formatted}` };
}

/**
 * Garmin laps as a vertical list (no horizontal scrolling on phones).
 * The bar shows relative speed: longer = faster. Works for km splits and
 * for interval sessions (200 m / 400 m laps).
 */
function LapsList({ splits }: { splits: RunningSplitData[] }) {
  if (!splits || splits.length === 0) {
    return (
      <div className="bg-[#12151D] rounded-2xl p-6 border border-white/5 text-center text-sm text-gray-400">
        No laps recorded for this run.
      </div>
    );
  }
  const valid = splits.filter((s) => s.pace_sec_km > 0 && s.pace_sec_km < 1200);
  const fastest = valid.length ? Math.min(...valid.map((s) => s.pace_sec_km)) : 0;
  const slowest = valid.length ? Math.max(...valid.map((s) => s.pace_sec_km)) : 0;
  const allKm = splits.every((s, i) => {
    const m = s.distance_m ?? s.distance_km * 1000;
    return Math.abs(m - 1000) < 60 || i === splits.length - 1;
  });
  const maxHr = Math.max(0, ...splits.map((s) => s.average_hr || 0));

  return (
    <div className="bg-[#12151D] rounded-2xl p-3.5 sm:p-5 border border-white/5 shadow-md">
      <div className="flex items-baseline justify-between mb-3 px-1">
        <h3 className="text-sm sm:text-base font-bold text-white">{allKm ? "Kilometer splits" : "Laps"}</h3>
        <span className="text-[10px] text-gray-500">bar = speed · ⚡ fastest</span>
      </div>
      <div className="space-y-1.5">
        {splits.map((sp, idx) => {
          const { title, sub } = lapLabel(sp, idx, allKm);
          const ok = sp.pace_sec_km > 0 && sp.pace_sec_km < 1200;
          const range = slowest - fastest || 1;
          const pct = ok ? 35 + ((slowest - sp.pace_sec_km) / range) * 65 : 0;
          const isFastest = ok && sp.pace_sec_km === fastest && valid.length > 1;
          const hrHigh = sp.average_hr && maxHr ? sp.average_hr >= maxHr - 3 : false;
          return (
            <div
              key={`${sp.lap_index}-${idx}`}
              className={`grid grid-cols-[78px_1fr_auto] items-center gap-2.5 rounded-xl px-2.5 py-2 ${
                isFastest ? "bg-cyan-500/10 border border-cyan-500/30" : "bg-[#0A0C10] border border-white/5"
              }`}
            >
              <div className="min-w-0">
                <span className="block text-xs font-black text-white">{title}</span>
                <span className="block text-[10px] text-gray-500 truncate">{sub}</span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black font-mono text-cyan-300 whitespace-nowrap">
                    {ok ? sp.pace_formatted.replace(" /km", "") : "—"}
                  </span>
                  <span className="text-[9px] text-gray-500">/km</span>
                  {isFastest && <Zap className="w-3 h-3 text-yellow-400" />}
                </div>
                <div className="h-1.5 mt-1 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${isFastest ? "bg-cyan-400" : "bg-cyan-700"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
              <div className="text-right">
                {sp.average_hr ? (
                  <span className={`inline-flex items-center gap-1 text-xs font-bold ${hrHigh ? "text-rose-300" : "text-rose-400/70"}`}>
                    <Heart className="w-3 h-3" />
                    {sp.average_hr}
                  </span>
                ) : (
                  <span className="text-xs text-gray-600">—</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
