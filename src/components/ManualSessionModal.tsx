"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Camera, Clock, Loader2, Pencil, Trash2, X, CalendarDays } from "lucide-react";
import { useOwner } from "@/lib/owner";
import {
  MANUAL_CATEGORIES,
  ManualCategory,
  ManualSession,
  compressImage,
  createManualSession,
  deleteManualSession,
  fetchManualSession,
  localISODate,
  updateManualSession,
  fmtShortDate,
} from "@/lib/api";

const TITLE_HINTS: Record<ManualCategory, string> = {
  therapy: "e.g. Physio — knee",
  strengthening: "e.g. Ankle & hip strengthening",
  mobility: "e.g. Hip mobility + stretching",
  other: "e.g. Swimming",
};

interface Props {
  open: boolean;
  /** Show an existing session (view first, then edit) or create a new one */
  sessionId?: number | null;
  defaultDate?: string;
  onClose: () => void;
  onChanged: () => void;
}

export default function ManualSessionModal({ open, sessionId, defaultDate, onClose, onChanged }: Props) {
  const [mode, setMode] = useState<"view" | "edit">("edit");
  const { owner } = useOwner();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [existing, setExisting] = useState<ManualSession | null>(null);

  const [category, setCategory] = useState<ManualCategory>("therapy");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate || localISODate());
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState<string>("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoChanged, setPhotoChanged] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Reset / load whenever the modal opens
  useEffect(() => {
    if (!open) return;
    setError(null);
    setPhotoChanged(false);
    if (sessionId) {
      setMode("view");
      setLoading(true);
      fetchManualSession(sessionId)
        .then((s) => {
          setExisting(s);
          setCategory(s.category);
          setTitle(s.title);
          setDate(s.session_date);
          setTime(s.start_time || "");
          setDuration(s.duration_minutes != null ? String(s.duration_minutes) : "");
          setDescription(s.description || "");
          setPhoto(s.photo_data || null);
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    } else {
      setMode("edit");
      setExisting(null);
      setCategory("therapy");
      setTitle("");
      setDate(defaultDate || localISODate());
      setTime("");
      setDuration("");
      setDescription("");
      setPhoto(null);
    }
  }, [open, sessionId, defaultDate]);

  // Lock background scroll
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const cat = MANUAL_CATEGORIES.find((c) => c.key === category) || MANUAL_CATEGORIES[0];

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      setError(null);
      const data = await compressImage(file);
      setPhoto(data);
      setPhotoChanged(true);
    } catch (e: any) {
      setError(e.message || "Could not load that photo");
    }
  };

  const save = async () => {
    if (!title.trim() && !description.trim()) {
      setError("Add a title or a short description.");
      return;
    }
    try {
      setSaving(true);
      setError(null);
      const payload = {
        session_date: date,
        start_time: time || null,
        category,
        title: title.trim() || cat.label,
        description: description.trim() || null,
        duration_minutes: duration ? Math.max(0, Math.round(Number(duration))) : null,
        photo_data: photoChanged ? photo : null,
        remove_photo: photoChanged && !photo,
      };
      if (existing) {
        await updateManualSession(existing.id, payload);
      } else {
        await createManualSession(payload);
      }
      onChanged();
      onClose();
    } catch (e: any) {
      setError(e.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!existing) return;
    if (!window.confirm("Delete this session?")) return;
    try {
      setSaving(true);
      await deleteManualSession(existing.id);
      onChanged();
      onClose();
    } catch (e: any) {
      setError(e.message || "Could not delete");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto overscroll-contain bg-[#12151D] border border-violet-500/30 rounded-t-3xl sm:rounded-3xl shadow-2xl animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 bg-[#12151D]/95 backdrop-blur border-b border-white/5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-lg shrink-0">
              {cat.emoji}
            </span>
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider font-bold text-violet-300 block">
                {mode === "view" ? cat.label : existing ? "Edit session" : "Add a session"}
              </span>
              <span className="text-sm font-black text-white truncate block">
                {mode === "view" ? existing?.title : "Therapy, strengthening, mobility…"}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10 text-gray-400" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {loading && (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-violet-300" />
            </div>
          )}

          {!loading && mode === "view" && existing && (
            <>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 text-gray-300">
                  <CalendarDays className="w-3.5 h-3.5" />
                  {fmtShortDate(existing.session_date)}
                  {existing.start_time ? ` · ${existing.start_time}` : ""}
                </span>
                {existing.duration_minutes ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 text-gray-300">
                    <Clock className="w-3.5 h-3.5" />
                    {existing.duration_minutes} min
                  </span>
                ) : null}
              </div>
              {existing.description && (
                <p className="text-sm text-gray-200 whitespace-pre-wrap leading-relaxed">{existing.description}</p>
              )}
              {existing.photo_data && (
                <img
                  src={existing.photo_data}
                  alt={existing.title}
                  className="w-full rounded-2xl border border-white/10 object-contain max-h-[60vh] bg-black/40"
                />
              )}
              {owner && <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setMode("edit")}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-violet-500 text-black text-sm font-black active:scale-[0.98]"
                >
                  <Pencil className="w-4 h-4" /> Edit
                </button>
                <button
                  onClick={remove}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm font-bold"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>}
            </>
          )}

          {!loading && mode === "edit" && (
            <>
              {/* Category */}
              <div className="grid grid-cols-2 gap-2">
                {MANUAL_CATEGORIES.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setCategory(c.key)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left text-xs font-bold transition-colors ${
                      category === c.key
                        ? "bg-violet-500/20 border-violet-400/60 text-white"
                        : "bg-[#0A0C10] border-white/10 text-gray-400"
                    }`}
                  >
                    <span className="text-base">{c.emoji}</span>
                    {c.label}
                  </button>
                ))}
              </div>

              <Field label="Title">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={TITLE_HINTS[category]}
                  maxLength={150}
                  className="input"
                />
              </Field>

              <div className="grid grid-cols-3 gap-2">
                <Field label="Date" className="col-span-3 sm:col-span-1">
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
                </Field>
                <Field label="Time (optional)" className="col-span-3 sm:col-span-1">
                  <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="input" />
                </Field>
                <Field label="Minutes" className="col-span-3 sm:col-span-1">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={600}
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="45"
                    className="input"
                  />
                </Field>
              </div>

              <Field label="What did you do?">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  maxLength={5000}
                  placeholder="Exercises, bands, sets, how it felt…"
                  className="input resize-none"
                />
              </Field>

              {/* Photo */}
              <div>
                <span className="text-[11px] font-bold text-gray-400 block mb-1.5">Photo (optional)</span>
                {photo ? (
                  <div className="relative">
                    <img src={photo} alt="Session" className="w-full max-h-64 object-contain rounded-2xl border border-white/10 bg-black/40" />
                    <button
                      type="button"
                      onClick={() => {
                        setPhoto(null);
                        setPhotoChanged(true);
                      }}
                      className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-black/70 text-xs font-bold text-white"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full flex flex-col items-center justify-center gap-1.5 py-6 rounded-2xl border border-dashed border-white/15 text-gray-400 hover:text-white hover:border-violet-400/50 transition-colors"
                  >
                    <Camera className="w-6 h-6" />
                    <span className="text-xs font-semibold">Take or choose a photo</span>
                    <span className="text-[10px] text-gray-500">e.g. the exercise sheet from your physio</span>
                  </button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    pickPhoto(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>

              {error && <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">{error}</p>}

              <div className="flex gap-2 pt-1 pb-[env(safe-area-inset-bottom)]">
                {existing && (
                  <button
                    type="button"
                    onClick={() => setMode("view")}
                    className="px-4 py-3 rounded-xl bg-white/5 text-gray-300 text-sm font-bold"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={save}
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-violet-500 hover:bg-violet-400 text-black text-sm font-black disabled:opacity-60 active:scale-[0.98] transition-all"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {existing ? "Save changes" : "Add session"}
                </button>
              </div>
            </>
          )}

          {!loading && mode === "view" && error && <p className="text-xs text-rose-300">{error}</p>}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-[11px] font-bold text-gray-400 block mb-1.5">{label}</span>
      {children}
    </label>
  );
}
