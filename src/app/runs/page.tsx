"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Footprints, Loader2, Repeat, Save } from "lucide-react";
import { fetchPlannedRuns, localISODate, PlannedRun, RUN_KINDS, RunKind, savePlannedRuns } from "@/lib/api";
import { PlannedSessionsList, RunSessionsPaste } from "@/components/RunSessions";
import { useOwner } from "@/lib/owner";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function monthBounds(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const gridStart = addDays(first, -((first.getDay() + 6) % 7));
  const gridEnd = addDays(last, 6 - ((last.getDay() + 6) % 7));
  return { first, last, gridStart, gridEnd };
}

export default function RunPlanPage() {
  const today = localISODate();
  const [month, setMonth] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const [runs, setRuns] = useState<Record<string, RunKind>>({});
  const [plannedRows, setPlannedRows] = useState<PlannedRun[]>([]);
  const [brush, setBrush] = useState<RunKind>("easy");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const { owner } = useOwner();

  const { first, last, gridStart, gridEnd } = useMemo(() => monthBounds(month), [month]);
  const startIso = localISODate(first);
  const endIso = localISODate(last);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setMessage(null);
      const rows = await fetchPlannedRuns(startIso, endIso);
      setPlannedRows(rows);
      setRuns(Object.fromEntries(rows.map((r) => [r.date, r.kind])));
      setDirty(false);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not load the plan");
    } finally {
      setLoading(false);
    }
  }, [startIso, endIso]);

  useEffect(() => {
    load();
  }, [load]);

  const days: Date[] = [];
  for (let d = gridStart; d <= gridEnd; d = addDays(d, 1)) days.push(d);

  const toggle = (iso: string) => {
    setRuns((prev) => {
      const next = { ...prev };
      if (next[iso] === brush) delete next[iso];
      else next[iso] = brush;
      return next;
    });
    setDirty(true);
  };

  /** Copies the weekday pattern of the current (or first) week to the rest of the month. */
  const repeatWeek = () => {
    const ref = today >= startIso && today <= endIso ? new Date(`${today}T00:00:00`) : first;
    const monday = addDays(ref, -((ref.getDay() + 6) % 7));
    const pattern: (RunKind | undefined)[] = [...Array(7)].map((_, i) => runs[localISODate(addDays(monday, i))]);
    if (!pattern.some(Boolean)) {
      setMessage("Mark the runs of one week first, then repeat it.");
      return;
    }
    const next = { ...runs };
    for (let d = addDays(monday, 7); d <= last; d = addDays(d, 1)) {
      const iso = localISODate(d);
      if (iso < today || iso < startIso) continue;
      const k = pattern[(d.getDay() + 6) % 7];
      if (k) next[iso] = k;
      else delete next[iso];
    }
    setRuns(next);
    setDirty(true);
    setMessage(null);
  };

  const save = async () => {
    const onWatch = plannedRows.filter((r) => r.sent && !runs[r.date]);
    if (
      onWatch.length &&
      !window.confirm(
        `${onWatch.map((r) => r.title || r.date).join(", ")} ${onWatch.length === 1 ? "is" : "are"} on your watch and will be deleted from it too. Continue?`
      )
    )
      return;
    try {
      setSaving(true);
      setMessage(null);
      const payload = Object.entries(runs)
        .filter(([d]) => d >= startIso && d <= endIso)
        .map(([date, kind]) => ({ date, kind }));
      const rows = await savePlannedRuns(startIso, endIso, payload);
      setPlannedRows(rows);
      setRuns(Object.fromEntries(rows.map((r) => [r.date, r.kind])));
      setDirty(false);
      setMessage("Saved. Gym suggestions now take these runs into account.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const changeMonth = (delta: number) => {
    if (dirty && !window.confirm("You have unsaved changes. Leave this month anyway?")) return;
    setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));
  };

  const kindMeta = (k: RunKind) => RUN_KINDS.find((x) => x.key === k)!;
  const count = Object.keys(runs).filter((d) => d >= startIso && d <= endIso).length;
  const hard = Object.entries(runs).filter(([d, k]) => d >= startIso && d <= endIso && kindMeta(k).hard).length;

  return (
    <div className="space-y-5 max-w-3xl mx-auto animate-fadeIn">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-orange-400 tracking-wider uppercase mb-1">
          <Footprints className="w-3.5 h-3.5" />
          <span>Run plan</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">Which days will you run?</h1>
        <p className="text-xs text-gray-400 mt-1 max-w-xl">
          Mark your running days for the week or month. Leg and glute days move away from hard runs, and their loads
          are held or lowered around them. Upper-body days are not affected.{" "}
          <Link href="/today" className="text-orange-300 font-semibold">
            Back to today →
          </Link>
        </p>
      </div>

      {owner && <RunSessionsPaste onSaved={load} />}

      {/* Brush */}
      {owner && <div className="bg-[#12151D] rounded-3xl border border-white/5 p-3 sm:p-4">
        <span className="text-[11px] font-bold text-gray-400 block mb-2 px-1">Pick a run type, then tap the days</span>
        <div className="flex flex-wrap gap-1.5">
          {RUN_KINDS.map((k) => (
            <button
              key={k.key}
              onClick={() => setBrush(k.key)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 ${
                brush === k.key ? "bg-orange-500/20 border-orange-400/70 text-white" : "bg-[#0A0C10] border-white/10 text-gray-300"
              }`}
            >
              {k.emoji} {k.label}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-gray-500 mt-2 px-1">Tap a day with the same type again to clear it.</p>
      </div>}

      {/* Month */}
      <div className="bg-[#12151D] rounded-3xl border border-white/5 p-3 sm:p-4">
        <div className="flex items-center justify-between mb-3">
          <button onClick={() => changeMonth(-1)} className="p-2 rounded-xl bg-white/5 hover:bg-white/10" aria-label="Previous month">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="text-center">
            <span className="text-sm font-black text-white flex items-center gap-2 justify-center">
              {first.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-400" />}
            </span>
            <span className="text-[10px] text-gray-500">
              {count} runs · {hard} hard
            </span>
          </div>
          <button onClick={() => changeMonth(1)} className="p-2 rounded-xl bg-white/5 hover:bg-white/10" aria-label="Next month">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-1">
          {WEEKDAYS.map((w) => (
            <span key={w} className="text-[9px] font-bold text-gray-500 uppercase text-center">
              {w}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((d) => {
            const iso = localISODate(d);
            const inMonth = d.getMonth() === month.getMonth();
            const past = iso < today;
            const k = runs[iso];
            const meta = k ? kindMeta(k) : null;
            return (
              <button
                key={iso}
                disabled={!inMonth || past || !owner}
                onClick={() => toggle(iso)}
                aria-label={`${iso}${meta ? ` · ${meta.label}` : ""}`}
                className={`aspect-square rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
                  !inMonth
                    ? "opacity-0 pointer-events-none"
                    : iso === today
                    ? "border-orange-400/60 bg-orange-500/10"
                    : meta
                    ? meta.hard
                      ? "border-rose-500/30 bg-rose-500/10"
                      : "border-emerald-500/30 bg-emerald-500/10"
                    : "border-white/5 bg-[#0A0C10]"
                } ${past && inMonth ? "opacity-40" : ""}`}
              >
                <span className="text-[11px] font-bold text-gray-300">{d.getDate()}</span>
                <span className="text-sm leading-none h-4">{meta ? meta.emoji : ""}</span>
              </button>
            );
          })}
        </div>
      </div>

      {owner && <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={repeatWeek}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold px-3 py-2"
        >
          <Repeat className="w-3.5 h-3.5" /> Repeat this week for the month
        </button>
        <button
          onClick={save}
          disabled={saving || !dirty}
          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-black text-xs font-black px-4 py-2"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save plan
        </button>
        {dirty && <span className="text-[11px] text-yellow-300">Unsaved changes</span>}
      </div>}
      {message && <p className="text-[11px] text-gray-300">{message}</p>}

      <PlannedSessionsList runs={plannedRows} owner={owner} onChanged={load} />
    </div>
  );
}
