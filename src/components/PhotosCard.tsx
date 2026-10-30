"use client";

import { useState } from "react";
import { ImageDown, Loader2 } from "lucide-react";
import {
  fetchManualSession,
  fetchManualSessionList,
  optimizeManualPhotos,
  recompressDataUrl,
  updateManualSession,
} from "@/lib/api";
import { Card, CardHeader } from "@/components/ui";

/** Settings: shrink the photos already stored and make sure identical photos are saved only once. */
export default function PhotosCard() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setMsg("Merging identical photos…");
    try {
      const merged = await optimizeManualPhotos();
      const list = (await fetchManualSessionList()).filter((s) => s.has_photo);
      let shrunk = 0;
      let savedBytes = 0;
      for (let i = 0; i < list.length; i++) {
        setMsg(`Compressing photo ${i + 1} of ${list.length}…`);
        const full = await fetchManualSession(list[i].id);
        if (!full.photo_data) continue;
        const smaller = await recompressDataUrl(full.photo_data);
        if (!smaller) continue;
        await updateManualSession(full.id, {
          session_date: full.session_date,
          start_time: full.start_time,
          category: full.category,
          title: full.title,
          description: full.description,
          duration_minutes: full.duration_minutes,
          photo_data: smaller,
        });
        shrunk++;
        savedBytes += ((full.photo_data.length - smaller.length) * 3) / 4;
      }
      setMsg(
        `Done: ${merged.unique_photos} unique photo${merged.unique_photos === 1 ? "" : "s"} stored` +
          (merged.moved ? `, ${merged.moved} moved to shared storage` : "") +
          (shrunk ? `, ${shrunk} compressed (saved ${(savedBytes / 1024 / 1024).toFixed(1)} MB)` : ", nothing needed compressing") +
          "."
      );
    } catch (e: any) {
      setMsg(e.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader
        icon={<ImageDown className="h-5 w-5" />}
        tone="violet"
        title="Therapy photos"
        subtitle="New photos are already saved small, and re-used sessions share one copy. Run this once to clean up photos you saved before."
        action={
          <button onClick={run} disabled={busy} className="btn-primary shrink-0">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Optimize photos
          </button>
        }
      />
      {msg && <p className="rounded-xl border border-line bg-canvas px-3 py-2 text-xs text-gray-300">{msg}</p>}
    </Card>
  );
}
