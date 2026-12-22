"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Dumbbell, Footprints, Link2, TriangleAlert } from "lucide-react";
import { assetUrl, BACKEND_URL, fmtShortDate, fmtWeight, PlanExercise } from "@/lib/api";
import { Badge, cx } from "@/components/ui";

/** What the target asks for compared with last time. */
function actionOf(ex: PlanExercise) {
  const sug = ex.suggestion;
  const injury = sug.injury_adjustment;
  if (sug.action === "SKIP") return { tone: "rose" as const, text: sug.fatigue_skip ? "Skip (tired)" : "Skip (injury)" };
  if (injury) return { tone: "rose" as const, text: `Injury ~${Math.round((injury.factor ?? 1) * 100)}%` };
  if (sug.action === "INCREASE_WEIGHT") return { tone: "emerald" as const, text: `+${fmtWeight(sug.suggested_weight > ex.last.weight ? sug.suggested_weight - ex.last.weight : sug.increment ?? 5)} lb` };
  if (sug.action === "RETRY_WEIGHT") return { tone: "sky" as const, text: "Retry weight" };
  if (sug.action === "DELOAD") return { tone: "violet" as const, text: "Lighter" };
  if (sug.action === "HOLD") return { tone: "neutral" as const, text: "Hold" };
  return { tone: "orange" as const, text: "+1 rep" };
}

function Thumb({ url, name }: { url: string | null; name: string }) {
  if (!url) {
    return (
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-line bg-white/[0.04] text-orange-300">
        <Dumbbell className="h-5 w-5" />
      </div>
    );
  }
  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white p-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={assetUrl(url)}
        alt={name}
        className="max-h-full max-w-full object-contain"
        loading="lazy"
        onError={(e) => {
          const t = e.currentTarget;
          if (BACKEND_URL && !t.src.startsWith(BACKEND_URL)) t.src = `${BACKEND_URL}${url}`;
        }}
      />
    </div>
  );
}

/** One exercise: today's weight and reps are what you see first; the rest opens on tap. */
function ExerciseRow({ ex, tag, compact = false }: { ex: PlanExercise; tag?: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const sug = ex.suggestion;
  const last = ex.last;
  const adj = sug.running_adjustment;
  const hist = sug.history;
  const action = actionOf(ex);
  const skip = sug.action === "SKIP";
  const lighter = last.sets.some((s) => s.weight < last.weight);
  const plan = sug.set_plan && sug.set_plan.length ? sug.set_plan : null;
  const sameReps = plan?.every((x) => x.reps === plan[0].reps);
  const reps = plan ? (sameReps ? `${plan.length} × ${plan[0].reps}` : plan.map((x) => x.reps).join(" · ")) : `${sug.suggested_sets} × ${sug.suggested_reps}`;
  const drops = plan ? plan.filter((x) => x.weight !== plan[0].weight) : [];
  const name = ex.name.replace(/ \(superset\)$/i, "");

  return (
    <div className={cx("px-3.5 py-3 sm:px-4", compact && "opacity-75")}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-3 text-left">
        <Thumb url={ex.image_url} name={name} />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[15px] font-semibold leading-snug text-white">
            {tag && <span className="mr-1.5 text-orange-300">{tag}</span>}
            {name}
          </span>
          <span className="tabular mt-0.5 block truncate text-xs text-gray-400">
            Last {last.weight > 0 ? `${fmtWeight(last.weight)} lb` : "bodyweight"} · {last.sets.length ? last.sets.map((s) => s.reps).join("-") : "—"}
            {lighter ? "*" : ""}
          </span>
          <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Badge tone={action.tone}>{action.text}</Badge>
            {adj?.changed && adj.original && (
              <Badge tone="sky">
                <Footprints className="h-3 w-3" /> adjusted
              </Badge>
            )}
          </span>
        </span>
        <span className="shrink-0 text-right">
          {skip ? (
            <span className="text-sm font-semibold text-gray-400">Skip today</span>
          ) : (
            <>
              <span className="figure block text-[28px]">
                {sug.suggested_weight > 0 ? fmtWeight(sug.suggested_weight) : "BW"}
                {sug.suggested_weight > 0 && <span className="ml-0.5 text-sm font-medium tracking-normal text-gray-400">lb</span>}
              </span>
              <span className="tabular mt-1 block text-sm font-semibold text-orange-300">{reps}</span>
              {drops.length > 0 && (
                <span className="tabular block text-[11px] text-gray-400">last {drops.map((x) => `${fmtWeight(x.weight)}×${x.reps}`).join(", ")}</span>
              )}
            </>
          )}
        </span>
        <ChevronDown className={cx("h-4 w-4 shrink-0 text-gray-500 transition-transform", open && "rotate-180")} />
      </button>

      {ex.weight_alert && ex.weight_alert.length > 0 && (
        <p className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
          <TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span>
            Strange weight on {fmtShortDate(ex.weight_alert[0].date)}: {fmtWeight(ex.weight_alert[0].weight)} lb, far above what you usually lift.
            It is not used for today&apos;s target; check it in Garmin.
          </span>
        </p>
      )}

      {open && (
        <div className="mt-3 space-y-2 rounded-xl border border-line bg-canvas/70 p-3 text-xs text-gray-300">
          <p className="font-semibold text-white">Why this target</p>
          <ul className="space-y-1">
            {sug.reasons.map((r, i) => (
              <li key={i}>• {r}</li>
            ))}
            {adj?.changed && adj.original && (
              <li>
                • Adjusted for fatigue: it was {adj.original.weight > 0 ? `${fmtWeight(adj.original.weight)} lb` : "bodyweight"} × {adj.original.reps}
              </li>
            )}
          </ul>
          <ul className="space-y-1 text-gray-400">
            <li>
              Last done {fmtShortDate(last.date)} · {ex.muscle_group}
              {last.warmup_sets > 0 ? ` · ${last.warmup_sets} warm-up sets not counted` : ""}
            </li>
            {lighter && <li>* some sets were done with less weight</li>}
            {hist && hist.sessions > 1 && (
              <li>
                {hist.sessions} sessions since {fmtShortDate(hist.since)}
                {hist.best_weight ? ` · best ${fmtWeight(hist.best_weight)} lb on ${fmtShortDate(hist.best_date)}` : ""}
                {hist.e1rm_change_pct !== null ? ` · strength ${hist.e1rm_change_pct >= 0 ? "+" : ""}${hist.e1rm_change_pct}%` : ""}
              </li>
            )}
            {hist?.all_time && hist.all_time.sessions > 1 && (
              <li>
                All time ({hist.all_time.sessions} sessions): max {fmtWeight(hist.all_time.max_weight)} lb × {hist.all_time.max_weight_reps} (
                {fmtShortDate(hist.all_time.max_weight_date)}) · min {fmtWeight(hist.all_time.min_weight)} lb
              </li>
            )}
          </ul>
          <Link href={`/exercises/${ex.exercise_id}`} className="inline-flex items-center gap-1 font-semibold text-orange-300 hover:text-orange-200">
            Full progression <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}

/** The session in order; the triceps + biceps pair of the end goes together as one superset card. */
export function ExerciseList({ exercises, compact = false }: { exercises: PlanExercise[]; compact?: boolean }) {
  const pair = exercises.filter((e) => e.superset && e.suggestion.action !== "SKIP");
  const together = pair.length === 2 ? pair : [];
  const single = exercises.filter((e) => !together.includes(e));
  return (
    <div className="space-y-3">
      {single.length > 0 && (
        <div className="card divide-y divide-line overflow-hidden">
          {single.map((ex) => (
            <ExerciseRow key={ex.exercise_id} ex={ex} compact={compact} />
          ))}
        </div>
      )}
      {together.length === 2 && (
        <div className="card overflow-hidden !border-orange-400/35">
          <div className="flex items-center gap-2.5 border-b border-orange-400/20 bg-orange-500/10 px-4 py-2.5">
            <Link2 className="h-4 w-4 shrink-0 text-orange-300" />
            <p className="text-sm text-orange-100">
              <strong className="font-semibold text-white">Superset</strong> · one set of A, straight to B, then rest
            </p>
          </div>
          <div className="divide-y divide-line">
            {together.map((ex, i) => (
              <ExerciseRow key={ex.exercise_id} ex={ex} tag={i === 0 ? "A" : "B"} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
