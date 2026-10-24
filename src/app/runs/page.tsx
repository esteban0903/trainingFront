"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Footprints, Loader2 } from "lucide-react";
import { fetchPlannedRuns, fetchRecentRunEffort, GymImpact, localISODate, PlannedRun, RecentRunEffort } from "@/lib/api";
import { PlannedSessionsList, RunSessionsPaste } from "@/components/RunSessions";
import { RecentRunsEffort } from "@/components/RunEffort";
import { useOwner } from "@/lib/owner";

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
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-orange-400 tracking-wider uppercase mb-1">
          <Footprints className="w-3.5 h-3.5" />
          <span>Run plan</span>
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-400" />}
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">Running</h1>
        <p className="text-xs text-gray-400 mt-1 max-w-xl">
          Paste your sessions: the type (easy, intervals, long) is read from the workout and they appear on the{" "}
          <Link href="/" className="text-orange-300 font-semibold">
            calendar
          </Link>
          . After each run, it is compared with your own history and Garmin data, and the next leg/glute day is
          adjusted.
        </p>
      </div>

      {owner && <RunSessionsPaste onSaved={load} />}

      <RecentRunsEffort runs={recent} impact={impact} />

      {message && <p className="text-[11px] text-gray-300">{message}</p>}

      <PlannedSessionsList runs={plannedRows} owner={owner} onChanged={load} />
    </div>
  );
}
