"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, ClipboardPaste, Eye, Loader2, Send, Trash2, Watch } from "lucide-react";
import {
  fetchAppSettings,
  PlannedRun,
  previewRunSessions,
  RunNode,
  RunSession,
  saveRunSessions,
  sendRunSession,
  updateAppSettings,
  deleteRunSession,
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
            <span className="text-[11px] font-black text-orange-300">{n.repeat}x</span>
            <SessionSteps steps={n.steps} depth={depth + 1} />
          </li>
        ) : (
          <li key={i} className="text-[11px] text-gray-300">
            <span className={n.type === "interval" ? "text-white font-semibold" : ""}>{n.label}</span>
          </li>
        )
      )}
    </ul>
  );
}

function SessionCard({ s, footer }: { s: RunSession; footer?: React.ReactNode }) {
  const bad = s.ok === false;
  return (
    <div className={`rounded-2xl border p-3 space-y-2 ${bad ? "border-rose-500/40 bg-rose-500/5" : "border-white/10 bg-[#0A0C10]"}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-black text-white">
          {fmtDay(s.date)} · {s.title}
        </span>
        <span className="text-[10px] text-gray-500 shrink-0">
          {s.kind}
          {s.distance_km ? ` · ${s.distance_km} km` : ""}
          {s.estimated_minutes ? ` · ~${s.estimated_minutes} min` : ""}
        </span>
      </div>
      <SessionSteps steps={s.steps} />
      {s.errors?.map((e, i) => (
        <p key={i} className="text-[11px] text-rose-300 flex gap-1.5">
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
    <div className="bg-[#12151D] rounded-3xl border border-white/5 p-3 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-black text-white flex items-center gap-2">
          <ClipboardPaste className="w-4 h-4 text-orange-300" /> Paste your sessions
        </span>
        <button onClick={() => setText(EXAMPLE)} className="text-[10px] font-bold text-gray-500 hover:text-gray-300">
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
        className="w-full rounded-2xl bg-[#0A0C10] border border-white/10 p-3 font-mono text-[12px] text-gray-200 placeholder:text-gray-600 focus:outline-none focus:border-orange-400/50"
      />
      <p className="text-[10px] text-gray-500 leading-relaxed">
        One line per session (date and/or weekday + name), steps start with “-”: Calentamiento, Correr, Recuperar,
        Descanso, Enfriamiento + “10 min”, “90 s”, “400 m”, “5 km” or “libre” (lap button). “3x” repeats the indented
        steps below. Optional targets: @4:30 or @4:20-4:40 (pace), @Z2 (HR zone), @150-160ppm.
      </p>

      <div className="flex flex-wrap gap-2">
        {autoSend ? (
          <button
            onClick={() => doSave(true)}
            disabled={!text.trim() || !!busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-black text-xs font-black px-4 py-2"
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-black text-xs font-black px-4 py-2"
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
            <p className="text-[11px] text-rose-300">Fix the lines in red and preview again.</p>
          )}
        </div>
      )}
      {message && <p className="text-[11px] text-gray-300">{message}</p>}
    </div>
  );
}

/** The month's pasted sessions; the owner can (re)send each one. */
export function PlannedSessionsList({ runs, owner, onChanged }: { runs: PlannedRun[]; owner: boolean; onChanged: () => void }) {
  const [sending, setSending] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const withSession = runs.filter((r) => r.session);
  if (!withSession.length) return null;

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

  return (
    <div className="bg-[#12151D] rounded-3xl border border-white/5 p-3 sm:p-4 space-y-2">
      <span className="text-sm font-black text-white">Sessions this month</span>
      {withSession.map((r) => (
        <SessionCard
          key={r.date}
          s={r.session!}
          footer={
            owner ? (
              <div className="flex items-center gap-2 pt-1">
                {r.sent ? (
                  <span className="text-[11px] text-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> On your watch
                  </span>
                ) : r.send_error ? (
                  <span className="text-[11px] text-rose-300">Not sent: {r.send_error}</span>
                ) : (
                  <span className="text-[11px] text-gray-500">Not sent yet</span>
                )}
                <button
                  onClick={() => send(r.date)}
                  disabled={sending === r.date}
                  className="ml-auto inline-flex items-center gap-1 rounded-lg bg-orange-500/15 border border-orange-500/30 text-orange-200 text-[11px] font-bold px-2.5 py-1"
                >
                  {sending === r.date ? <Loader2 className="w-3 h-3 animate-spin" /> : <Watch className="w-3 h-3" />}
                  {r.sent ? "Send again" : "Send"}
                </button>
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
      {error && <p className="text-[11px] text-rose-300">{error}</p>}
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
    <div className="bg-[#12151D] rounded-3xl p-5 sm:p-6 border border-white/10 space-y-2">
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
