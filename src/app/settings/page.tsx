"use client";

import { useEffect, useState } from "react";
import {
  Settings as SettingsIcon,
  ShieldCheck,
  Database,
  Clock,
  CheckCircle2,
  Server,
} from "lucide-react";
import { fetchSystemStatus, SystemStatus } from "@/lib/api";

export default function SettingsPage() {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState(true);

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
                : "bg-purple-500/10 text-purple-400"
            }`}
          >
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 block font-medium">Garmin Session</span>
            <span className="text-sm font-bold text-white block">
              {status?.has_tokens ? "Connected & Active" : "Mock / Test Mode"}
            </span>
            <span className="text-[11px] text-gray-500">
              {status?.has_tokens ? "Valid authentication tokens" : "Simulated training data"}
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
      <div className="bg-[#12151D] p-6 sm:p-7 rounded-3xl border border-white/10 shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">Daily Automatic Synchronization</h2>
              <span className="text-xs text-gray-400">Runs every day automatically at 7:00 PM</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Active Scheduler</span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
          The backend service continuously runs a background scheduler that monitors Garmin Connect. At 7:00 PM every evening, it automatically fetches any newly recorded activities (running sessions and strength workouts), applies your custom disambiguation and exercise rules, and synchronizes them without creating duplicates.
        </p>

        <div className="pt-2 border-t border-white/5 flex flex-wrap items-center gap-6 text-xs text-gray-400">
          <div>
            <span className="font-semibold text-gray-300">Historical Start Date:</span>{" "}
            <span className="text-cyan-400 font-mono">July 7, 2025</span>
          </div>
          <div>
            <span className="font-semibold text-gray-300">Sync Schedule:</span>{" "}
            <span className="text-white font-mono">19:00 (Daily)</span>
          </div>
          <div>
            <span className="font-semibold text-gray-300">Duplicate Check:</span>{" "}
            <span className="text-emerald-400 font-medium">Idempotent by Garmin Activity ID</span>
          </div>
        </div>
      </div>
    </div>
  );
}
