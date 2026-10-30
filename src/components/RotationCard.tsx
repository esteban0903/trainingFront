"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Check, Loader2, Repeat, X } from "lucide-react";
import { fetchRotation, saveRotation, RotationSplit } from "@/lib/api";
import { Card, CardHeader } from "@/components/ui";

/** Settings: order of the gym rotation (chest → legs → …). Splits switched off are skipped by the suggestion. */
export default function RotationCard() {
  const [available, setAvailable] = useState<RotationSplit[]>([]);
  const [order, setOrder] = useState<string[]>([]); // every split, active ones first
  const [active, setActive] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetchRotation()
      .then((r) => {
        const rest = r.available.map((s) => s.key).filter((k) => !r.rotation.includes(k));
        setAvailable(r.available);
        setOrder([...r.rotation, ...rest]);
        setActive(new Set(r.rotation));
        setSaved(r.rotation.join(","));
      })
      .catch((e) => setMsg({ ok: false, text: e.message }));
  }, []);

  const by = (k: string) => available.find((s) => s.key === k);
  const current = order.filter((k) => active.has(k));
  const dirty = current.join(",") !== saved;

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
  };

  const toggle = (k: string) => {
    const next = new Set(active);
    if (next.has(k)) {
      if (next.size === 1) return; // at least one split
      next.delete(k);
    } else next.add(k);
    setActive(next);
  };

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await saveRotation(current);
      setSaved(r.join(","));
      setMsg({ ok: true, text: "Saved. Today's suggestion now follows this order." });
    } catch (e: any) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(false);
    }
  };

  if (!available.length && !msg) return null;

  return (
    <Card>
      <CardHeader
        icon={<Repeat className="h-5 w-5" />}
        tone="orange"
        title="Gym rotation"
        subtitle="The suggested session follows this order, day after day. Skip a day and it moves on to the next one."
      />
      <ol className="space-y-2">
        {order.map((k, i) => {
          const s = by(k);
          if (!s) return null;
          const on = active.has(k);
          const pos = on ? current.indexOf(k) + 1 : null;
          return (
            <li
              key={k}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition ${
                on ? "border-line-strong bg-canvas" : "border-line bg-canvas/40 opacity-60"
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                  on ? "bg-orange-500/20 text-orange-300" : "bg-white/5 text-gray-500"
                }`}
              >
                {pos ?? "–"}
              </span>
              <span className="text-lg">{s.emoji}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{s.label}</span>
              <div className="flex items-center gap-1">
                <button aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0} className="icon-btn">
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button aria-label="Move down" onClick={() => move(i, 1)} disabled={i === order.length - 1} className="icon-btn">
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  aria-label={on ? "Skip this split" : "Include this split"}
                  onClick={() => toggle(k)}
                  className={`icon-btn ${on ? "text-emerald-300" : "text-gray-400"}`}
                >
                  {on ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={busy || !dirty} className="btn-primary">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save order
        </button>
        {msg && <span className={`text-xs ${msg.ok ? "text-emerald-300" : "text-rose-300"}`}>{msg.text}</span>}
      </div>
    </Card>
  );
}
