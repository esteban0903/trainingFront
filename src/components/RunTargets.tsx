"use client";

import { useEffect, useState } from "react";
import { Footprints, HeartPulse, Gauge, Loader2, Settings2 } from "lucide-react";
import { cx, Card, CardHeader, Segmented } from "@/components/ui";
import {
  fetchRunTargets,
  fetchRunTargetSettings,
  fmtPace,
  fmtShortDate,
  localISODate,
  RunTarget,
  saveRunTargetSettings,
} from "@/lib/api";

const TYPE_TONE: Record<string, string> = {
  easy: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200",
  long: "border-sky-400/30 bg-sky-500/10 text-sky-200",
  recovery: "border-emerald-400/20 bg-emerald-500/5 text-emerald-200",
  tempo: "border-amber-400/30 bg-amber-500/10 text-amber-200",
  intervals: "border-rose-400/30 bg-rose-500/10 text-rose-200",
  race: "border-violet-400/30 bg-violet-500/10 text-violet-200",
};

export function TargetLines({ t }: { t: RunTarget }) {
  const showHr = t.hr && (t.mode === "hr" || t.mode === "both");
  const showPace = t.pace && (t.mode === "pace" || t.mode === "both");
  return (
    <div className="mt-1.5 space-y-1 text-sm">
      {t.work && (t.work.pace || t.work.hr) && (
        <p className="flex items-center gap-2 text-rose-100">
          <Gauge className="h-3.5 w-3.5 shrink-0 text-rose-300" />
          Fast reps:{" "}
          {t.work.pace ? `${fmtPace(t.work.pace.fast)}-${fmtPace(t.work.pace.slow)} /km` : `${t.work.hr!.low}-${t.work.hr!.high} bpm`}
          {t.recovery?.hr && <span className="text-xs text-gray-400">· recoveries under {t.recovery.hr.high} bpm</span>}
        </p>
      )}
      {showHr && (
        <p className="flex items-center gap-2 text-gray-100">
          <HeartPulse className="h-3.5 w-3.5 shrink-0 text-rose-300" />
          {t.work ? "Easy parts " : ""}
          <span className="tabular font-semibold">{t.hr!.low}-{t.hr!.high} bpm</span>
        </p>
      )}
      {showPace && !t.work && (
        <p className="flex items-center gap-2 text-gray-100">
          <Footprints className="h-3.5 w-3.5 shrink-0 text-sky-300" />
          <span className="tabular font-semibold">{fmtPace(t.pace!.fast)}-{fmtPace(t.pace!.slow)} /km</span>
          {t.mode === "both" && <span className="text-xs text-gray-500">(guide: heart rate first)</span>}
        </p>
      )}
      {t.strides && <p className="text-xs text-gray-300">+ 4-6 × 20 s relaxed pick-ups near the end</p>}
      {t.notes.map((n, i) => (
        <p key={i} className="text-xs leading-snug text-gray-400">• {n}</p>
      ))}
    </div>
  );
}

/** Next days' runs with HR / pace targets (only while auto targets are on). */
export function RunTargetsCard({ days = 7, compact = false, skipToday = false }: { days?: number; compact?: boolean; skipToday?: boolean }) {
  const [data, setData] = useState<{ enabled: boolean; targets: RunTarget[] } | null>(null);
  useEffect(() => {
    const end = new Date();
    end.setDate(end.getDate() + days - 1);
    fetchRunTargets(localISODate(), localISODate(end)).then(setData).catch(() => setData(null));
  }, [days]);
  const today = localISODate();
  const targets = data?.enabled ? data.targets.filter((t) => !skipToday || t.date !== today) : [];
  if (targets.length === 0) return null;
  const list = compact ? targets.slice(0, 2) : targets;

  return (
    <section className="card space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="section-title flex items-center gap-2">
          <Footprints className="h-4 w-4 text-sky-300" /> {compact ? "Next runs" : "Run targets"}
        </h2>
        <span className="text-[11px] text-gray-500">from your HR & pace data</span>
      </div>
      {list.map((t) => (
        <div key={t.date} className={cx("rounded-xl border p-3", t.date === today ? "border-sky-400/40 bg-sky-500/[0.06]" : "border-line bg-white/[0.02]")}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-gray-300">
              {t.date === today ? "Today" : `${t.weekday.slice(0, 3)} ${fmtShortDate(t.date)}`}
              {t.planned_title ? ` · ${t.planned_title}` : t.from_pattern ? " · usual for this day" : ""}
            </span>
            <span className={cx("rounded-md border px-2 py-0.5 text-[11px] font-semibold", TYPE_TONE[t.type] ?? TYPE_TONE.easy)}>{t.label}</span>
          </div>
          <TargetLines t={t} />
        </div>
      ))}
    </section>
  );
}

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TYPES: Array<{ value: string; label: string }> = [
  { value: "", label: "—" },
  { value: "easy", label: "Easy" },
  { value: "long", label: "Long" },
  { value: "tempo", label: "Tempo" },
  { value: "intervals", label: "Intervals" },
  { value: "recovery", label: "Recovery" },
];

/** Settings: switch the automatic run targets on/off (off when a coach writes the runs) + usual run per weekday. */
export function RunTargetsSettingsCard() {
  const [enabled, setEnabled] = useState(true);
  const [pattern, setPattern] = useState<Record<string, string | null>>({});
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetchRunTargetSettings()
      .then((s) => {
        setEnabled(s.enabled);
        setPattern(s.pattern);
        setSaved(JSON.stringify([s.enabled, s.pattern]));
      })
      .catch((e) => setMsg({ ok: false, text: e.message }));
  }, []);

  const full = Object.fromEntries(WEEK.map((_, i) => [String(i), pattern[String(i)] ?? null]));
  const dirty = JSON.stringify([enabled, Object.fromEntries(Object.entries(full).filter(([, v]) => v))]) !== saved;

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const s = await saveRunTargetSettings({ enabled, pattern: full });
      setPattern(s.pattern);
      setSaved(JSON.stringify([s.enabled, s.pattern]));
      setMsg({ ok: true, text: s.enabled ? "Saved. Runs get HR / pace targets." : "Saved. Targets are off (your coach's plan goes as written)." });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not save" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader
        icon={<Settings2 className="h-5 w-5" />}
        tone="sky"
        title="Run targets (HR & pace)"
        subtitle="The app sets heart-rate and pace ranges for each run from your history, sleep and fatigue, and adds them to the steps you didn't give a target when the run goes to your watch. Turn it off when your coach plans the runs."
        action={
          <Segmented
            label="Run targets"
            value={enabled ? "on" : "off"}
            onChange={(v) => setEnabled(v === "on")}
            options={[
              { value: "on", label: "On" },
              { value: "off", label: "Off" },
            ]}
          />
        }
      />
      {enabled && (
        <div>
          <p className="mb-2 text-xs text-gray-400">Usual run on each day (a pasted session that says intervals, tempo or long wins):</p>
          <div className="grid grid-cols-7 gap-1.5">
            {WEEK.map((d, i) => (
              <label key={d} className="flex flex-col items-center gap-1">
                <span className="text-[11px] font-semibold text-gray-400">{d}</span>
                <select
                  value={full[String(i)] ?? ""}
                  onChange={(e) => setPattern({ ...full, [String(i)]: e.target.value || null })}
                  className="w-full rounded-lg border border-line-strong bg-surface-2 px-1 py-1.5 text-[11px] text-white"
                  aria-label={`Usual run on ${d}`}
                >
                  {TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={save} disabled={busy || !dirty} className="btn-primary">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save
        </button>
        {msg && <span className={`text-xs ${msg.ok ? "text-emerald-300" : "text-rose-300"}`}>{msg.text}</span>}
      </div>
    </Card>
  );
}
