"use client";

import { useState } from "react";
import { ChevronDown, Loader2, PlayCircle, RefreshCw, Search, X } from "lucide-react";
import {
  assetUrl,
  chooseExerciseMedia,
  fetchMediaCandidates,
  ExerciseMediaInfo,
  MediaCandidate,
} from "@/lib/api";
import { useOwner } from "@/lib/owner";
import { useBackToClose } from "@/lib/useBackClose";

/**
 * Animated demo stored by our backend (ExerciseDB GIF, or free-exercise-db photos animated)
 * + target muscles + steps. "Change" lets the user pick another one when the automatic match is wrong.
 */
export default function ExerciseMediaCard({
  exerciseId,
  exerciseName,
  imageUrl,
  media,
  onChanged,
}: {
  exerciseId: number;
  exerciseName: string;
  imageUrl: string | null;
  media: ExerciseMediaInfo | null | undefined;
  onChanged: () => void;
}) {
  const [showSteps, setShowSteps] = useState(false);
  const [picking, setPicking] = useState(false);
  const { owner } = useOwner();
  const hasGif = media?.status === "OK" && !!imageUrl;
  const steps = (media?.instructions || []).map((s) => s.replace(/^Step:\s*\d+\s*/i, ""));

  return (
    <div className="bg-surface rounded-2xl p-4 sm:p-6 border border-line space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
          <PlayCircle className="w-4 h-4 text-orange-400" />
          How to do it
        </h3>
        {owner && <button
          onClick={() => setPicking(true)}
          className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-lg bg-white/5 border border-line-strong text-gray-300 hover:text-white"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {hasGif ? "Change" : "Find animation"}
        </button>}
      </div>

      {hasGif ? (
        <div className="grid sm:grid-cols-[220px_1fr] gap-4 items-start">
          <div className="rounded-xl bg-white overflow-hidden aspect-square w-full max-w-[260px] mx-auto sm:mx-0">
            <img src={assetUrl(imageUrl)} alt={exerciseName} className="w-full h-full object-contain" loading="lazy" />
          </div>
          <div className="space-y-3 min-w-0">
            {media?.external_name && (
              <p className="text-xs text-gray-400">
                {media.source === "freedb" ? "free-exercise-db" : "ExerciseDB"}:{" "}
                <span className="text-gray-300 capitalize">{media.external_name}</span>
                {media.locked && <span className="text-gray-500"> · chosen by you</span>}
              </p>
            )}
            <MuscleChips label="Targets" items={media?.target_muscles || []} tone="orange" />
            <MuscleChips label="Also works" items={media?.secondary_muscles || []} tone="gray" />
            <MuscleChips label="Equipment" items={media?.equipments || []} tone="gray" />
            {steps.length > 0 && (
              <div>
                <button
                  onClick={() => setShowSteps((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-orange-300"
                >
                  <ChevronDown className={`w-4 h-4 transition-transform ${showSteps ? "rotate-180" : ""}`} />
                  {showSteps ? "Hide steps" : `Show ${steps.length} ${steps.length === 1 ? "step" : "steps"}`}
                </button>
                {showSteps && (
                  <ol className="mt-2 space-y-1.5 text-xs text-gray-300 list-decimal pl-5">
                    {steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <p className="text-xs text-gray-400">
          {media?.status === "NOT_FOUND"
            ? owner
              ? "No confident match was found automatically. Tap “Find animation” to pick the right one."
              : "No animation for this exercise yet."
            : owner
            ? "No animation yet. It is downloaded automatically after the next sync, or tap “Find animation”."
            : "No animation for this exercise yet."}
        </p>
      )}

      {picking && (
        <MediaPicker
          exerciseId={exerciseId}
          exerciseName={exerciseName}
          onClose={() => setPicking(false)}
          onPicked={() => {
            setPicking(false);
            onChanged();
          }}
        />
      )}
    </div>
  );
}

function MuscleChips({ label, items, tone }: { label: string; items: string[]; tone: "orange" | "gray" }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs uppercase tracking-wider font-bold text-gray-400 mr-1">{label}</span>
      {items.map((m) => (
        <span
          key={m}
          className={`text-xs font-semibold px-2 py-0.5 rounded-md capitalize ${
            tone === "orange"
              ? "bg-orange-500/15 text-orange-300 border border-orange-500/25"
              : "bg-white/5 text-gray-300 border border-line-strong"
          }`}
        >
          {m}
        </span>
      ))}
    </div>
  );
}

function MediaPicker({
  exerciseId,
  exerciseName,
  onClose,
  onPicked,
}: {
  exerciseId: number;
  exerciseName: string;
  onClose: () => void;
  onPicked: () => void;
}) {
  useBackToClose(true, onClose);
  const [q, setQ] = useState(exerciseName);
  const [results, setResults] = useState<MediaCandidate[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async () => {
    try {
      setLoading(true);
      setError(null);
      setResults(await fetchMediaCandidates(exerciseId, q.trim() || undefined));
    } catch (e: any) {
      setError(e.message || "Search failed");
    } finally {
      setLoading(false);
    }
  };

  const pick = async (c: MediaCandidate) => {
    try {
      setSaving(`${c.source}:${c.external_id}`);
      await chooseExerciseMedia(exerciseId, c.external_id, c.source);
      onPicked();
    } catch (e: any) {
      setError(e.message || "Could not save");
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="pb-safe fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center" onClick={onClose}>
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto overscroll-contain bg-surface border border-orange-500/30 rounded-t-3xl sm:rounded-2xl p-4 sm:p-5 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs uppercase tracking-wider font-bold text-orange-300 block">Pick the animation</span>
            <span className="text-sm font-bold text-white">{exerciseName}</span>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10 text-gray-400" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="flex gap-2"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="input"
            placeholder="e.g. lever seated fly, cable pushdown…"
          />
          <button
            type="submit"
            className="shrink-0 inline-flex items-center gap-1.5 px-3 rounded-xl bg-orange-500 text-black text-xs font-bold"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Search
          </button>
        </form>
        <p className="text-xs text-gray-400">
          Tip: machines are usually named “Machine…” and cable moves “cable…”. GIF = animated, Photos = start/end positions.
        </p>

        {error && <p className="text-xs text-rose-300">{error}</p>}
        {results && results.length === 0 && <p className="text-xs text-gray-400">No results. Try other words.</p>}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(results || []).map((c) => (
            <button
              key={`${c.source}:${c.external_id}`}
              onClick={() => pick(c)}
              disabled={!!saving}
              className="text-left rounded-xl border border-line-strong hover:border-orange-400/60 bg-canvas overflow-hidden transition-colors disabled:opacity-60"
            >
              <div className="bg-white aspect-square relative">
                <img src={c.gif_url} alt={c.name} className="w-full h-full object-contain" loading="lazy" />
                <span
                  className={`absolute top-1.5 left-1.5 text-xs font-bold px-1.5 py-0.5 rounded ${
                    c.source === "exercisedb" ? "bg-orange-500 text-black" : "bg-gray-800 text-white"
                  }`}
                >
                  {c.source === "exercisedb" ? "GIF" : "Photos"}
                </span>
              </div>
              <div className="p-2">
                <span className="block text-xs font-bold text-white capitalize leading-tight">{c.name}</span>
                <span className="block text-xs text-gray-400 capitalize truncate">{c.target_muscles.join(", ")}</span>
                {saving === `${c.source}:${c.external_id}` && <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-300 mt-1" />}
              </div>
            </button>
          ))}
        </div>
        {!results && !loading && (
          <button onClick={runSearch} className="w-full py-2.5 rounded-xl bg-white/5 text-xs font-bold text-gray-300">
            Search for “{q}”
          </button>
        )}
      </div>
    </div>
  );
}
