"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, Info } from "lucide-react";
import { fetchNextWeekRecommendations, RecommendationItem } from "@/lib/api";

export default function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const data = await fetchNextWeekRecommendations();
        setRecommendations(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-purple-400 tracking-wider uppercase mb-1">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Progressive Overload</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          NEXT WEEK RECOMMENDATIONS
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          Data-driven suggestions for upcoming strength sessions based on your historical progression and volume consistency.
        </p>
      </div>

      {/* Transparent Disclaimer Box */}
      <div className="bg-[#12151D] p-5 rounded-2xl border border-white/10 flex items-start gap-3">
        <Info className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
        <div className="text-xs text-gray-300 leading-relaxed">
          <strong className="text-white">Algorithm Transparency:</strong> Recommendations are calculated by analyzing your most recent valid sessions (load, completed reps, target volume, and RPE/rest intervals). They serve as a practical progressive overload guideline rather than rigid prescriptions.
        </div>
      </div>

      {/* Recommendations Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-60 bg-[#12151D] rounded-3xl animate-pulse border border-white/5" />
          ))}
        </div>
      ) : recommendations.length === 0 ? (
        <div className="p-12 text-center bg-[#12151D] rounded-3xl border border-white/5">
          <p className="text-gray-400 text-sm">
            Not enough historical sessions recorded to generate recommendations yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {recommendations.map((rec) => (
            <div
              key={rec.exercise_id}
              className="bg-[#12151D] rounded-3xl p-6 border border-white/5 hover:border-purple-500/30 transition-all shadow-md flex flex-col justify-between space-y-4"
            >
              <div>
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-white/5">
                  <div>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      {rec.muscle_group}
                    </span>
                    <h3 className="text-xl font-bold text-white mt-1.5">{rec.exercise_name}</h3>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-gray-400 block font-medium">Confidence</span>
                    <span className="text-xs font-bold text-purple-400">
                      {(rec.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>

                {/* Target Strip */}
                <div className="grid grid-cols-3 gap-3 bg-[#0A0C10] p-3.5 rounded-2xl border border-white/5 text-center mt-4">
                  <div>
                    <span className="text-[11px] text-gray-400 block mb-0.5">Suggested Weight</span>
                    <span className="text-xl font-black text-white">{rec.suggested_weight} lb</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-gray-400 block mb-0.5">Target Reps</span>
                    <span className="text-xl font-black text-purple-300">{rec.suggested_reps}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-gray-400 block mb-0.5">Sets</span>
                    <span className="text-xl font-black text-white">{rec.suggested_sets}</span>
                  </div>
                </div>

                {/* Reasons List */}
                <div className="mt-4 space-y-1.5">
                  <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                    Recommendation Rationale:
                  </span>
                  <ul className="space-y-1 text-xs text-gray-300">
                    {rec.reasons.map((reason, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-purple-400 font-bold">•</span>
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Footer link to exercise */}
              <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                <span className="text-[11px] text-gray-500">
                  Last session: {rec.latest_performance.weight_lb ?? rec.latest_performance.weight_kg} lb × {rec.latest_performance.reps} reps
                </span>
                <Link
                  href={`/exercises/${rec.exercise_id}`}
                  className="text-xs font-semibold text-purple-400 hover:text-purple-300 flex items-center gap-1 group"
                >
                  <span>View history</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
