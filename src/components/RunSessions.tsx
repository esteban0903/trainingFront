"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CalendarClock, CheckCircle2, ClipboardPaste, Eye, Loader2, Pencil, Send, Trash2, Watch, X } from "lucide-react";
import { TargetLines } from "@/components/RunTargets";
import { useBackToClose } from "@/lib/useBackClose";
import {
  fetchAppSettings,
  fetchAutoRun,
  fetchRunTargets,
  localISODate,
  PlannedRun,
  previewRunSessions,
  RunNode,
  RunSession,
  RunTarget as RunTargets,
  saveRunSessions,
  sendRunSession,
  updateAppSettings,
  deleteRunSession,
  editRunSession,
  fetchRunSessionText,
  moveRunSession,
} from "@/lib/api";

const EXAMPLE = `Martes 28/10 · Series
- Calentamiento 10 min
- Descanso libre
- 3x
  - Correr 100 m
  - Recuperar 1000 m
- 3x 400 m
- Enfriamiento 10 min

Jueves · Rodaje
- Correr 40 min

Domingo 2/11 · Largo
- Correr 14 km`;

function fmtDay(iso: string | null) {
  if (!iso) return "No date";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/** Readable list of steps, with repeats nested. */
export function SessionSteps({ steps, depth = 0 }: { steps: RunNode[]; depth?: number }) {
  return (
    <ul className={`space-y-1 ${depth ? "ml-3 pl-3 border-l border-orange-500/30" : ""}`}>
      {steps.map((n, i) =>
        "repeat" in n ? (
          <li key={i}>
            <span className="text-xs font-bold text-orange-300">{n.repeat}x</span>
            <SessionSteps steps={n.steps} depth={depth + 1} />
          </li>
        ) : (
          <li key={i} className="text-xs text-gray-300">
            <span className={n.type === "interval" ? "text-white font-semibold" : ""}>{n.label}</span>
          </li>
        )
      )}
    </ul>
  );
}

function SessionCard({ s, footer, target, why }: { s: RunSession; footer?: React.ReactNode; target?: RunTargets | null; why?: string[] }) {
  const bad = s.ok === false;
  const today = s.date === localISODate();
  return (
    <div className={`space-y-3 rounded-2xl border p-4 ${bad ? "border-rose-500/40 bg-rose-500/5" : today ? "border-sky-400/40 bg-sky-500/[0.07]" : "border-line bg-canvas/60"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-sky-300">{today ? "Today" : fmtDay(s.date)}</p>
          <p className="mt-0.5 text-base font-semibold leading-snug text-white">{s.title}</p>
          <p className="text-xs text-gray-400">{target?.label ?? s.kind}</p>
        </div>
        {s.distance_km ? (
          <p className="figure shrink-0 text-3xl">
            {s.distance_km}
            <span className="ml-1 text-sm font-medium tracking-normal text-gray-400">km</span>
          </p>
        ) : s.estimated_minutes ? (
          <p className="figure shrink-0 text-3xl">
            {s.estimated_minutes}
            <span className="ml-1 text-sm font-medium tracking-normal text-gray-400">min</span>
          </p>
        ) : null}
      </div>
      {target && <TargetLines t={target} />}
      {(!target || s.steps.length > 1) && <SessionSteps steps={s.steps} />}
      {why && why.length > 0 && <p className="text-xs leading-snug text-gray-400">Why this distance: {why.join(" · ")}</p>}
      {s.errors?.map((e, i) => (
        <p key={i} className="text-xs text-rose-300 flex gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {e.line ? `Line ${e.line}: ` : ""}
          {e.message}
        </p>
      ))}
      {footer}
    </div>
  );
}

/** Owner only: paste the week's runs, preview them and send them to the watch. */
function summarizeKinds(sessions: { kind?: string }[]): string {
  const names: Record<string, string> = { easy: "easy", intervals: "intervals", long: "long", tempo: "tempo", race: "race" };
  const counts: Record<string, number> = {};
  for (const x of sessions) {
    const k = names[x.kind || "easy"] || x.kind || "easy";
    counts[k] = (counts[k] || 0) + 1;
  }
  return Object.entries(counts)
    .map(([k, n]) => `${n} ${k}`)
    .join(", ");
}

export function RunSessionsPaste({ onSaved }: { onSaved: () => void }) {
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<RunSession[] | null>(null);
  const [previewOk, setPreviewOk] = useState(false);
  const [busy, setBusy] = useState<null | "preview" | "save" | "send">(null);
  const [message, setMessage] = useState<string | null>(null);
  const [autoSend, setAutoSend] = useState(false);

  useEffect(() => {
    fetchAppSettings()
      .then((s) => setAutoSend(s.auto_send_running))
      .catch(() => setAutoSend(false));
  }, []);

  const doPreview = async () => {
    try {
      setBusy("preview");
      setMessage(null);
      const r = await previewRunSessions(text);
      setPreview(r.sessions);
      setPreviewOk(r.ok);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not read the sessions");
    } finally {
      setBusy(null);
    }
  };

  const doSave = async (send: boolean) => {
    try {
      setBusy(send ? "send" : "save");
      setMessage(null);
      // save first, then send one session per request (a whole month fits in the server's time limit)
      const r = await saveRunSessions(text, false);
      if (send) {
        let ok = 0;
        const failed: string[] = [];
        for (const [i, s] of r.sessions.entries()) {
          setMessage(`Sending to Garmin ${i + 1}/${r.sessions.length}…`);
          try {
            const res = await sendRunSession(s.date);
            if (res.send_error) failed.push(`${s.date}: ${res.send_error}`);
            else ok++;
          } catch (e) {
            failed.push(`${s.date}: ${e instanceof Error ? e.message : "error"}`);
          }
        }
        setMessage(
          failed.length
            ? `Saved. ${ok} sent to Garmin, ${failed.length} failed (${failed[0]}). Use "Send" below to retry.`
            : `Created ${r.sessions.length} sessions (${summarizeKinds(r.sessions)}) and sent ${ok} to Garmin. Sync your watch.`
        );
      } else {
        setMessage(`Created ${r.sessions.length} sessions (${summarizeKinds(r.sessions)}). They are on your calendar.`);
      }
      setText("");
      setPreview(null);
      onSaved();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="bg-surface rounded-2xl border border-line p-3 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-white flex items-center gap-2">
          <ClipboardPaste className="w-4 h-4 text-orange-300" /> Paste your sessions
        </span>
        <button onClick={() => setText(EXAMPLE)} className="text-xs font-bold text-gray-400 hover:text-gray-300">
          Show example
        </button>
      </div>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setPreview(null);
        }}
        rows={8}
        spellCheck={false}
        placeholder={"Martes 28/10 · Series\n- Calentamiento 10 min\n- 3x\n  - Correr 400 m @4:00\n  - Recuperar 200 m\n- Enfriamiento 10 min"}
        className="w-full rounded-xl bg-canvas border border-line-strong p-3 font-mono text-[12px] text-gray-200 placeholder:text-gray-500 focus:outline-none focus:border-orange-400/50"
      />
      <p className="text-xs text-gray-400 leading-relaxed">
        One line per session (date and/or weekday + name), steps start with “-”: Calentamiento, Correr, Recuperar,
        Descanso, Enfriamiento + “10 min”, “90 s”, “400 m”, “5 km” or “libre” (lap button). “3x” repeats the indented
        steps below. Optional targets: @4:30 or @4:20-4:40 (pace), @Z2 (HR zone), @150-160ppm.
      </p>

      <div className="flex flex-wrap gap-2">
        {autoSend ? (
          <button
            onClick={() => doSave(true)}
            disabled={!text.trim() || !!busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-black text-xs font-bold px-4 py-2"
          >
            {busy === "send" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            Add & send to watch
          </button>
        ) : (
          <button
            onClick={doPreview}
            disabled={!text.trim() || !!busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-50 text-xs font-bold px-4 py-2"
          >
            {busy === "preview" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            Preview
          </button>
        )}
      </div>

      {preview && (
        <div className="space-y-2">
          {preview.map((s, i) => (
            <SessionCard key={i} s={s} />
          ))}
          {previewOk ? (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => doSave(true)}
                disabled={!!busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-black text-xs font-bold px-4 py-2"
              >
                {busy === "send" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Watch className="w-3.5 h-3.5" />}
                Send to watch
              </button>
              <button
                onClick={() => doSave(false)}
                disabled={!!busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-50 text-xs font-bold px-4 py-2"
              >
                {busy === "save" && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save only
              </button>
            </div>
          ) : (
            <p className="text-xs text-rose-300">Fix the lines in red and preview again.</p>
          )}
        </div>
      )}
      {message && <p className="text-xs text-gray-300">{message}</p>}
    </div>
  );
}

/** The month's pasted sessions; the owner can (re)send each one. */
export function PlannedSessionsList({ runs, owner, onChanged }: { runs: PlannedRun[]; owner: boolean; onChanged: () => void }) {
  const [sending, setSending] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const withSession = runs.filter((r) => r.session);
  // heart rate / pace of each run and why that distance, on the same card
  const [targets, setTargets] = useState<Record<string, RunTargets>>({});
  const [why, setWhy] = useState<Record<string, string[]>>({});
  useEffect(() => {
    const end = new Date();
    end.setDate(end.getDate() + 13);
    fetchRunTargets(localISODate(), localISODate(end))
      .then((d) => setTargets(d.enabled ? Object.fromEntries(d.targets.map((t) => [t.date, t])) : {}))
      .catch(() => undefined);
    fetchAutoRun()
      .then((d) => setWhy(d.enabled ? Object.fromEntries(d.plan.sessions.map((x) => [x.date, x.why])) : {}))
      .catch(() => undefined);
  }, [runs]);

  const remove = async (r: PlannedRun) => {
    const where = r.sent ? " from the app and from your watch" : "";
    if (!window.confirm(`Delete "${r.title || "this run"}" (${fmtDay(r.date)})${where}?`)) return;
    try {
      setDeleting(r.date);
      setError(null);
      await deleteRunSession(r.date);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete");
    } finally {
      setDeleting(null);
    }
  };

  const move = async (from: string, to: string) => {
    if (!window.confirm(`Move this run from ${fmtDay(from)} to ${fmtDay(to)}? (on your watch too, if it was sent)`)) return;
    try {
      setMoving(from);
      setError(null);
      await moveRunSession(from, to);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not move");
    } finally {
      setMoving(null);
    }
  };

  const send = async (date: string) => {
    try {
      setSending(date);
      setError(null);
      const r = await sendRunSession(date);
      if (r.send_error) setError(r.send_error);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send");
    } finally {
      setSending(null);
    }
  };

  if (!withSession.length) return null;

  return (
    <section className="card space-y-3 p-4">
      <h2 className="section-title">Upcoming runs</h2>
      {withSession.map((r) => (
        <SessionCard
          key={r.date}
          s={r.session!}
          target={targets[r.date]}
          why={why[r.date]}
          footer={
            owner ? (
              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                {r.sent ? (
                  <span className="text-xs text-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> On your watch
                  </span>
                ) : r.send_error ? (
                  <span className="text-xs text-rose-300">Not sent: {r.send_error}</span>
                ) : (
                  <span className="text-xs text-gray-400">Not sent yet</span>
                )}
                <button
                  onClick={() => send(r.date)}
                  disabled={sending === r.date}
                  className="ml-auto inline-flex items-center gap-1 rounded-lg bg-orange-500/15 border border-orange-500/30 text-orange-200 text-xs font-bold px-2.5 py-1"
                >
                  {sending === r.date ? <Loader2 className="w-3 h-3 animate-spin" /> : <Watch className="w-3 h-3" />}
                  {r.sent ? "Send again" : "Send"}
                </button>
                <button
                  onClick={() => setEditing(r.date)}
                  aria-label="Edit session"
                  title="Edit (distance, steps, title, day)"
                  className="inline-flex items-center gap-1 rounded-lg bg-white/[0.06] border border-line-strong text-gray-200 text-xs font-bold px-2.5 py-1"
                >
                  <Pencil className="w-3 h-3" /> Edit
                </button>
                <label
                  title="Move to another day"
                  className="relative inline-flex items-center gap-1 rounded-lg bg-white/[0.06] border border-line-strong text-gray-200 text-xs font-bold px-2.5 py-1 cursor-pointer"
                >
                  {moving === r.date ? <Loader2 className="w-3 h-3 animate-spin" /> : <CalendarClock className="w-3 h-3" />} Move
                  <input
                    type="date"
                    aria-label="Move to day"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    defaultValue={r.date}
                    onChange={(e) => e.target.value && e.target.value !== r.date && move(r.date, e.target.value)}
                  />
                </label>
                <button
                  onClick={() => remove(r)}
                  disabled={deleting === r.date}
                  aria-label="Delete session"
                  title="Delete (also from your watch)"
                  className="inline-flex items-center rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 px-2 py-1"
                >
                  {deleting === r.date ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                </button>
              </div>
            ) : null
          }
        />
      ))}
      {error && <p className="text-xs text-rose-300">{error}</p>}
      {editing && (
        <EditRunSheet
          date={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            onChanged();
          }}
        />
      )}
    </section>
  );
}

/** Edit a saved session as text (same format as pasting). Changing the date line moves it. */
function EditRunSheet({ date, onClose, onSaved }: { date: string; onClose: () => void; onSaved: () => void }) {
  useBackToClose(true, onClose);
  const [text, setText] = useState<string>("");
  const [loaded, setLoaded] = useState(false);
  const [preview, setPreview] = useState<RunSession | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchRunSessionText(date)
      .then((t) => {
        setText(t);
        setLoaded(true);
      })
      .catch((e) => setProblem(e.message));
  }, [date]);

  useEffect(() => {
    if (!loaded) return;
    const id = setTimeout(() => {
      previewRunSessions(text)
        .then((r) => {
          setPreview(r.sessions[0] ?? null);
          setProblem(r.sessions.length !== 1 ? "Keep exactly one session (its date line and its steps)." : null);
        })
        .catch((e) => setProblem(e.message));
    }, 400);
    return () => clearTimeout(id);
  }, [text, loaded]);

  const save = async () => {
    setSaving(true);
    setProblem(null);
    try {
      await editRunSession(date, text);
      onSaved();
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pb-safe fixed inset-0 z-[60] flex animate-fadeIn items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className="max-h-[92vh] w-full animate-slideUp overflow-y-auto overscroll-contain rounded-t-3xl border border-orange-500/25 bg-surface shadow-2xl sm:max-w-lg sm:rounded-2xl"
           onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 py-3.5 backdrop-blur">
          <span className="flex items-center gap-2 text-sm font-bold text-white"><Pencil className="h-4 w-4 text-orange-300" /> Edit run · {fmtDay(date)}</span>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-gray-400 hover:bg-white/10" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-3 p-4">
          <p className="text-xs text-gray-400">
            Change distances, times, steps or the title. Change the date on the first line to move it. If it was on your watch, it is updated there too.
          </p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={Math.min(14, Math.max(6, text.split("\n").length + 1))}
            spellCheck={false}
            className="w-full rounded-xl border border-line-strong bg-canvas p-3 font-mono text-[13px] text-gray-100"
            aria-label="Session text"
          />
          {preview && <SessionCard s={preview} />}
          {problem && <p className="flex gap-1.5 text-xs text-rose-300"><AlertCircle className="h-3.5 w-3.5 shrink-0" /> {problem}</p>}
          <button type="button" onClick={save} disabled={saving || !loaded || !preview || preview.ok === false || !!problem} className="btn-primary w-full">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
          </button>
        </div>
      </div>
    </div>
  );
}

/** Settings: send pasted running sessions straight to the watch (no preview). */
export function AutoSendRunningToggle() {
  const [value, setValue] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAppSettings()
      .then((s) => setValue(s.auto_send_running))
      .catch(() => setValue(false));
  }, []);

  const toggle = async () => {
    if (value === null) return;
    try {
      setSaving(true);
      setError(null);
      const s = await updateAppSettings({ auto_send_running: !value });
      setValue(s.auto_send_running);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-surface rounded-2xl p-5 sm:p-6 border border-line-strong space-y-2">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Watch className="w-5 h-5 text-orange-300" />
            Running sessions to the watch
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            On: pasted sessions (Run plan) are created and scheduled on your watch right away. Off: you see a preview
            first and send them with a button.
          </p>
        </div>
        <button
          onClick={toggle}
          disabled={value === null || saving}
          role="switch"
          aria-checked={!!value}
          aria-label="Send running sessions automatically"
          className={`relative shrink-0 w-12 h-7 rounded-full transition-colors disabled:opacity-50 ${value ? "bg-orange-500" : "bg-white/15"}`}
        >
          <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${value ? "translate-x-5" : ""}`} />
        </button>
      </div>
      {error && <p className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}
