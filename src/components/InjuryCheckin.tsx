"use client";

import { useState } from "react";
import { HeartPulse } from "lucide-react";
import { cx, Spinner } from "@/components/ui";
import { Injury, InjuryAnswer, injuryCheckin, InjuriesResponse } from "@/lib/api";

export const ANSWERS: Array<{ key: InjuryAnswer; label: string; emoji: string; cls: string }> = [
  { key: "better", label: "Better", emoji: "🙂", cls: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20" },
  { key: "same", label: "The same", emoji: "😐", cls: "border-amber-400/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20" },
  { key: "worse", label: "Worse", emoji: "😟", cls: "border-rose-400/30 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20" },
  { key: "healed", label: "No pain anymore", emoji: "💪", cls: "border-sky-400/30 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20" },
];

/** "How is it going?" card: one tap moves the injury plan forward, holds it or steps it back. */
export function InjuryCheckinCard({
  injury,
  onDone,
  compact = false,
  canEdit = true,
}: {
  injury: Injury | { id: number; label: string; phase_label: string };
  onDone: (data: InjuriesResponse) => void;
  compact?: boolean;
  canEdit?: boolean;
}) {
  const [busy, setBusy] = useState<InjuryAnswer | null>(null);
  const [error, setError] = useState<string | null>(null);

  const answer = async (a: InjuryAnswer) => {
    setBusy(a);
    setError(null);
    try {
      onDone(await injuryCheckin(injury.id, a));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className={cx("rounded-2xl border border-rose-400/25 bg-rose-500/[0.07]", compact ? "p-3" : "p-4")}>
      <p className="flex items-center gap-2 text-sm font-semibold text-white">
        <HeartPulse className="h-4 w-4 shrink-0 text-rose-300" />
        How is your {injury.label.toLowerCase()}?
      </p>
      <p className="mt-0.5 text-xs text-gray-400">
        Check-in for the &ldquo;{injury.phase_label}&rdquo; phase. Your answer adjusts the plan.
      </p>
      {canEdit ? (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ANSWERS.map((a) => (
            <button
              key={a.key}
              type="button"
              disabled={!!busy}
              onClick={() => answer(a.key)}
              className={cx("flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60", a.cls)}
            >
              {busy === a.key ? <Spinner /> : <span aria-hidden>{a.emoji}</span>}
              {a.label}
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-xs text-gray-500">Only the owner's devices can answer.</p>
      )}
      {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
    </div>
  );
}
