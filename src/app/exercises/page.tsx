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
            <div key={i} className="h-[88px] bg-surface rounded-xl animate-pulse border border-line sm:h-56" />
          ))}
        </div>
      ) : exercises.length === 0 ? (
        <div className="p-12 text-center bg-surface rounded-2xl border border-line">
          <p className="text-gray-400 text-sm">No exercises found matching the selected filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {exercises.map((ex) => (
            <Link
              key={ex.id}
              href={`/exercises/${ex.id}`}
              className="card group flex items-center gap-3.5 p-3 transition-colors hover:border-orange-400/40 sm:flex-col sm:items-stretch sm:p-4"
            >
              <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1 sm:order-2 sm:h-40 sm:w-full sm:p-2">
                {ex.image_url ? (
                  <img
                    src={assetUrl(ex.image_url)}
                    alt=""
                    loading="lazy"
                    className="max-h-full max-w-full object-contain"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.src.includes(BACKEND_URL) && BACKEND_URL) target.src = `${BACKEND_URL}${ex.image_url}`;
                    }}
                  />
                ) : (
                  <Dumbbell className="h-6 w-6 text-gray-400" />
                )}
              </span>
              <span className="min-w-0 flex-1 sm:order-1 sm:flex-none">
                <span className="line-clamp-2 font-semibold leading-snug text-white group-hover:text-orange-300 sm:line-clamp-1">{ex.display_name}</span>
                <span className="mt-0.5 block text-xs text-gray-400">
                  <span className="text-orange-300">{ex.muscle_group}</span> · {ex.sessions_count} {ex.sessions_count === 1 ? "session" : "sessions"}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-gray-500 sm:hidden" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
