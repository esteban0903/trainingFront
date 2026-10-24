"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Dumbbell, Search, ArrowRight } from "lucide-react";
import { fetchExercises, ExerciseListItem, BACKEND_URL, assetUrl } from "@/lib/api";

const MUSCLE_GROUPS = [
  "All",
  "Chest",
  "Back",
  "Legs",
  "Biceps",
  "Triceps",
  "Shoulders",
  "Abs",
  "Other",
];

export default function ExercisesPage() {
  const [exercises, setExercises] = useState<ExerciseListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedGroup, setSelectedGroup] = useState("All");

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchExercises(selectedGroup, search);
      setExercises(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedGroup, search]);

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-orange-400 tracking-wider uppercase mb-1">
          <Dumbbell className="w-3.5 h-3.5" />
          <span>Strength Catalog</span>
        </div>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
          EXERCISES & CATEGORIES
        </h1>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Visual exercise references, muscle group classification, and historical performance tracking.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="space-y-3 sm:space-y-4">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search exercise by name (e.g. Bench Press, Squat, Curl, Pec Deck)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#12151D] border border-white/10 rounded-2xl pl-11 pr-4 py-3 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 transition-colors"
          />
        </div>

        {/* Muscle Group Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {MUSCLE_GROUPS.map((group) => {
            const isSelected = selectedGroup === group;
            return (
              <button
                key={group}
                onClick={() => setSelectedGroup(group)}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20"
                    : "bg-[#12151D] text-gray-400 hover:text-white border border-white/5 hover:border-white/10"
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>
      </div>

      {/* Exercise Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-44 bg-[#12151D] rounded-2xl animate-pulse border border-white/5" />
          ))}
        </div>
      ) : exercises.length === 0 ? (
        <div className="p-12 text-center bg-[#12151D] rounded-3xl border border-white/5">
          <p className="text-gray-400 text-sm">No exercises found matching the selected filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {exercises.map((ex) => (
            <div
              key={ex.id}
              className="bg-[#12151D] rounded-2xl p-4 sm:p-5 border border-white/5 hover:border-orange-500/30 transition-all flex flex-col justify-between group shadow-sm"
            >
              <div>
                {/* Header row: Category & Session count */}
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-orange-500/10 text-orange-400 border border-orange-500/20">
                    {ex.muscle_group}
                  </span>
                  <span className="text-xs text-gray-400 font-medium">
                    {ex.sessions_count} sessions
                  </span>
                </div>

                {/* Title */}
                <h3 className="text-base sm:text-lg font-black text-white group-hover:text-orange-300 transition-colors line-clamp-1">
                  {ex.display_name}
                </h3>

                {/* Image directly below title */}
                {ex.image_url ? (
                  <div className="my-3 w-full h-36 sm:h-44 rounded-2xl bg-gradient-to-b from-white/[0.04] to-white/[0.01] border border-white/5 flex items-center justify-center p-3 relative overflow-hidden group-hover:border-orange-500/30 transition-all">
                    <img
                      src={assetUrl(ex.image_url)}
                      alt={ex.display_name}
                      className="max-h-full max-w-full object-contain filter drop-shadow-[0_8px_16px_rgba(0,0,0,0.6)] group-hover:scale-105 transition-transform"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.src.includes(BACKEND_URL) && BACKEND_URL) {
                          target.src = `${BACKEND_URL}${ex.image_url}`;
                        }
                      }}
                    />
                  </div>
                ) : (
                  <div className="my-3 py-6 px-4 rounded-2xl bg-white/[0.02] border border-white/5 flex flex-col items-center justify-center gap-2 text-center text-xs text-gray-500">
                    <Dumbbell className="w-6 h-6 text-gray-600" />
                    <span className="text-[11px]">No image assigned</span>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                <Link
                  href={`/exercises/${ex.id}`}
                  className="text-xs font-semibold text-orange-400 hover:text-orange-300 flex items-center gap-1.5"
                >
                  <span>View Progression History</span>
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
