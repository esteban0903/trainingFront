"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Dumbbell, Search, ArrowRight } from "lucide-react";
import { fetchExercises, ExerciseListItem, BACKEND_URL, assetUrl } from "@/lib/api";
import { PageHeader } from "@/components/ui";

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
      <PageHeader
        eyebrow="Exercises"
        icon={<Dumbbell className="h-3.5 w-3.5" />}
        title="Exercise library"
        subtitle="Browse by muscle group and open any exercise to see how your weights and reps have progressed."
      />

      {/* Filter and Search Bar */}
      <div className="space-y-3 sm:space-y-4">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search exercises (e.g. bench press, squat, curl)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input !pl-11 !py-3"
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
                className={`px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  isSelected
                    ? "bg-orange-500 text-black"
                    : "bg-surface text-gray-300 hover:text-white border border-line hover:border-line-strong"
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
            <div key={i} className="h-44 bg-surface rounded-xl animate-pulse border border-line" />
          ))}
        </div>
      ) : exercises.length === 0 ? (
        <div className="p-12 text-center bg-surface rounded-2xl border border-line">
          <p className="text-gray-400 text-sm">No exercises found matching the selected filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {exercises.map((ex) => (
            <div
              key={ex.id}
              className="bg-surface rounded-xl p-4 sm:p-5 border border-line hover:border-orange-500/30 transition-all flex flex-col justify-between group shadow-sm"
            >
              <div>
                {/* Header row: Category & Session count */}
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-orange-500/10 text-orange-400 border border-orange-500/20">
                    {ex.muscle_group}
                  </span>
                  <span className="text-xs text-gray-400 font-medium">
                    {ex.sessions_count} sessions
                  </span>
                </div>

                {/* Title */}
                <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-orange-300 transition-colors line-clamp-1">
                  {ex.display_name}
                </h3>

                {/* Image directly below title */}
                {ex.image_url ? (
                  <div className="my-3 w-full h-36 sm:h-44 rounded-xl bg-gradient-to-b from-white/[0.04] to-white/[0.01] border border-line flex items-center justify-center p-3 relative overflow-hidden group-hover:border-orange-500/30 transition-all">
                    <img
                      src={assetUrl(ex.image_url)}
                      alt={ex.display_name}
                      loading="lazy"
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
                  <div className="my-3 py-6 px-4 rounded-xl bg-white/[0.02] border border-line flex flex-col items-center justify-center gap-2 text-center text-xs text-gray-400">
                    <Dumbbell className="w-6 h-6 text-gray-500" />
                    <span className="text-xs">No image assigned</span>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-line flex items-center justify-between">
                <Link
                  href={`/exercises/${ex.id}`}
                  className="text-xs font-semibold text-orange-400 hover:text-orange-300 flex items-center gap-1.5"
                >
                  <span>View progression</span>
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
