"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Loader2 } from "lucide-react";
import { fetchAutoPlan, fetchWeekSchedule, RotationSplit, saveAutoPlan, saveWeekSchedule } from "@/lib/api";
import { Card, CardHeader, cx, Segmented } from "@/components/ui";
import RotationCard from "@/components/RotationCard";

const SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * Settings: which session goes on each day of the week (Monday..Sunday, or rest).
 * "Rotation" mode keeps the old rolling order instead (RotationCard).
 */
export default function WeekScheduleCard() {
  const [available, setAvailable] = useState<RotationSplit[]>([]);
  const [weekdays, setWeekdays] = useState<string[]>([]);
  const [mode, setMode] = useState<"schedule" | "rotation" | "auto">("rotation");
  const [days, setDays] = useState<Array<string | null>>(Array(7).fill(null));
  const [saved, setSaved] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    Promise.all([fetchWeekSchedule(), fetchAutoPlan().catch(() => false)])
      .then(([r, auto]) => {
        setAvailable(r.available);
        setWeekdays(r.weekdays);
        if (r.schedule) {
          setMode(auto ? "auto" : "schedule");
          setDays(r.schedule);
          setSaved((auto ? "auto:" : "") + JSON.stringify(r.schedule));
        } else {
          // a sensible start: the five sessions Monday to Friday
          setDays([...r.available.map((s) => s.key).slice(0, 5), null, null].slice(0, 7));
          setSaved("rotation");
        }
      })
      .catch((e) => setMsg({ ok: false, text: e.message }));
  }, []);

  const current = mode === "auto" ? "auto:" + JSON.stringify(days) : mode === "schedule" ? JSON.stringify(days) : "rotation";
  const dirty = current !== saved;
  const gymDays = days.filter(Boolean).length;

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await saveWeekSchedule(mode === "rotation" ? null : days);
      await saveAutoPlan(mode === "auto" && !!r);
      setSaved(r ? (mode === "auto" ? "auto:" : "") + JSON.stringify(r) : "rotation");
      if (mode !== "rotation" && !r) setMode("rotation");
      setMsg({
        ok: true,
        text: !r
          ? "Saved. Using the rolling rotation."
          : mode === "auto"
          ? "Saved. The app places these sessions day by day."
          : "Saved. Each day now gets its own session.",
      });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not save" });
    } finally {
      setBusy(false);
    }
  };

  if (!available.length && !msg) return null;

  return (
    <>
      <Card>
        <CardHeader
          icon={<CalendarDays className="h-5 w-5" />}
          tone="orange"
          title="Training week"
          subtitle="Pick the session for each day, Monday to Sunday. Rest days stay free (you can still train any session)."
          action={
            <Segmented
              label="Planning mode"
              value={mode}
              onChange={setMode}
              options={[
                { value: "auto", label: "Auto" },
                { value: "schedule", label: "Fixed days" },
                { value: "rotation", label: "Rotation" },
              ]}
            />
          }
        />
        {mode === "auto" && (
          <p className="text-sm text-gray-400">
            Auto: the sessions below are the ones to do each week (the day you pick is only a starting point). Every day the app places the pending
            ones using your runs, how tired you are and what is already done: legs and glutes away from hard runs and from each other, and two
            upper-body sessions (chest + back) together when the days run out. What you pick for a date on Today always wins.
          </p>
        )}
        {mode !== "rotation" ? (
          <ul className="space-y-2">
            {days.map((k, i) => (
              <li key={i} className="flex items-center gap-3 rounded-xl border border-line-strong bg-canvas px-3 py-2">
                <span className="w-20 shrink-0 text-sm font-semibold text-white">
                  <span className="sm:hidden">{SHORT[i]}</span>
                  <span className="hidden sm:inline">{weekdays[i] ?? SHORT[i]}</span>
                </span>
                <select
                  value={k ?? ""}
                  onChange={(e) => {
                    const next = [...days];
                    next[i] = e.target.value || null;
                    setDays(next);
                  }}
                  className={cx(
                    "min-w-0 flex-1 rounded-lg border border-line-strong bg-surface-2 px-3 py-2 text-sm",
                    k ? "text-white" : "text-gray-400"
                  )}
                  aria-label={`Session on ${weekdays[i] ?? SHORT[i]}`}
                >
                  <option value="">😴 Rest</option>
                  {available.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.emoji} {s.label}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-400">
            Rotation mode: every training day gets the next session in the order below, whatever the weekday.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={save} disabled={busy || !dirty} className="btn-primary">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save
          </button>
          {mode !== "rotation" && <span className="text-xs text-gray-400">{gymDays} gym days · {7 - gymDays} rest</span>}
          {msg && <span className={`text-xs ${msg.ok ? "text-emerald-300" : "text-rose-300"}`}>{msg.text}</span>}
        </div>
      </Card>
      {mode === "rotation" && <RotationCard />}
    </>
  );
}
