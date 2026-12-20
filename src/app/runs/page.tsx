"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Footprints, Loader2 } from "lucide-react";
import { fetchPlannedRuns, fetchRecentRunEffort, GymImpact, localISODate, PlannedRun, RecentRunEffort } from "@/lib/api";
import { PlannedSessionsList, RunSessionsPaste } from "@/components/RunSessions";
import { RecentRunsEffort } from "@/components/RunEffort";
import { RunTargetsCard } from "@/components/RunTargets";
import { RunAutoCard } from "@/components/RunAuto";
import { ExportWeekButton } from "@/components/RunExport";
import { useOwner } from "@/lib/owner";
import { PageHeader } from "@/components/ui";

/** Upcoming sessions shown below the paste box (about 4 months ahead). */
const AHEAD_DAYS = 120;

export default function RunPlanPage() {
  const [plannedRows, setPlannedRows] = useState<PlannedRun[]>([]);
  const [recent, setRecent] = useState<RecentRunEffort[]>([]);
  const [impact, setImpact] = useState<GymImpact | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const { owner } = useOwner();

  const load = useCallback(async () => {
    const start = localISODate();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + AHEAD_DAYS);
    try {
      setLoading(true);
      setMessage(null);
      const [rows, eff] = await Promise.all([
        fetchPlannedRuns(start, localISODate(endDate)),
        fetchRecentRunEffort(5).catch(() => ({ runs: [], latest_gym_impact: null })),
      ]);
      setPlannedRows(rows);
      setRecent(eff.runs);
      setImpact(eff.latest_gym_impact);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not load the plan");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5 max-w-3xl mx-auto animate-fadeIn">
      <PageHeader
        eyebrow="Running"
        icon={loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Footprints className="h-3.5 w-3.5" />}
        title="Run plan"
        subtitle={
          <>
            Paste your sessions: the type (easy, intervals, long) is read from the workout and they appear on the{" "}
            <Link href="/" className="font-semibold text-orange-300 hover:text-orange-200">
              calendar
            </Link>
            . After each run it is compared with your own history and Garmin data, and the next leg/glute day is adjusted.
          </>
        }
        actions={
          <>
            <ExportWeekButton />
            <Link href="/running" className="btn-secondary btn-sm">
              Running analytics →
            </Link>
          </>
        }
      />

      <RunAutoCard onChanged={load} />

      {owner && <RunSessionsPaste onSaved={load} />}

      <RecentRunsEffort runs={recent} impact={impact} />

      {message && <p className="text-xs text-gray-300">{message}</p>}

      <RunTargetsCard days={7} />
      <PlannedSessionsList runs={plannedRows} owner={owner} onChanged={load} />
    </div>
  );
}
