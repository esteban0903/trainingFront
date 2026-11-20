"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Settings as SettingsIcon,
  ShieldCheck,
  Database,
  Clock,
  CheckCircle2,
  Server,
  RefreshCw,
  AlertCircle,
  PlayCircle,
} from "lucide-react";
import { fetchSystemStatus, triggerGarminSync, fillExerciseMedia, SystemStatus } from "@/lib/api";
import { OwnerAccessCard } from "@/components/OwnerAccess";
import { AutoSendRunningToggle } from "@/components/RunSessions";
import { useOwner } from "@/lib/owner";
import { Badge, Card, CardHeader, Notice, PageHeader } from "@/components/ui";
import WeekScheduleCard from "@/components/WeekScheduleCard";
import { RunTargetsSettingsCard } from "@/components/RunTargets";
import PhotosCard from "@/components/PhotosCard";

export default function SettingsPage() {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [mediaBusy, setMediaBusy] = useState(false);
  const [mediaMsg, setMediaMsg] = useState<string | null>(null);
  const { owner, loading: ownerLoading, protected: isProtected } = useOwner();
  const router = useRouter();
  // a pairing link may land here (#pair=...): never bounce it away before it finishes
  const arrivedWithPairing = useRef<boolean | null>(null);
  if (arrivedWithPairing.current === null && typeof window !== "undefined") {
    arrivedWithPairing.current = window.location.hash.includes("pair=");
  }

  // Settings is for the owner only: visitors go back home
  useEffect(() => {
    if (!ownerLoading && isProtected && !owner && !arrivedWithPairing.current) router.replace("/");
  }, [ownerLoading, isProtected, owner, router]);

  /**
   * Downloads animations for every exercise that doesn't have one, in small batches.
   * The first time it also copies the exercise catalogs (~1-2 min), so it loops while the backend says "more".
   */
  const handleFillMedia = async () => {
    setMediaBusy(true);
    setMediaMsg("Looking up animations…");
    let found = 0;
    let checked = 0;
    let idle = 0;
    try {
      for (let i = 0; i < 60; i++) {
        const r = await fillExerciseMedia(6);
        found += r.found;
        checked += r.checked;
        const cat = r.catalog;
        const catalogMsg = cat.ready
          ? ""
          : `Loading exercise catalog (${cat.exercisedb.rows + cat.freedb.rows} exercises so far)… `;
        setMediaMsg(`${catalogMsg}Checked ${checked} · ${found} animations saved · ${r.remaining} left`);
        if (!r.more) break;
        // stop if the catalog stops growing and nothing gets processed (e.g. the API is down)
        idle = r.checked === 0 && cat.errors?.length ? idle + 1 : 0;
        if (idle >= 3) throw new Error(cat.errors?.join(" · ") || "The exercise catalog is not responding");
      }
      setMediaMsg(
        `Done: ${found} new animations saved (${checked} checked). Exercises without a confident match can be fixed from their page → “Find animation”.`
      );
    } catch (e: any) {
      setMediaMsg(`Error: ${e.message || e}`);
    } finally {
      setMediaBusy(false);
    }
  };

  const loadStatus = async () => {
    try {
      setLoading(true);
      const res = await fetchSystemStatus();
      setStatus(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleSyncNow = async () => {
    try {
      setSyncing(true);
      setSyncMessage(null);
      const res = await triggerGarminSync();
      const count = res.activities_new ?? 0;
      setSyncMessage({
        type: "success",
        text: `Sync completed successfully! ${count} new activities imported.`,
      });
      await loadStatus();
    } catch (err: any) {
      console.error(err);
      setSyncMessage({
        type: "error",
        text: err.message || "Failed to synchronize with Garmin Connect. Check credentials or tokens.",
      });
    } finally {
      setSyncing(false);
    }
  };

  // visitors never see the settings (they are redirected); a pairing link sees its result here
  if (ownerLoading || (isProtected && !owner)) {
    return (
      <div className="max-w-4xl">
        <OwnerAccessCard />
      </div>
    );
  }

  const stat = (label: string, value: React.ReactNode, hint: string, icon: React.ReactNode, tone: string) => (
    <div className="card flex items-center gap-4 p-5">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tone}`}>{icon}</span>
      <div className="min-w-0">
        <span className="block text-xs font-medium text-gray-400">{label}</span>
        <span className="block truncate text-lg font-semibold tracking-tight text-white">{value}</span>
        <span className="block truncate text-xs text-gray-400">{hint}</span>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        eyebrow="Settings"
        icon={<SettingsIcon className="h-3.5 w-3.5" />}
        title="Settings & system status"
        subtitle="Garmin connection, automatic sync, your gym rotation and device access."
      />

      {syncMessage && (
        <Notice tone={syncMessage.type === "success" ? "emerald" : "rose"} icon={syncMessage.type === "success" ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}>
          <div className="flex items-center justify-between gap-3">
            <span>{syncMessage.text}</span>
            <button onClick={() => setSyncMessage(null)} className="shrink-0 text-xs font-semibold opacity-70 hover:opacity-100">
              Dismiss
            </button>
          </div>
        </Notice>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stat("Stored activities", loading ? "…" : status?.total_activities_stored || 0, "Gym + running", <Database className="h-6 w-6" />, "bg-sky-500/10 text-sky-400")}
        {stat(
          "Garmin session",
          status?.has_tokens ? "Connected" : "Direct login",
          status?.has_tokens ? "Valid tokens" : "Email / password",
          <ShieldCheck className="h-6 w-6" />,
          status?.has_tokens ? "bg-emerald-500/10 text-emerald-400" : "bg-sky-500/10 text-sky-400"
        )}
        {stat("Database", "PostgreSQL", "Neon cloud · online", <Server className="h-6 w-6" />, "bg-violet-500/10 text-violet-400")}
      </div>

      <Card>
        <CardHeader
          icon={<Clock className="h-5 w-5" />}
          tone="sky"
          title="Daily synchronization"
          subtitle="Runs every evening at 7:00 PM (Colombia) and imports new workouts without duplicates."
          action={
            <div className="flex items-center gap-2">
              {owner && (
                <button onClick={handleSyncNow} disabled={syncing} className="btn-primary">
                  <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
                  {syncing ? "Syncing…" : "Sync now"}
                </button>
              )}
              <Badge tone="emerald">
                <CheckCircle2 className="h-3.5 w-3.5" /> Active
              </Badge>
            </div>
          }
        />
        {status?.last_sync && (
          <div className="well grid grid-cols-2 gap-4 p-4 text-sm sm:grid-cols-4">
            <div>
              <span className="eyebrow block">Status</span>
              <span className="font-semibold text-emerald-300">{status.last_sync.status}</span>
            </div>
            <div>
              <span className="eyebrow block">When</span>
              <span className="text-white">{status.last_sync.start ? new Date(status.last_sync.start).toLocaleString() : "—"}</span>
            </div>
            <div>
              <span className="eyebrow block">New activities</span>
              <span className="tabular text-white">{status.last_sync.new_activities}</span>
            </div>
            <div>
              <span className="eyebrow block">History from</span>
              <span className="text-white">Jul 7, 2025</span>
            </div>
            {status.last_sync.message && <p className="col-span-full text-xs italic text-gray-400">{status.last_sync.message}</p>}
          </div>
        )}
      </Card>

      <AutoSendRunningToggle />
      {owner && <WeekScheduleCard />}
      {owner && <RunTargetsSettingsCard />}
      {owner && <PhotosCard />}

      <Card>
        <CardHeader
          icon={<PlayCircle className="h-5 w-5" />}
          tone="orange"
          title="Exercise animations"
          subtitle="ExerciseDB GIFs (or free-exercise-db photos) are downloaded once and kept in your database. New exercises get theirs after each sync."
          action={
            owner && (
              <button onClick={handleFillMedia} disabled={mediaBusy} className="btn-primary shrink-0">
                <RefreshCw className={`h-4 w-4 ${mediaBusy ? "animate-spin" : ""}`} />
                {mediaBusy ? "Downloading…" : "Download missing"}
              </button>
            )
          }
        />
        {mediaMsg && <p className="rounded-xl border border-line bg-canvas px-3 py-2 text-xs text-gray-300">{mediaMsg}</p>}
      </Card>

      <OwnerAccessCard />
    </div>
  );
}
