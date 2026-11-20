"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, Check, ChevronDown, Footprints, HeartPulse, Stethoscope, Trash2, X } from "lucide-react";
import { BodyMap, markKey, MarkTone, MIDLINE_REGIONS, REGION_LABELS, RegionZoom } from "@/components/BodyMap";
import { ANSWERS, InjuryCheckinCard } from "@/components/InjuryCheckin";
import { Badge, cx, EmptyState, ErrorState, Notice, PageHeader, Segmented, Skeleton, Spinner } from "@/components/ui";
import {
  createInjury,
  deleteInjury,
  fetchInjuries,
  fetchInjuryCatalog,
  fmtShortDate,
  Injury,
  InjuryCatalog,
  InjuriesResponse,
  InjuryView,
  localISODate,
  resolveInjury,
} from "@/lib/api";
import { useOwner } from "@/lib/owner";
import { useBackToClose } from "@/lib/useBackClose";

const PHASE_TONE: Record<number, MarkTone> = { 0: "rose", 1: "rose", 2: "amber", 3: "emerald" };
const PHASE_BADGE = { 0: "rose", 1: "rose", 2: "amber", 3: "emerald" } as const;

export default function InjuriesPage() {
  const { owner } = useOwner();
  const [catalog, setCatalog] = useState<InjuryCatalog | null>(null);
  const [data, setData] = useState<InjuriesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<InjuryView>("front");
  const [picked, setPicked] = useState<{ region: string; side: "left" | "right" | null } | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [c, d] = await Promise.all([fetchInjuryCatalog(), fetchInjuries()]);
      setCatalog(c);
      setData(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load injuries");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const marks = useMemo(() => {
    const m: Record<string, MarkTone> = {};
    for (const i of data?.active ?? []) {
      if (!i.region) continue;
      const k = markKey(i.region, MIDLINE_REGIONS.has(i.region) ? null : i.side);
      const tone = PHASE_TONE[i.phase];
      if (!m[k] || tone === "rose") m[k] = tone;
    }
    return m;
  }, [data]);

  const activeOnOtherView = useMemo(() => {
    if (!catalog || !data) return 0;
    const viewOf = Object.fromEntries(catalog.zones.map((z) => [z.key, z.view]));
    return data.active.filter((i) => viewOf[i.zone] && viewOf[i.zone] !== view).length;
  }, [catalog, data, view]);

  if (error) return <ErrorState message={error} onRetry={load} />;

  const due = (data?.active ?? []).filter((i) => i.checkin_due);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Injuries"
        icon={<HeartPulse className="h-3.5 w-3.5" />}
        title="Where does it hurt?"
        subtitle="Tap the spot on the body. The app adjusts or skips the exercises that load it, and asks you how it's going after a few days."
      />

      {due.length > 0 && (
        <section className="space-y-3">
          {due.map((i) => (
            <InjuryCheckinCard key={i.id} injury={i} onDone={setData} canEdit={owner} />
          ))}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
        <section className="card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <Segmented
              label="Body side"
              value={view}
              onChange={setView}
              options={[
                { value: "front", label: "Front" },
                { value: "back", label: "Back" },
              ]}
            />
            {activeOnOtherView > 0 && (
              <button type="button" onClick={() => setView(view === "front" ? "back" : "front")} className="text-xs font-semibold text-rose-300">
                {activeOnOtherView} on the {view === "front" ? "back" : "front"} →
              </button>
            )}
          </div>
          <div className="mt-4">
            {catalog ? (
              <BodyMap
                view={view}
                marks={marks}
                selected={picked ? markKey(picked.region, picked.side) : null}
                disabled={!owner}
                onSelect={(region, side) => setPicked({ region, side })}
              />
            ) : (
              <Skeleton className="mx-auto h-[420px] w-[220px]" />
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-[11px] text-gray-400">
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Resting / light</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Moderate</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Almost normal</span>
          </div>
          {!owner && <p className="mt-3 text-center text-xs text-gray-500">Read-only: only the owner's devices can add injuries.</p>}
        </section>

        <section className="space-y-4">
          <h2 className="section-title">Active</h2>
          {!data ? (
            <Skeleton className="h-40" />
          ) : data.active.length === 0 ? (
            <EmptyState title="Nothing hurts right now 💪" icon={<HeartPulse className="h-6 w-6" />}>
              If something starts bothering you, tap it on the body map. Your loads adjust automatically.
            </EmptyState>
          ) : (
            data.active.map((i) => <InjuryCard key={i.id} injury={i} owner={owner} onChange={setData} />)
          )}

          {data && data.resolved.length > 0 && <History items={data.resolved} owner={owner} onChange={setData} />}
        </section>
      </div>

      {picked && catalog && (
        <NewInjurySheet
          region={picked.region}
          side={picked.side}
          catalog={catalog}
          onClose={() => setPicked(null)}
          onSaved={() => fetchInjuries().then(setData).catch(() => undefined)}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Active injury                                                       */
/* ------------------------------------------------------------------ */
function PhaseBar({ phase }: { phase: number }) {
  return (
    <div className="flex gap-1" aria-label={`Phase ${phase + 1} of 4`}>
      {[0, 1, 2, 3].map((p) => (
        <span key={p} className={cx("h-1.5 flex-1 rounded-full", p <= phase ? (phase >= 3 ? "bg-emerald-400" : phase === 2 ? "bg-amber-400" : "bg-rose-400") : "bg-white/10")} />
      ))}
    </div>
  );
}

function InjuryCard({ injury: i, owner, onChange }: { injury: Injury; owner: boolean; onChange: (d: InjuriesResponse) => void }) {
  const [open, setOpen] = useState(false);
  const [checkin, setCheckin] = useState(false);
  const [busy, setBusy] = useState<"resolve" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const affected = i.affected_exercises ?? [];

  const act = async (kind: "resolve" | "delete") => {
    if (kind === "delete" && !window.confirm("Delete this injury and its check-ins?")) return;
    setBusy(kind);
    setError(null);
    try {
      onChange(kind === "resolve" ? await resolveInjury(i.id) : await deleteInjury(i.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(null);
    }
  };

  return (
    <article className="card space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-white">{i.label}</h3>
          <p className="text-xs text-gray-400">
            {i.pain_label} · {i.severity} · since {fmtShortDate(i.started_on)} ({i.days_since_start} d)
          </p>
        </div>
        <Badge tone={PHASE_BADGE[i.phase as 0 | 1 | 2 | 3]}>{i.phase_label}</Badge>
      </div>
      <PhaseBar phase={i.phase} />
      <p className="text-sm text-gray-300">{i.phase_summary}</p>

      {i.see_professional && (
        <Notice tone="rose" icon={<Stethoscope className="h-4 w-4" />}>
          Better to have it checked by a doctor or physio{i.days_since_start >= 28 ? ": it has lasted several weeks" : ""}. Until then the plan stays careful.
        </Notice>
      )}
      {i.running && (
        <p className="flex items-start gap-2 text-xs text-sky-200">
          <Footprints className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {i.running}
        </p>
      )}
      {i.tip && <p className="text-xs leading-relaxed text-gray-400">💡 {i.tip}</p>}

      {affected.length > 0 && (
        <div>
          <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-1 text-xs font-semibold text-gray-300">
            <ChevronDown className={cx("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
            {affected.filter((a) => a.skip).length} skipped · {affected.filter((a) => !a.skip).length} lighter exercises
          </button>
          {open && (
            <ul className="mt-2 grid gap-1 sm:grid-cols-2">
              {affected.map((a) => (
                <li key={a.exercise_id} className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-xs">
                  <span className="truncate text-gray-200">{a.name}</span>
                  {a.skip ? <Badge tone="rose">Skip</Badge> : <Badge tone="amber">~{a.percent}%</Badge>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {checkin ? (
        <InjuryCheckinCard
          injury={i}
          compact
          canEdit={owner}
          onDone={(d) => {
            setCheckin(false);
            onChange(d);
          }}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <span className="text-xs text-gray-400">
            {i.checkin_due ? "Check-in due today" : `Next check-in ${fmtShortDate(i.next_checkin)}`}
          </span>
          {owner && (
            <div className="flex gap-2">
              <button type="button" className="btn-secondary btn-sm" onClick={() => setCheckin(true)}>
                How is it?
              </button>
              <button type="button" className="btn-secondary btn-sm" disabled={!!busy} onClick={() => act("resolve")} title="Close it: it's healed">
                {busy === "resolve" ? <Spinner /> : <Check className="h-4 w-4" />}
              </button>
              <button type="button" className="btn-secondary btn-sm" disabled={!!busy} onClick={() => act("delete")} title="Delete (added by mistake)">
                {busy === "delete" ? <Spinner /> : <Trash2 className="h-4 w-4" />}
              </button>
            </div>
          )}
        </div>
      )}
      {error && <p className="text-xs text-rose-300">{error}</p>}
    </article>
  );
}

function History({ items, owner, onChange }: { items: Injury[]; owner: boolean; onChange: (d: InjuriesResponse) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card p-4">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between text-sm font-semibold text-gray-300">
        Past injuries ({items.length})
        <ChevronDown className={cx("h-4 w-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul className="mt-3 space-y-2">
          {items.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="min-w-0 truncate text-gray-300">
                {i.label} · {i.pain_label.toLowerCase()} · {fmtShortDate(i.started_on)} → {fmtShortDate(i.resolved_on)} · {i.checkins.length} check-ins
              </span>
              {owner && (
                <button type="button" aria-label="Delete" className="p-1 text-gray-500 hover:text-rose-300"
                        onClick={() => window.confirm("Delete it from the history?") && deleteInjury(i.id).then(onChange)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* New injury: part -> side -> type of pain -> how strong -> plan      */
/* ------------------------------------------------------------------ */
type Step = "part" | "pain" | "severity" | "done";

function NewInjurySheet({
  region,
  side: tappedSide,
  catalog,
  onClose,
  onSaved,
}: {
  region: string;
  side: "left" | "right" | null;
  catalog: InjuryCatalog;
  onClose: () => void;
  onSaved: () => void;
}) {
  useBackToClose(true, onClose);
  const parts = catalog.zones.filter((z) => z.region === region);
  const [zone, setZone] = useState<string | null>(parts.length === 1 ? parts[0].key : null);
  const [side, setSide] = useState<"left" | "right" | null>(tappedSide);
  const [pain, setPain] = useState<string | null>(null);
  const [since, setSince] = useState<"0" | "7" | "14" | "28">("0");
  const [step, setStep] = useState<Step>(parts.length === 1 ? "pain" : "part");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Injury | null>(null);
  const zoneInfo = parts.find((p) => p.key === zone);
  const needsSide = zoneInfo ? zoneInfo.sides === "lr" : !MIDLINE_REGIONS.has(region);

  const save = async (severity: string) => {
    if (!zone || !pain) return;
    setSaving(true);
    setError(null);
    try {
      const start = new Date();
      start.setDate(start.getDate() - Number(since));
      const inj = await createInjury({
        zone,
        side: needsSide ? side ?? "right" : null,
        pain_type: pain,
        severity,
        started_on: since === "0" ? undefined : localISODate(start),
      });
      setResult(inj);
      setStep("done");
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const back = () => setStep(step === "severity" ? "pain" : step === "pain" && parts.length > 1 ? "part" : step);
  const title = zoneInfo?.label ?? REGION_LABELS[region] ?? region;

  return (
    <div className="pb-safe fixed inset-0 z-[60] flex animate-fadeIn items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div
        className="max-h-[92vh] w-full animate-slideUp overflow-y-auto overscroll-contain rounded-t-3xl border border-rose-500/25 bg-surface shadow-2xl sm:max-w-lg sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 py-3.5 backdrop-blur sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            {(step === "pain" && parts.length > 1) || step === "severity" ? (
              <button type="button" onClick={back} className="rounded-xl p-1.5 text-gray-400 hover:bg-white/10" aria-label="Back">
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/15">
                <HeartPulse className="h-4 w-4 text-rose-300" />
              </span>
            )}
            <div className="min-w-0">
              <span className="block text-xs font-bold uppercase tracking-wider text-rose-300">
                {step === "done" ? "Plan ready" : REGION_LABELS[region] ?? region}
              </span>
              <span className="block truncate text-sm font-bold text-white">
                {title}
                {needsSide && side ? ` · ${side}` : ""}
              </span>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-gray-400 hover:bg-white/10" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {step !== "done" && needsSide && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-gray-400">Which side?</span>
              <Segmented
                label="Side"
                value={side ?? "right"}
                onChange={(v) => setSide(v)}
                options={[
                  { value: "left", label: "Left" },
                  { value: "right", label: "Right" },
                ]}
              />
            </div>
          )}

          {step === "part" && (
            <>
              <p className="text-sm font-semibold text-white">Which part exactly? Tap it on the picture or in the list.</p>
              <div className="well rounded-2xl p-2">
                <RegionZoom
                  view={parts[0].view}
                  side={needsSide ? side ?? "right" : null}
                  parts={parts}
                  selected={zone}
                  onPick={(k) => {
                    setZone(k);
                    setStep("pain");
                  }}
                />
              </div>
              <div className="grid gap-2">
                {parts.map((p, idx) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => {
                      setZone(p.key);
                      setStep("pain");
                    }}
                    className="flex items-center gap-3 rounded-xl border border-line-strong bg-white/[0.03] px-3.5 py-3 text-left text-sm font-medium text-gray-100 transition-colors hover:border-rose-400/40 hover:bg-rose-500/10"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-500/30 text-xs font-bold text-white">{idx + 1}</span>
                    {p.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {step === "pain" && (
            <>
              <p className="text-sm font-semibold text-white">What kind of pain is it?</p>
              <div className="grid gap-2">
                {catalog.pain_types.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => {
                      setPain(p.key);
                      setStep("severity");
                    }}
                    className="flex items-start gap-3 rounded-xl border border-line-strong bg-white/[0.03] px-3.5 py-3 text-left transition-colors hover:border-rose-400/40 hover:bg-rose-500/10"
                  >
                    <span className="text-xl leading-none" aria-hidden>{p.emoji}</span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-white">{p.label}</span>
                      <span className="block text-xs leading-snug text-gray-400">{p.hint}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === "severity" && (
            <>
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-white">When did it start?</p>
                <Segmented
                  label="Started"
                  value={since}
                  onChange={setSince}
                  options={[
                    { value: "0", label: "Today" },
                    { value: "7", label: "~1 week" },
                    { value: "14", label: "~2 weeks" },
                    { value: "28", label: "1 month+" },
                  ]}
                />
              </div>
              <p className="text-sm font-semibold text-white">How strong is it today?</p>
              <div className="grid gap-2">
                {catalog.severities.map((s, idx) => (
                  <button
                    key={s.key}
                    type="button"
                    disabled={saving}
                    onClick={() => save(s.key)}
                    className={cx(
                      "rounded-xl border px-4 py-3 text-left transition-colors disabled:opacity-60",
                      ["border-emerald-400/30 hover:bg-emerald-500/10", "border-amber-400/30 hover:bg-amber-500/10", "border-rose-400/30 hover:bg-rose-500/10"][idx]
                    )}
                  >
                    <span className="block text-sm font-semibold text-white">{s.label}</span>
                    <span className="block text-xs text-gray-400">{s.hint}</span>
                  </button>
                ))}
              </div>
              {saving && (
                <p className="flex items-center gap-2 text-xs text-gray-400">
                  <Spinner /> Building your plan…
                </p>
              )}
            </>
          )}

          {step === "done" && result && <PlanResult injury={result} onClose={onClose} />}
          {error && (
            <Notice tone="rose" icon={<AlertTriangle className="h-4 w-4" />}>
              {error}
            </Notice>
          )}
        </div>
      </div>
    </div>
  );
}

function PlanResult({ injury: i, onClose }: { injury: Injury; onClose: () => void }) {
  const affected = i.affected_exercises ?? [];
  const skipped = affected.filter((a) => a.skip);
  const lighter = affected.filter((a) => !a.skip);
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-base font-semibold text-white">{i.phase_label}</p>
          <span className="text-xs text-gray-400">Check-in {fmtShortDate(i.next_checkin)}</span>
        </div>
        <div className="mt-2">
          <PhaseBar phase={i.phase} />
        </div>
        <p className="mt-2 text-sm text-gray-300">{i.phase_summary}</p>
      </div>
      {i.see_professional && (
        <Notice tone="rose" icon={<Stethoscope className="h-4 w-4" />}>
          With this kind of pain it&apos;s worth seeing a doctor or physio. The plan stays careful in the meantime.
        </Notice>
      )}
      {i.running && (
        <p className="flex items-start gap-2 text-sm text-sky-200">
          <Footprints className="mt-0.5 h-4 w-4 shrink-0" /> {i.running}
        </p>
      )}
      {skipped.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-300">Skipped for now</p>
          <p className="mt-1 text-sm text-gray-300">{skipped.map((a) => a.name).join(", ")}</p>
        </div>
      )}
      {lighter.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">Lighter</p>
          <ul className="mt-1 space-y-0.5 text-sm text-gray-300">
            {lighter.map((a) => (
              <li key={a.exercise_id}>
                {a.name} <span className="text-gray-500">· ~{a.percent}% of your weight</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {affected.length === 0 && <p className="text-sm text-gray-400">None of your usual exercises load this area much: train as normal and stop if it hurts.</p>}
      {i.tip && <p className="text-xs leading-relaxed text-gray-400">💡 {i.tip}</p>}
      <p className="text-[11px] text-gray-500">
        On {fmtShortDate(i.next_checkin)} the app will ask how it&apos;s going ({ANSWERS.map((a) => a.label.toLowerCase()).join(" / ")}) and adjust the plan. Not medical advice.
      </p>
      <button type="button" className="btn-primary w-full" onClick={onClose}>
        Got it
      </button>
    </div>
  );
}
