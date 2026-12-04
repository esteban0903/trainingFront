"use client";

import { useEffect, useRef, useState } from "react";
import { Dumbbell, Plus, Search, Trash2, Undo2, X } from "lucide-react";
import {
  assetUrl,
  loadLibraryMedia,
  matchLibrary,
  pushWorkoutToGarmin,
  searchLibrary,
  type LibraryExercise,
  type PlanExercise,
  type RoutineOverrides,
  type WarmupSet,
} from "@/lib/api";
import { Spinner, cx } from "@/components/ui";
import { useBackToClose } from "@/lib/useBackClose";

export interface AddedExercise {
  uid: string;
  category: string;
  exercise: string;
  name: string;
  group: string;
  sets: string;
  reps: string;
  weight: string;
  image: string | null;
}

export interface WarmupRow {
  weight: string;
  reps: string;
}

export interface RoutineState {
  /** warm-ups touched by hand; null = back to automatic */
  warmups: Record<string, WarmupRow[] | null>;
  removed: string[];
  values: Record<string, { sets: string; reps: string; weight: string }>;
  added: AddedExercise[];
}

export const EMPTY_ROUTINE: RoutineState = { removed: [], values: {}, added: [], warmups: {} };

const topNumber = (s: string) => {
  const n = (s.match(/\d+/g) || []).map(Number);
  return n.length ? Math.max(...n) : 10;
};

/** What the plan suggests for an exercise, as editable strings. */
export function defaultsOf(ex: PlanExercise) {
  return {
    sets: String(ex.suggestion.suggested_sets),
    reps: String(topNumber(ex.suggestion.suggested_reps)),
    weight: ex.suggestion.suggested_weight > 0 ? String(ex.suggestion.suggested_weight) : "",
  };
}

export function isEdited(s: RoutineState) {
  return s.removed.length > 0 || s.added.length > 0 || Object.keys(s.values).length > 0 || Object.keys(s.warmups).length > 0;
}

/** Converts the editor state into the payload; only what differs from the plan is sent. */
export function toOverrides(plan: PlanExercise[], s: RoutineState): RoutineOverrides | undefined {
  const out: RoutineOverrides = {};
  if (s.removed.length) out.remove = s.removed;
  const edit: NonNullable<RoutineOverrides["edit"]> = {};
  for (const ex of plan) {
    const key = ex.exercise_key;
    const v = key ? s.values[key] : undefined;
    if (!key || !v || s.removed.includes(key)) continue;
    const d = defaultsOf(ex);
    const e: { sets?: number; reps?: number; weight?: number } = {};
    if (v.sets && v.sets !== d.sets) e.sets = Number(v.sets);
    if (v.reps && v.reps !== d.reps) e.reps = Number(v.reps);
    if (v.weight && v.weight !== d.weight) e.weight = Number(v.weight);
    if (Object.keys(e).length) edit[key] = e;
  }
  if (Object.keys(edit).length) out.edit = edit;
  const warmups = Object.entries(s.warmups).filter(([key]) => !s.removed.includes(key));
  if (warmups.length) {
    out.warmups = Object.fromEntries(
      warmups.map(([key, rows]) => [key, rows && rows.map((r) => ({ weight: Number(r.weight) || 0, reps: Math.max(1, Number(r.reps) || 10) }))])
    );
  }
  if (s.added.length) {
    out.add = s.added.map((a) => ({
      category: a.category,
      exercise: a.exercise,
      sets: Math.max(1, Number(a.sets) || 3),
      reps: Math.max(1, Number(a.reps) || 10),
      weight: Number(a.weight) || 0,
    }));
  }
  return Object.keys(out).length ? out : undefined;
}

function Num({ label, value, onChange, step }: { label: string; value: string; onChange: (v: string) => void; step?: string }) {
  return (
    <label className="flex flex-col gap-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
      {label}
      <input
        type="number"
        inputMode="decimal"
        step={step}
        min={0}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input !w-[4.2rem] !px-2 !py-1.5 text-center text-sm normal-case tracking-normal text-white"
      />
    </label>
  );
}

function Thumb({ url }: { url: string | null }) {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-white/[0.04] text-orange-300">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={assetUrl(url)} alt="" className="max-h-full max-w-full rounded object-contain" loading="lazy" />
      ) : (
        <Dumbbell className="h-5 w-5" />
      )}
    </div>
  );
}

function Warmups({
  rows,
  loading,
  state,
  custom,
  onChange,
  onAuto,
}: {
  rows: WarmupRow[];
  loading: boolean;
  /** what the user did to them in this edit */
  state: "untouched" | "edited" | "auto";
  custom: boolean;
  onChange: (rows: WarmupRow[]) => void;
  onAuto: () => void;
}) {
  const patch = (i: number, p: Partial<WarmupRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const add = () => onChange([...rows, rows.length ? { ...rows[rows.length - 1] } : { weight: "", reps: "10" }]);
  return (
    <div className="mt-2.5 space-y-1.5 border-t border-line pt-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">
          Warm-up
          <span className="ml-1.5 font-medium normal-case tracking-normal text-gray-500">
            {loading
              ? "reading your watch workout…"
              : state === "auto"
              ? "back to automatic when you send"
              : state === "edited" || custom
              ? "set by you"
              : "automatic, follows the weight"}
          </span>
        </span>
        {(state === "edited" || (custom && state !== "auto")) && (
          <button type="button" onClick={onAuto} className="text-[11px] font-semibold text-orange-300 hover:text-orange-200">
            Auto
          </button>
        )}
      </div>
      {state !== "auto" &&
        rows.map((r, i) => (
          <div key={i} className="flex items-end gap-1.5">
            <Num label="Reps" value={r.reps} onChange={(x) => patch(i, { reps: x })} />
            <Num label="Lb" value={r.weight} step="2.5" onChange={(x) => patch(i, { weight: x })} />
            <button type="button" onClick={() => onChange(rows.filter((_, j) => j !== i))} className="icon-btn shrink-0" aria-label="Remove warm-up set">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      {!loading && state !== "auto" && (
        <button type="button" onClick={add} className="inline-flex items-center gap-1 text-xs font-semibold text-gray-300 hover:text-white">
          <Plus className="h-3.5 w-3.5" /> Warm-up set
        </button>
      )}
    </div>
  );
}

export default function RoutineEditor({
  split,
  plan,
  value,
  onChange,
}: {
  split: string;
  plan: PlanExercise[];
  value: RoutineState;
  onChange: (s: RoutineState) => void;
}) {
  const [adding, setAdding] = useState(false);
  // the warm-ups live in the Garmin workout: read once when the editor opens (nothing is sent)
  const [watch, setWatch] = useState<{ warmups: Record<string, WarmupSet[]>; custom: string[] } | null>(null);
  const [watchError, setWatchError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    setWatch(null);
    setWatchError(null);
    pushWorkoutToGarmin({ split, preview: true })
      .then((r) => {
        if (cancelled) return;
        if (r.status !== "DRY_RUN") setWatchError(r.message || "Couldn't read the warm-ups.");
        setWatch({ warmups: r.warmups || {}, custom: r.custom_warmups || [] });
      })
      .catch((e) => !cancelled && setWatchError(e instanceof Error ? e.message : "Couldn't read the warm-ups."));
    return () => {
      cancelled = true;
    };
  }, [split]);
  const setWarm = (key: string, rows: WarmupRow[] | null) => onChange({ ...value, warmups: { ...value.warmups, [key]: rows } });
  const setVal = (key: string, ex: PlanExercise, patch: Partial<{ sets: string; reps: string; weight: string }>) =>
    onChange({ ...value, values: { ...value.values, [key]: { ...(value.values[key] || defaultsOf(ex)), ...patch } } });
  const toggleRemove = (key: string) =>
    onChange({ ...value, removed: value.removed.includes(key) ? value.removed.filter((k) => k !== key) : [...value.removed, key] });
  const patchAdded = (uid: string, patch: Partial<AddedExercise>) =>
    onChange({ ...value, added: value.added.map((a) => (a.uid === uid ? { ...a, ...patch } : a)) });

  const addFromLibrary = (item: LibraryExercise) => {
    const uid = `${item.key}-${Date.now()}`;
    onChange({
      ...value,
      added: [...value.added, { uid, category: item.category, exercise: item.exercise, name: item.name, group: item.group, sets: "3", reps: "10", weight: "", image: null }],
    });
    setAdding(false);
    // the demo is only loaded now that it is part of the routine
    loadLibraryMedia(item.category, item.exercise)
      .then((r) => r.image_url && patchAddedLater(uid, r.image_url))
      .catch(() => {});
  };
  // state updater that tolerates being called after the user kept editing
  const valueRef = useRef(value);
  valueRef.current = value;
  const patchAddedLater = (uid: string, image: string) =>
    onChange({ ...valueRef.current, added: valueRef.current.added.map((a) => (a.uid === uid ? { ...a, image } : a)) });

  return (
    <div className="space-y-2.5">
      {watchError && <p className="text-xs text-rose-300">{watchError}</p>}
      {plan.map((ex) => {
        const key = ex.exercise_key || String(ex.exercise_id);
        const removed = value.removed.includes(key);
        const v = value.values[key] || defaultsOf(ex);
        return (
          <div key={key} className={cx("rounded-xl border border-line bg-white/[0.03] p-2.5", removed && "opacity-45")}>
          <div className="flex items-center gap-2.5">
            <Thumb url={ex.image_url} />
            <div className="min-w-0 flex-1">
              <p className={cx("truncate text-sm font-semibold text-white", removed && "line-through")}>{ex.name}</p>
              {!removed && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Num label="Sets" value={v.sets} onChange={(x) => setVal(key, ex, { sets: x })} />
                  <Num label="Reps" value={v.reps} onChange={(x) => setVal(key, ex, { reps: x })} />
                  <Num label="Lb" value={v.weight} step="2.5" onChange={(x) => setVal(key, ex, { weight: x })} />
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => toggleRemove(key)}
              className="icon-btn shrink-0"
              aria-label={removed ? "Put it back" : "Remove from the routine"}
            >
              {removed ? <Undo2 className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
            </button>
          </div>
          {!removed && !watchError && (
            <Warmups
              loading={!watch}
              state={value.warmups[key] === undefined ? "untouched" : value.warmups[key] === null ? "auto" : "edited"}
              custom={!!watch?.custom.includes(key)}
              rows={
                value.warmups[key] ??
                (watch?.warmups[key] || []).map((w) => ({ weight: w.weight ? String(w.weight) : "", reps: String(w.reps || 10) }))
              }
              onChange={(rows) => setWarm(key, rows)}
              onAuto={() => setWarm(key, null)}
            />
          )}
          </div>
        );
      })}

      {value.added.map((a) => (
        <div key={a.uid} className="flex items-center gap-2.5 rounded-xl border border-orange-400/30 bg-orange-500/[0.06] p-2.5">
          <Thumb url={a.image} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {a.name} <span className="ml-1 text-[10px] font-bold uppercase text-orange-300">new</span>
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Num label="Sets" value={a.sets} onChange={(x) => patchAdded(a.uid, { sets: x })} />
              <Num label="Reps" value={a.reps} onChange={(x) => patchAdded(a.uid, { reps: x })} />
              <Num label="Lb" value={a.weight} step="2.5" onChange={(x) => patchAdded(a.uid, { weight: x })} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onChange({ ...value, added: value.added.filter((x) => x.uid !== a.uid) })}
            className="icon-btn shrink-0"
            aria-label="Remove"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}

      <button type="button" onClick={() => setAdding(true)} className="btn-ghost w-full justify-center">
        <Plus className="h-4 w-4" /> Add exercise
      </button>

      {adding && <LibraryPicker onPick={addFromLibrary} onClose={() => setAdding(false)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
function LibraryPicker({ onPick, onClose }: { onPick: (e: LibraryExercise) => void; onClose: () => void }) {
  useBackToClose(true, onClose);
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<string | undefined>();
  const [groups, setGroups] = useState<string[]>([]);
  const [results, setResults] = useState<LibraryExercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(() => {
      searchLibrary(q, group)
        .then((r) => {
          if (cancelled) return;
          setGroups(r.groups);
          setResults(r.results);
          setRemaining(r.status.remaining);
          setError(null);
        })
        .catch((e) => !cancelled && setError(e.message))
        .finally(() => !cancelled && setLoading(false));
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q, group, tick]);

  // The exercise -> demo matching is precomputed in the background (a few seconds per call).
  useEffect(() => {
    if (remaining <= 0) return;
    let stop = false;
    (async () => {
      for (let i = 0; i < 12 && !stop; i++) {
        try {
          const s = await matchLibrary();
          if (stop) return;
          setRemaining(s.remaining);
          if (s.remaining <= 0 || !s.catalog_ready) break;
        } catch {
          break;
        }
      }
      if (!stop) setTick((n) => n + 1);
    })();
    return () => {
      stop = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining > 0]);

  return (
    <div className="pb-safe fixed inset-0 z-[70] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div
        className="flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-orange-500/30 bg-surface shadow-2xl sm:max-w-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-2.5 border-b border-line p-3.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search: press de banca, remo, squat…"
                className="input !pl-9"
              />
            </div>
            <button type="button" onClick={onClose} className="icon-btn" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            {[undefined, ...groups].map((g) => (
              <button
                key={g || "all"}
                type="button"
                onClick={() => setGroup(g)}
                className={cx(
                  "shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
                  group === g ? "border-orange-400/60 bg-orange-500/20 text-orange-200" : "border-line text-gray-400 hover:text-white"
                )}
              >
                {g || "All"}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
          {loading && results.length === 0 && (
            <div className="flex justify-center p-8">
              <Spinner />
            </div>
          )}
          {error && <p className="p-4 text-sm text-rose-300">{error}</p>}
          {!loading && !error && results.length === 0 && <p className="p-6 text-center text-sm text-gray-400">No exercises found.</p>}
          {results.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => onPick(r)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/[0.06]"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-white">{r.name}</span>
                <span className="block text-[11px] text-gray-500">{r.group}</span>
              </span>
              {r.has_media && <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" title="Has a demo" />}
              <Plus className="h-4 w-4 shrink-0 text-orange-300" />
            </button>
          ))}
        </div>
        <p className="border-t border-line px-3.5 py-2 text-[11px] text-gray-500">
          {remaining > 0 ? `Matching demos… ${remaining} left` : "Green dot = has a demo. It loads when you add the exercise."}
        </p>
      </div>
    </div>
  );
}
