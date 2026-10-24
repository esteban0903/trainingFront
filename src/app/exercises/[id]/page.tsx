"use client";

import { useEffect, useMemo, useState, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Dumbbell,
  Trophy,
  TrendingUp,
  TrendingDown,
  Target,
  ChevronDown,
  CalendarX,
} from "lucide-react";
import {
  fetchExerciseHistory,
  ExerciseHistoryResponse,
  ExerciseHistoryWeek,
  BACKEND_URL,
  assetUrl,
  fmtShortDate,
  fmtWeight,
} from "@/lib/api";
import WeightProgressChart, { WeightPoint } from "@/components/WeightProgressChart";
import ExerciseMediaCard from "@/components/ExerciseMediaCard";

type HistoryRow =
  | { kind: "session"; week: ExerciseHistoryWeek; prevWeight: number | null }
  | { kind: "gap"; weeks: number; from: string; to: string };

const INITIAL_ROWS = 8;

export default function ExerciseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [history, setHistory] = useState<ExerciseHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!history) setLoading(true);
        const data = await fetchExerciseHistory(id);
        if (!cancelled) setHistory(data);
      } catch (err) {
        console.error(err);
        if (!cancelled) setError("Failed to load exercise history.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const trained = useMemo(
    () => (history?.weeks || []).filter((w) => w.status === "TRAINED"),
    [history]
  );

  const chartPoints: WeightPoint[] = useMemo(
    () =>
      trained.map((w) => ({
        date: w.session_date || w.week_start,
        weight: (w.weight_lb ?? w.best_weight_lb ?? w.best_weight_kg ?? 0) as number,
        reps: (w.sets_detail || []).map((s) => s.reps),
      })),
    [trained]
  );

  // Newest first; consecutive skipped weeks collapsed into a single "gap" row.
  const rows: HistoryRow[] = useMemo(() => {
    if (!history) return [];
    const weeks = history.weeks;
    const out: HistoryRow[] = [];
    let lastTrainedIdx = -1;
    for (let i = weeks.length - 1; i >= 0; i--) {
      if (weeks[i].status === "TRAINED") {
        lastTrainedIdx = i;
        break;
      }
    }
    let gap: ExerciseHistoryWeek[] = [];
    const flushGap = () => {
      if (gap.length) {
        out.push({ kind: "gap", weeks: gap.length, from: gap[gap.length - 1].week_start, to: gap[0].week_end });
        gap = [];
      }
    };
    for (let i = lastTrainedIdx; i >= 0; i--) {
      const w = weeks[i];
      if (w.status === "TRAINED") {
        flushGap();
        let prevWeight: number | null = null;
        for (let j = i - 1; j >= 0; j--) {
          if (weeks[j].status === "TRAINED") {
            prevWeight = (weeks[j].weight_lb ?? weeks[j].best_weight_lb ?? null) as number | null;
            break;
          }
        }
        out.push({ kind: "session", week: w, prevWeight });
      } else {
        gap.push(w);
      }
    }
    flushGap();
    return out;
  }, [history]);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-5 w-32 bg-white/5 rounded-lg" />
        <div className="h-32 bg-[#12151D] rounded-3xl border border-white/5" />
        <div className="h-72 bg-[#12151D] rounded-3xl border border-white/5" />
        <div className="h-64 bg-[#12151D] rounded-3xl border border-white/5" />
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

  const rec = history.recommendation;
  const visibleRows = showAll ? rows : rows.slice(0, INITIAL_ROWS);
  const currentWeekTrained = history.weeks[history.weeks.length - 1]?.status === "TRAINED";

  return (
    <div className="space-y-5 sm:space-y-6 animate-fadeIn max-w-3xl mx-auto">
      <Link
        href="/exercises"
        className="inline-flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        <span>Back to Exercises</span>
      </Link>

      {/* Header */}
      <div className="bg-[#12151D] p-4 sm:p-6 rounded-3xl border border-white/5 shadow-xl">
        <div className="flex items-center gap-3 sm:gap-4">
          {history.image_url ? (
            <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl bg-white/[0.04] border border-white/10 shrink-0 p-1.5 flex items-center justify-center">
              <img
                src={assetUrl(history.image_url)}
                alt={history.exercise_name}
                className="max-h-full max-w-full object-contain"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (BACKEND_URL && !target.src.includes(BACKEND_URL)) {
                    target.src = `${BACKEND_URL}${history.image_url}`;
                  }
                }}
              />
            </div>
          ) : (
            <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl bg-orange-950/40 border border-orange-800/30 flex items-center justify-center text-orange-400 shrink-0">
              <Dumbbell className="w-7 h-7" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-300 border border-orange-500/30 uppercase tracking-wider">
              {history.muscle_group}
            </span>
            <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight mt-1 leading-tight">
              {history.exercise_name}
            </h1>
            <p className="text-[11px] text-gray-500 mt-0.5">
              {history.trained_weeks_count} sessions · {history.skipped_weeks_count} weeks skipped
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-3 bg-[#0A0C10] p-3 rounded-2xl border border-white/5 shrink-0">
            <Trophy className="w-6 h-6 text-yellow-400" />
            <div>
              <span className="text-[10px] text-gray-500 font-bold uppercase block">Best</span>
              <span className="text-lg font-black text-white">
                {fmtWeight(history.all_time_pr_weight_lb ?? history.all_time_pr_weight_kg)} lb
                <span className="text-xs text-gray-400 font-semibold"> × {history.all_time_pr_reps}</span>
              </span>
            </div>
          </div>
        </div>
        <div className="sm:hidden mt-3 flex items-center gap-2 text-xs text-gray-300 bg-[#0A0C10] px-3 py-2 rounded-xl border border-white/5">
          <Trophy className="w-4 h-4 text-yellow-400" />
          <span>Best:</span>
          <span className="font-black text-white">
            {fmtWeight(history.all_time_pr_weight_lb ?? history.all_time_pr_weight_kg)} lb × {history.all_time_pr_reps}
          </span>
        </div>
      </div>

      {/* Next session target */}
      {rec && (
        <div className="rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-950/40 via-[#12151D] to-[#12151D] p-4 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
              <Target className="w-4 h-4" />
              Next session target
            </span>
            {rec.headline && (
              <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {rec.headline}
              </span>
            )}
          </div>
          <div className="flex items-end gap-3 flex-wrap">
            <span className="text-3xl sm:text-4xl font-black text-white leading-none">
              {rec.suggested_weight > 0 ? `${fmtWeight(rec.suggested_weight)} lb` : "Bodyweight"}
            </span>
            <span className="text-base sm:text-lg font-bold text-emerald-300 leading-none pb-0.5">
              {rec.suggested_sets} × {rec.suggested_reps} reps
            </span>
          </div>
          <ul className="space-y-1 text-xs text-gray-300">
            {rec.reasons.map((r, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-emerald-500">•</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Animated demo (ExerciseDB) */}
      <ExerciseMediaCard
        exerciseId={history.exercise_id}
        exerciseName={history.exercise_name}
        imageUrl={history.media?.status === "OK" ? history.image_url : null}
        media={history.media}
        onChanged={() => setReloadKey((k) => k + 1)}
      />

      {/* Weight progress */}
      <div className="bg-[#12151D] rounded-3xl p-4 sm:p-6 border border-white/5 space-y-3">
        <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-orange-400" />
          Weight progress
        </h3>
        <WeightProgressChart points={chartPoints} />
      </div>

      {/* Session history */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between px-1">
          <h3 className="text-sm sm:text-base font-bold text-white">Session history</h3>
          <span className="text-[11px] text-gray-500">newest first · working sets only</span>
        </div>

        {!currentWeekTrained && rows.length > 0 && (
          <div className="flex items-center gap-2 text-[11px] text-gray-500 px-1">
            <CalendarX className="w-3.5 h-3.5" />
            Not trained this week yet
          </div>
        )}

        <div className="space-y-2.5">
          {visibleRows.map((row, idx) =>
            row.kind === "gap" ? (
              <div key={`gap-${idx}`} className="flex items-center gap-3 px-2">
                <div className="h-px flex-1 bg-white/5" />
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  {row.weeks} {row.weeks === 1 ? "week" : "weeks"} skipped
                </span>
                <div className="h-px flex-1 bg-white/5" />
              </div>
            ) : (
              <SessionCard key={row.week.week_start} week={row.week} prevWeight={row.prevWeight} />
            )
          )}
        </div>

        {rows.length > INITIAL_ROWS && (
          <button
            onClick={() => setShowAll((v) => !v)}
            className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-xs font-bold text-gray-300 transition-colors"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${showAll ? "rotate-180" : ""}`} />
            {showAll ? "Show less" : `Show all (${trained.length} sessions)`}
          </button>
        )}
      </div>
    </div>
  );
}

function SessionCard({ week, prevWeight }: { week: ExerciseHistoryWeek; prevWeight: number | null }) {
  const top = (week.weight_lb ?? week.best_weight_lb ?? 0) as number;
  const diff = prevWeight !== null ? Math.round((top - prevWeight) * 10) / 10 : null;
  const sets = week.sets_detail || [];
  const dateIso = week.session_date || week.week_start;
  const weekday = (() => {
    const [y, m, d] = dateIso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short" });
  })();

  return (
    <div className="bg-[#12151D] rounded-2xl border border-white/5 p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="text-sm font-bold text-white">{fmtShortDate(dateIso)}</span>
          <span className="text-[11px] text-gray-500 ml-1.5">{weekday}</span>
          {week.sessions_in_week > 1 && (
            <span className="text-[10px] text-gray-500 ml-1.5">· best of {week.sessions_in_week}</span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-base font-black text-white">{top > 0 ? `${fmtWeight(top)} lb` : "Bodyweight"}</span>
          {diff !== null && diff !== 0 && (
            <span
              className={`inline-flex items-center gap-0.5 text-[11px] font-black px-1.5 py-0.5 rounded-md ${
                diff > 0 ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"
              }`}
            >
              {diff > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {diff > 0 ? "+" : ""}
              {diff}
            </span>
          )}
          {diff === 0 && <span className="text-[11px] font-bold text-gray-500 px-1.5">=</span>}
        </div>
      </div>

      {sets.length > 0 && (
        <div className="mt-3 grid grid-cols-4 sm:grid-cols-6 gap-1.5">
          {sets.map((s) => {
            const lighter = s.weight_lb < top;
            return (
              <div
                key={s.set_num}
                className={`rounded-xl px-1 py-1.5 text-center border ${
                  lighter ? "bg-amber-500/10 border-amber-500/25" : "bg-white/[0.04] border-white/5"
                }`}
              >
                <span className="block text-[9px] font-bold text-gray-500 uppercase">Set {s.set_num}</span>
                <span className="block text-lg font-black text-white leading-tight">{s.reps}</span>
                <span className={`block text-[9px] font-semibold ${lighter ? "text-amber-300" : "text-gray-500"}`}>
                  {lighter ? `${fmtWeight(s.weight_lb)} lb` : "reps"}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-gray-500">
        <span>{week.sets ?? sets.length} sets</span>
        {(week.volume_lb ?? 0) > 0 && <span>{Math.round(week.volume_lb as number).toLocaleString()} lb volume</span>}
        {(week.warmup_sets ?? 0) > 0 && (
          <span className="text-gray-600">+{week.warmup_sets} warm-up {week.warmup_sets === 1 ? "set" : "sets"} hidden</span>
        )}
        {week.weight_dropped && <span className="text-amber-400/80">{week.weight_drop_note}</span>}
      </div>
    </div>
  );
}
