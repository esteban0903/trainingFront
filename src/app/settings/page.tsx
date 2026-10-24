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

  return (
    <div className="space-y-8 animate-fadeIn max-w-4xl">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 tracking-wider uppercase mb-1">
          <SettingsIcon className="w-3.5 h-3.5 text-cyan-400" />
          <span>System Settings</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          SETTINGS & SYSTEM STATUS
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          Manage system status, background scheduler, and cloud database connectivity.
        </p>
      </div>

      {syncMessage && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between border ${
            syncMessage.type === "success"
              ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-300"
              : "bg-red-950/40 border-red-500/40 text-red-300"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {syncMessage.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            )}
            <span className="text-xs sm:text-sm font-medium">{syncMessage.text}</span>
          </div>
          <button
            onClick={() => setSyncMessage(null)}
            className="text-xs opacity-75 hover:opacity-100 font-bold ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      <OwnerAccessCard />

      <AutoSendRunningToggle />

      {/* System Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Activities */}
        <div className="bg-[#12151D] p-5 rounded-2xl border border-white/5 shadow-md flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 block font-medium">Stored Activities</span>
            <span className="text-2xl font-black text-white">
              {loading ? "..." : status?.total_activities_stored || 0}
            </span>
          </div>
        </div>

        {/* Integration Status */}
        <div className="bg-[#12151D] p-5 rounded-2xl border border-white/5 shadow-md flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              status?.has_tokens
                ? "bg-emerald-500/10 text-emerald-400"
                : "bg-cyan-500/10 text-cyan-400"
            }`}
          >
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 block font-medium">Garmin Session</span>
            <span className="text-sm font-bold text-white block">
              {status?.has_tokens ? "Connected & Active" : "Direct Credentials"}
            </span>
            <span className="text-[11px] text-gray-500">
              {status?.has_tokens ? "Valid authentication tokens" : "Authenticates via email/password"}
            </span>
          </div>
        </div>

        {/* Database Status */}
        <div className="bg-[#12151D] p-5 rounded-2xl border border-white/5 shadow-md flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
            <Server className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 block font-medium">Database</span>
            <span className="text-sm font-bold text-white block">PostgreSQL</span>
            <span className="text-[11px] text-emerald-400 font-medium">Neon Cloud DB (Online)</span>
          </div>
        </div>
      </div>

      {/* Automatic Daily Sync Info Box */}
      <div className="bg-[#12151D] p-6 sm:p-7 rounded-3xl border border-white/10 shadow-lg space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">Daily Automatic Synchronization</h2>
              <span className="text-xs text-gray-400">Runs daily via Vercel Cron at 7:00 PM (19:00 COT)</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {owner && <button
              onClick={handleSyncNow}
              disabled={syncing}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold transition-all shadow-md shadow-cyan-500/20 active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Syncing with Garmin..." : "Sync Now"}</span>
            </button>}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Active</span>
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
          The cloud backend triggers automated daily synchronization with Garmin Connect every evening at 7:00 PM (Colombia Time / 00:00 UTC). It automatically retrieves new workouts, applies exercise classification rules, and synchronizes strength and running data without creating duplicates. You can also trigger an immediate sync at any time using the button above.
        </p>

        {status?.last_sync && (
          <div className="p-4 rounded-2xl bg-[#0E1118] border border-white/5 space-y-1">
            <span className="text-[11px] text-gray-400 uppercase font-semibold tracking-wider block">
              Last Sync Report
            </span>
            <div className="flex flex-wrap items-center gap-4 text-xs text-white">
              <span>
                <strong className="text-gray-400 font-normal">Status:</strong>{" "}
                <span className="text-emerald-400 font-semibold">{status.last_sync.status}</span>
              </span>
              {status.last_sync.start && (
                <span>
                  <strong className="text-gray-400 font-normal">Time:</strong>{" "}
                  {new Date(status.last_sync.start).toLocaleString()}
                </span>
              )}
              <span>
                <strong className="text-gray-400 font-normal">New Activities:</strong>{" "}
                {status.last_sync.new_activities}
              </span>
            </div>
            {status.last_sync.message && (
              <p className="text-xs text-gray-400 mt-1 italic">{status.last_sync.message}</p>
            )}
          </div>
        )}

        <div className="pt-2 border-t border-white/5 flex flex-wrap items-center gap-6 text-xs text-gray-400">
          <div>
            <span className="font-semibold text-gray-300">Historical Start Date:</span>{" "}
            <span className="text-cyan-400 font-mono">July 7, 2025</span>
          </div>
          <div>
            <span className="font-semibold text-gray-300">Cron Schedule:</span>{" "}
            <span className="text-white font-mono">19:00 COT (00:00 UTC)</span>
          </div>
          <div>
            <span className="font-semibold text-gray-300">Duplicate Check:</span>{" "}
            <span className="text-emerald-400 font-medium">Idempotent by Garmin Activity ID</span>
          </div>
        </div>
      </div>

      {/* Exercise animations (ExerciseDB GIFs + free-exercise-db photos) */}
      <div className="bg-[#12151D] rounded-3xl p-5 sm:p-6 border border-orange-500/20 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <PlayCircle className="w-5 h-5 text-orange-400" />
              Exercise animations
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Animations (ExerciseDB GIFs, or free-exercise-db photos when there is no GIF) are downloaded once and
              stored in your database. New exercises get theirs automatically after each sync.
            </p>
          </div>
          {owner && <button
            onClick={handleFillMedia}
            disabled={mediaBusy}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-black disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${mediaBusy ? "animate-spin" : ""}`} />
            {mediaBusy ? "Downloading…" : "Download missing animations"}
          </button>}
        </div>
        {mediaMsg && <p className="text-xs text-gray-300 bg-[#0A0C10] border border-white/5 rounded-xl px-3 py-2">{mediaMsg}</p>}
      </div>
    </div>
  );
}
