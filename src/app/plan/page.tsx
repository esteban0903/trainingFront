"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { fetchTodayPlan, localISODate, TodayPlanResponse } from "@/lib/api";
import { ExerciseList } from "@/components/ExerciseTargets";
import { ErrorState, Notice, PageHeader, SectionHeader, Skeleton } from "@/components/ui";

/** The gym session of a coming day, with the weights as they look now. */
function PlannedSession() {
  const params = useSearchParams();
  const date = params.get("date") || localISODate();
  const split = params.get("split") || undefined;
  const [data, setData] = useState<TodayPlanResponse | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setError(false);
    setData(null);
    fetchTodayPlan(split, date).then(setData).catch(() => setError(true));
  }, [split, date]);
  useEffect(load, [load]);

  const [y, m, d] = date.split("-").map(Number);
  const dayLabel = new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const plan = data?.plan;
  const main = plan?.exercises.filter((e) => !e.skipped_last_time || e.superset) ?? [];
  const extra = plan?.exercises.filter((e) => e.skipped_last_time && !e.superset) ?? [];

  return (
    <div className="mx-auto max-w-3xl animate-fadeIn space-y-5">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Calendar
      </Link>
      <PageHeader eyebrow={dayLabel} title={plan?.label ?? (data ? "Rest day" : "Planned session")} />
      {error ? (
        <ErrorState message="Couldn't load this session." onRetry={load} />
      ) : !data ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : !plan ? (
        <p className="text-sm text-gray-400">No gym session on this day.</p>
      ) : (
        <>
          <Notice tone="orange" icon={<CalendarDays className="h-5 w-5" />}>
            This is how it looks now. The weights are worked out again that morning, with your sleep and your last runs, and then it goes to your watch.
          </Notice>
          <section className="space-y-3">
            <SectionHeader title="Exercises" hint="Tap one to see why it has that target" />
            <ExerciseList exercises={main} />
            {extra.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="px-1 text-sm text-gray-400">Also in this routine, skipped last time</p>
                <ExerciseList exercises={extra} compact />
              </div>
            )}
          </section>
          <Link href="/today" className="btn-secondary inline-flex">
            Change this day in &ldquo;This week&rdquo;
          </Link>
        </>
      )}
    </div>
  );
}

export default function PlanPage() {
  return (
    <Suspense fallback={<Skeleton className="h-40" />}>
      <PlannedSession />
    </Suspense>
  );
}
