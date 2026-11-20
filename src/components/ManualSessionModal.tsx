"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Camera, Check, Clock, Loader2, Pencil, Pin, Trash2, X, CalendarDays, Copy, ChevronLeft, Image as ImageIcon } from "lucide-react";
import { useOwner } from "@/lib/owner";
import { useBackToClose } from "@/lib/useBackClose";
import {
  MANUAL_CATEGORIES,
  ManualCategory,
  ManualSession,
  ManualTemplate,
  compressImage,
  fetchManualTemplates,
  pinManualTemplate,
  renameManualTemplate,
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

/** The 7 days ending the day before `iso` (quick picks for "I also did it on…"). */
function lastDays(iso: string, n: number): string[] {
  const base = new Date(iso + "T12:00:00");
  const out: string[] = [];
  for (let i = 1; i <= n; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  }
  return out;
}

function dayChip(iso: string): string {
  return new Date(iso + "T12:00:00").toLocaleDateString("es-CO", { weekday: "short", day: "numeric", month: "short" });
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
  // extra days for the same session (create mode only)
  const [extraDates, setExtraDates] = useState<string[]>([]);
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState<string>("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoChanged, setPhotoChanged] = useState(false);
  // re-use: photo copied server-side from this session id (nothing is re-uploaded)
  const [copyFrom, setCopyFrom] = useState<number | null>(null);
  const [templates, setTemplates] = useState<ManualTemplate[]>([]);
  const [picking, setPicking] = useState(false);
  const [filter, setFilter] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null); // template key being renamed
  const [renameValue, setRenameValue] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // Reset / load whenever the modal opens
  useEffect(() => {
    if (!open) return;
    setError(null);
    setPhotoChanged(false);
    setCopyFrom(null);
    setPicking(false);
    setFilter("");
    setRenaming(null);
    setExtraDates([]);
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
      fetchManualTemplates().then(setTemplates).catch(() => setTemplates([]));
    }
  }, [open, sessionId, defaultDate]);

  useBackToClose(open, onClose);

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

  /** Fill the form from a session that was already logged (e.g. "Terapia 1"). */
  const applyTemplate = async (t: ManualTemplate) => {
    setCategory(t.category);
    setTitle(t.title);
    setDescription(t.description || "");
    setDuration(t.duration_minutes != null ? String(t.duration_minutes) : "");
    setTime(t.start_time || "");
    setPhotoChanged(false);
    setCopyFrom(t.photo_from);
    setPhoto(null);
    setPicking(false);
    setError(null);
    if (t.photo_from) {
      try {
        const s = await fetchManualSession(t.photo_from);
        setPhoto(s.photo_data || null);
      } catch {
        /* the preview is optional: the photo is still copied on save */
      }
    }
  };

  const reloadTemplates = () => fetchManualTemplates().then(setTemplates).catch(() => {});
  const tplKey = (t: ManualTemplate) => `${t.category}|${t.title}`;

  const togglePin = async (t: ManualTemplate) => {
    try {
      await pinManualTemplate(t.category, t.title, !t.pinned);
      await reloadTemplates();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const commitRename = async (t: ManualTemplate) => {
    const next = renameValue.trim();
    setRenaming(null);
    if (!next || next === t.title) return;
    try {
      await renameManualTemplate(t.category, t.title, next);
      await reloadTemplates();
    } catch (e: any) {
      setError(e.message);
    }
  };

  /** From the detail view: log the same session again on another day. */
  const repeatExisting = () => {
    if (!existing) return;
    setCopyFrom(existing.photo_data ? existing.id : null);
    setPhotoChanged(false);
    setExisting(null);
    setDate(localISODate());
    setMode("edit");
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
        copy_photo_from: !photoChanged ? copyFrom : null,
      };
      if (existing) {
        await updateManualSession(existing.id, payload);
      } else {
        const first = await createManualSession(payload);
        // same session on other days: the photo is copied server-side, not re-uploaded
        const hasPhoto = (photoChanged && !!photo) || (!photoChanged && copyFrom != null);
        for (const d of extraDates.filter((x) => x && x !== date)) {
          await createManualSession({
            ...payload,
            session_date: d,
            photo_data: null,
            remove_photo: false,
            copy_photo_from: hasPhoto ? first.id : null,
          });
        }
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
      className="pb-safe fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto overscroll-contain bg-surface border border-violet-500/30 rounded-t-3xl sm:rounded-2xl shadow-2xl animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 bg-surface/95 backdrop-blur border-b border-line">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-lg shrink-0">
              {cat.emoji}
            </span>
            <div className="min-w-0">
              <span className="text-xs uppercase tracking-wider font-bold text-violet-300 block">
                {mode === "view" ? cat.label : existing ? "Edit session" : "Add a session"}
              </span>
              <span className="text-sm font-bold text-white truncate block">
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
                  className="w-full rounded-xl border border-line-strong object-contain max-h-[60vh] bg-black/40"
                />
              )}
              {owner && <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setMode("edit")}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-violet-500 text-black text-sm font-bold active:scale-[0.98]"
                >
                  <Pencil className="w-4 h-4" /> Edit
                </button>
                <button
                  onClick={repeatExisting}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-line-strong text-gray-200 text-sm font-bold"
                  title="Log this session again on another day"
                >
                  <Copy className="w-4 h-4" /> Repeat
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

          {!loading && mode === "edit" && picking && (
            <>
              <button type="button" onClick={() => setPicking(false)} className="inline-flex items-center gap-1 text-xs font-bold text-gray-400 hover:text-white">
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Search your saved sessions…"
                className="input"
                autoFocus
              />
              <ul className="space-y-2">
                {templates
                  .filter((t) => t.title.toLowerCase().includes(filter.trim().toLowerCase()))
                  .map((t) => (
                    <li key={tplKey(t)} className={`flex items-center gap-1 rounded-xl border bg-canvas transition ${t.pinned ? "border-violet-400/50" : "border-line-strong"}`}>
                      {renaming === tplKey(t) ? (
                        <form
                          className="flex flex-1 items-center gap-2 px-3 py-2.5"
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitRename(t);
                          }}
                        >
                          <input
                            autoFocus
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            maxLength={150}
                            className="input"
                            aria-label="New name"
                          />
                          <button type="submit" className="icon-btn text-emerald-300" aria-label="Save name">
                            <Check className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => setRenaming(null)} className="icon-btn" aria-label="Cancel">
                            <X className="h-4 w-4" />
                          </button>
                        </form>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => applyTemplate(t)}
                            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-white/[0.03] active:scale-[0.99]"
                          >
                            <span className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-lg shrink-0">
                              {t.emoji}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-bold text-white truncate">{t.title}</span>
                              <span className="block text-xs text-gray-400 truncate">
                                {t.category_label} · used {t.times_used}× · last {fmtShortDate(t.last_date)}
                                {t.duration_minutes ? ` · ${t.duration_minutes} min` : ""}
                              </span>
                            </span>
                            {t.photo_from && <ImageIcon className="w-4 h-4 text-violet-300 shrink-0" aria-label="Has photo" />}
                          </button>
                          {owner && (
                            <div className="flex shrink-0 items-center pr-1.5">
                              <button
                                type="button"
                                aria-label={t.pinned ? "Unpin" : "Pin to top"}
                                onClick={() => togglePin(t)}
                                className={`icon-btn ${t.pinned ? "text-violet-300" : ""}`}
                              >
                                <Pin className={`h-4 w-4 ${t.pinned ? "fill-current" : ""}`} />
                              </button>
                              <button
                                type="button"
                                aria-label="Rename"
                                onClick={() => {
                                  setRenaming(tplKey(t));
                                  setRenameValue(t.title);
                                }}
                                className="icon-btn"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </li>
                  ))}
                {templates.filter((t) => t.title.toLowerCase().includes(filter.trim().toLowerCase())).length === 0 && (
                  <li className="text-xs text-gray-400 text-center py-6">Nothing matches.</li>
                )}
              </ul>
            </>
          )}

          {!loading && mode === "edit" && !picking && (
            <>
              {/* Re-use a session that was already logged */}
              {!existing && templates.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPicking(true)}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-violet-400/40 bg-violet-500/10 text-violet-200 text-sm font-bold hover:bg-violet-500/20 active:scale-[0.99] transition"
                >
                  <Copy className="w-4 h-4" /> Use an existing one
                </button>
              )}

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
                        : "bg-canvas border-line-strong text-gray-400"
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
                {!existing && (
                  <div className="col-span-3 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Also on (same session)</p>
                    <div className="flex flex-wrap gap-1.5">
                      {lastDays(date, 7).map((d) => {
                        const on = extraDates.includes(d);
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setExtraDates((p) => (on ? p.filter((x) => x !== d) : [...p, d]))}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                              on ? "border-violet-400/60 bg-violet-500/20 text-violet-200" : "border-line text-gray-400 hover:text-white"
                            }`}
                          >
                            {dayChip(d)}
                          </button>
                        );
                      })}
                      <input
                        type="date"
                        aria-label="Add another day"
                        value=""
                        onChange={(e) => {
                          const v = e.target.value;
                          if (v && v !== date) setExtraDates((p) => (p.includes(v) ? p : [...p, v]));
                        }}
                        className="input !w-auto !py-1 text-xs"
                      />
                    </div>
                    {extraDates.filter((d) => !lastDays(date, 7).includes(d)).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {extraDates.filter((d) => !lastDays(date, 7).includes(d)).sort().map((d) => (
                          <button key={d} type="button" onClick={() => setExtraDates((p) => p.filter((x) => x !== d))}
                            className="rounded-lg border border-violet-400/60 bg-violet-500/20 px-2.5 py-1 text-xs font-semibold text-violet-200">
                            {dayChip(d)} ×
                          </button>
                        ))}
                      </div>
                    )}
                    {extraDates.length > 0 && (
                      <p className="text-[11px] text-gray-500">Will be logged on {extraDates.length + 1} days.</p>
                    )}
                  </div>
                )}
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
                <span className="text-xs font-bold text-gray-400 block mb-1.5">Photo (optional)</span>
                {photo ? (
                  <div className="relative">
                    <img src={photo} alt="Session" className="w-full max-h-64 object-contain rounded-xl border border-line-strong bg-black/40" />
                    <button
                      type="button"
                      onClick={() => {
                        setPhoto(null);
                        setPhotoChanged(true);
                        setCopyFrom(null);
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
                    className="w-full flex flex-col items-center justify-center gap-1.5 py-6 rounded-xl border border-dashed border-white/15 text-gray-400 hover:text-white hover:border-violet-400/50 transition-colors"
                  >
                    <Camera className="w-6 h-6" />
                    <span className="text-xs font-semibold">Take or choose a photo</span>
                    <span className="text-xs text-gray-400">e.g. the exercise sheet from your physio</span>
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
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-violet-500 hover:bg-violet-400 text-black text-sm font-bold disabled:opacity-60 active:scale-[0.98] transition-all"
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
      <span className="text-xs font-bold text-gray-400 block mb-1.5">{label}</span>
      {children}
    </label>
  );
}
