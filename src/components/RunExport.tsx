"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { ShareTextSheet } from "@/components/ShareText";
import { exportRunText, exportWeekText, localISODate } from "@/lib/api";

/** "Copy for WhatsApp" for one run (activity page). */
export function ExportRunButton({ activityId }: { activityId: number | string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const start = () => {
    setOpen(true);
    setError(null);
    if (!text) exportRunText(activityId).then(setText).catch((e) => setError(e.message));
  };
  return (
    <>
      <button type="button" onClick={start} className="btn-secondary btn-sm">
        <MessageCircle className="h-4 w-4 text-emerald-300" /> Copy for WhatsApp
      </button>
      {open && <ShareTextSheet title="Run summary" text={text} loading={!text && !error} error={error} onClose={() => setOpen(false)} />}
    </>
  );
}

/** "Export week": all runs of this week (or last week) in one message + the coach's data. */
export function ExportWeekButton() {
  const [open, setOpen] = useState(false);
  const [which, setWhich] = useState<"this" | "last">("this");
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = (w: "this" | "last") => {
    setWhich(w);
    setText(null);
    setError(null);
    const d = new Date();
    if (w === "last") d.setDate(d.getDate() - 7);
    exportWeekText(localISODate(d)).then((r) => setText(r.text)).catch((e) => setError(e.message));
  };

  return (
    <>
      <button type="button" onClick={() => { setOpen(true); load("this"); }} className="btn-secondary btn-sm">
        <MessageCircle className="h-4 w-4 text-emerald-300" /> Export week
      </button>
      {open && (
        <ShareTextSheet
          title={which === "this" ? "This week's runs" : "Last week's runs"}
          text={text}
          loading={!text && !error}
          error={error}
          onClose={() => setOpen(false)}
        />
      )}
      {open && (
        <div className="fixed inset-x-0 top-3 z-[61] flex justify-center sm:top-6">
          <div className="segmented shadow-float" role="group" aria-label="Week">
            {(["this", "last"] as const).map((w) => (
              <button key={w} type="button" data-active={which === w} className="segmented-item" onClick={() => load(w)}>
                {w === "this" ? "This week" : "Last week"}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
