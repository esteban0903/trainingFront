"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, Sparkles } from "lucide-react";
import { cx, Segmented } from "@/components/ui";
import { applyAutoRun, AutoRunPlan, fetchAutoRun, fmtShortDate, saveAutoRun } from "@/lib/api";
import { useOwner } from "@/lib/owner";

const MODE: Record<AutoRunPlan["mode"], { label: string; tone: string; text: string }> = {
  build: { label: "Building", tone: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200", text: "You finished what was planned: a little more." },
  hold: { label: "Holding", tone: "border-sky-400/30 bg-sky-500/10 text-sky-200", text: "It went OK: same km as last week." },
  deload: { label: "Lighter week", tone: "border-amber-400/30 bg-amber-500/10 text-amber-200", text: "Runs were cut short, skipped or hard: less this week." },
  return: { label: "Coming back", tone: "border-amber-400/30 bg-amber-500/10 text-amber-200", text: "No runs lately: easing back in." },
  start: { label: "Starting", tone: "border-sky-400/30 bg-sky-500/10 text-sky-200", text: "Not much history yet: a gentle first week." },
};

const ROLE: Record<string, string> = { easy: "Easy", long: "Long", medium: "Medium", intervals: "Intervals" };

/** Automatic distances: on/off, the week the app would run and why. */
export function RunAutoCard({ onChanged }: { onChanged?: () => void }) {
  const { owner } = useOwner();
  const [enabled, setEnabled] = useState(false);
  const [plan, setPlan] = useState<AutoRunPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    fetchAutoRun()
      .then((d) => {
        setEnabled(d.enabled);
        setPlan(d.plan);
      })
      .catch((e) => setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not load" }));
  }, []);
  useEffect(load, [load]);

  const toggle = async (on: boolean) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await saveAutoRun(on);
      setEnabled(r.enabled);
      if (r.plan) setPlan(r.plan);
      setMsg({ ok: true, text: on ? "On: the next 7 days now use these distances." : "Off: your pasted sessions are back." });
      onChanged?.();
      if (!on) load();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not change it" });
    } finally {
      setBusy(false);
    }
  };

  const recalc = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await applyAutoRun();
      setPlan(r.plan);
      setMsg({ ok: true, text: r.changed.length ? `Updated ${r.changed.length} session(s).` : "Nothing changed." });
      onChanged?.();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not recalculate" });
    } finally {
      setBusy(false);
    }
  };

  if (!plan) return msg ? <p className="text-xs text-rose-300">{msg.text}</p> : null;
  const mode = MODE[plan.mode];
  const s = plan.stats;

  return (
    <section className="hero hero-run space-y-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-orange-300" /> Automatic distances
        </h2>
        {owner && (
          <Segmented
            label="Automatic distances"
            value={enabled ? "on" : "off"}
            onChange={(v) => toggle(v === "on")}
            options={[
              { value: "on", label: "On" },
              { value: "off", label: "Off" },
            ]}
          />
        )}
      </div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="figure text-5xl">
            {plan.week_km.toFixed(1)}
            <span className="ml-1.5 text-base font-medium tracking-normal text-gray-300">km</span>
          </p>
          <p className="mt-2 text-xs text-gray-300">in the next 7 days</p>
        </div>
        <span className={cx("rounded-full border px-3 py-1 text-xs font-semibold", mode.tone)}>{mode.label}</span>
      </div>
      <p className="text-sm text-gray-200">{mode.text}</p>
      <p className="text-xs leading-snug text-gray-400">
        Distances come from the km you handled, whether you finished each run and how hard it was. Recalculated every morning.
      </p>
      {!enabled && (
        <ul className="tabular space-y-1.5 text-sm text-gray-300">
          {plan.sessions.map((r) => (
            <li key={r.date} className="flex justify-between gap-3">
              <span>
                {new Date(r.date + "T12:00:00").toLocaleDateString("en", { weekday: "short" })} {fmtShortDate(r.date)} · {ROLE[r.role] ?? r.role}
              </span>
              <span className="font-semibold text-white">{r.distance_km.toFixed(1)} km</span>
            </li>
          ))}
        </ul>
      )}
      {plan.sessions.length === 0 && <p className="text-xs text-gray-400">No run days in the next 7 days (see the usual run per weekday in Settings).</p>}

      <button type="button" onClick={() => setOpen(!open)} className="text-xs font-semibold text-orange-300 hover:text-orange-200">
        {open ? "Hide the reasoning" : "Why these distances?"}
      </button>
      {open && (
        <div className="space-y-2 rounded-xl border border-line bg-white/[0.02] p-3 text-xs text-gray-300">
          {plan.reasons.map((t, i) => (
            <p key={i}>• {t}</p>
          ))}
          <p className="text-gray-400">
            Last 4 weeks: {s.weeks.map((w) => `${w.km.toFixed(1)} km`).join(" · ")} (newest first). Longest run: {s.longest_28d.toFixed(1)} km, so no run goes
            above {(s.longest_28d * 1.1).toFixed(1)} km.
            {s.adherence !== null && ` You finished ${(s.adherence * 100).toFixed(0)}% of the planned distance in your last runs.`}
            {s.strain !== null && ` Effort of your last runs: ${(s.strain * 100).toFixed(0)}% (0 = all easy, 100 = all hard).`}
          </p>
          <p className="text-gray-400">
            Medium runs need 2 good weeks; intervals need 3 good weeks in a row, low effort, 9+ km a week and not rebuilding.
            {plan.rebuilding && " You are rebuilding now, so intervals stay off."}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {owner && enabled && (
          <button onClick={recalc} disabled={busy} className="btn-secondary btn-sm">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Recalculate now
          </button>
        )}
        {msg && <span className={`text-xs ${msg.ok ? "text-emerald-300" : "text-rose-300"}`}>{msg.text}</span>}
      </div>
    </section>
  );
}
