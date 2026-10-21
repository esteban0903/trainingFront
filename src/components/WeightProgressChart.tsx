"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { fmtShortDate, fmtWeight } from "@/lib/api";

export interface WeightPoint {
  date: string; // YYYY-MM-DD
  weight: number; // top working weight (lb)
  reps: number[]; // reps of the working sets
}

/**
 * One line, one question: is the weight going up?
 * Plots the top working weight of every session (warm-ups excluded) and
 * summarises the change since the first session and since the previous one.
 */
export default function WeightProgressChart({ points }: { points: WeightPoint[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = Math.round(entries[0].contentRect.width);
      if (w > 0) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const data = points.filter((p) => p.weight > 0);
  const first = data[0];
  const last = data[data.length - 1];
  const prev = data.length > 1 ? data[data.length - 2] : null;
  const best = data.reduce((m, p) => (p.weight > m ? p.weight : m), 0);

  const height = 200;
  const pad = { top: 22, right: 14, bottom: 26, left: 40 };

  const geom = useMemo(() => {
    if (data.length === 0) return null;
    const ws = data.map((p) => p.weight);
    let lo = Math.min(...ws);
    let hi = Math.max(...ws);
    if (hi - lo < 10) {
      lo -= 5;
      hi += 5;
    }
    const span = hi - lo;
    lo = Math.max(0, lo - span * 0.12);
    hi = hi + span * 0.12;

    const innerW = Math.max(width - pad.left - pad.right, 50);
    const innerH = height - pad.top - pad.bottom;
    const x = (i: number) => pad.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = (w: number) => pad.top + innerH - ((w - lo) / (hi - lo)) * innerH;

    const ticks: number[] = [];
    const step = niceStep((hi - lo) / 3);
    for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t);

    const line = data.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.weight).toFixed(1)}`).join(" ");
    const area = `${line} L${x(data.length - 1).toFixed(1)},${pad.top + innerH} L${x(0).toFixed(1)},${pad.top + innerH} Z`;
    return { x, y, ticks, line, area, innerH };
  }, [data, width]);

  if (!first || !last || !geom) {
    return (
      <div className="text-sm text-gray-400 py-10 text-center">
        No weighted sessions yet for this exercise.
      </div>
    );
  }

  const totalDiff = last.weight - first.weight;
  const totalPct = first.weight > 0 ? (totalDiff / first.weight) * 100 : 0;
  const lastDiff = prev ? last.weight - prev.weight : 0;
  const sel = active !== null ? data[active] : null;

  const labelIdx = Array.from(new Set([0, Math.floor((data.length - 1) / 2), data.length - 1]));

  return (
    <div className="space-y-4">
      {/* Headline numbers */}
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Now" value={`${fmtWeight(last.weight)} lb`} sub={fmtShortDate(last.date)} />
        <Stat
          label="Since start"
          value={`${signed(totalDiff)} lb`}
          sub={`${totalPct >= 0 ? "+" : ""}${totalPct.toFixed(0)}% since ${fmtShortDate(first.date)}`}
          tone={totalDiff > 0 ? "up" : totalDiff < 0 ? "down" : "flat"}
        />
        <Stat
          label="vs last time"
          value={prev ? `${signed(lastDiff)} lb` : "—"}
          sub={prev ? fmtShortDate(prev.date) : "first session"}
          tone={lastDiff > 0 ? "up" : lastDiff < 0 ? "down" : "flat"}
        />
      </div>

      {/* Chart */}
      <div ref={wrapRef} className="relative w-full select-none" onMouseLeave={() => setActive(null)}>
        <svg width={width} height={height} className="block">
          <defs>
            <linearGradient id="wpc-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F97316" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
            </linearGradient>
          </defs>

          {geom.ticks.map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={width - pad.right} y1={geom.y(t)} y2={geom.y(t)} stroke="#232936" strokeDasharray="3 4" />
              <text x={pad.left - 6} y={geom.y(t) + 3} textAnchor="end" fontSize="10" fill="#6B7280">
                {Math.round(t)}
              </text>
            </g>
          ))}

          {best > 0 && (
            <g>
              <line x1={pad.left} x2={width - pad.right} y1={geom.y(best)} y2={geom.y(best)} stroke="#FACC15" strokeOpacity="0.35" strokeDasharray="2 3" />
              <text x={width - pad.right} y={geom.y(best) - 5} textAnchor="end" fontSize="9" fill="#FACC15" fillOpacity="0.8">
                best {fmtWeight(best)}
              </text>
            </g>
          )}

          <path d={geom.area} fill="url(#wpc-fill)" />
          <path d={geom.line} fill="none" stroke="#F97316" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

          {data.map((p, i) => {
            const isUp = i > 0 && p.weight > data[i - 1].weight;
            const isDown = i > 0 && p.weight < data[i - 1].weight;
            return (
              <circle
                key={i}
                cx={geom.x(i)}
                cy={geom.y(p.weight)}
                r={active === i ? 6 : data.length > 30 ? 2.5 : 3.5}
                fill={isUp ? "#34D399" : isDown ? "#F87171" : "#F97316"}
                stroke="#12151D"
                strokeWidth="1.5"
              />
            );
          })}

          {labelIdx.map((i) => (
            <text
              key={i}
              x={geom.x(i)}
              y={height - 8}
              textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}
              fontSize="10"
              fill="#6B7280"
            >
              {fmtShortDate(data[i].date)}
            </text>
          ))}

          {/* Touch / hover targets */}
          {data.map((_, i) => {
            const left = i === 0 ? pad.left : (geom.x(i - 1) + geom.x(i)) / 2;
            const right = i === data.length - 1 ? width - pad.right : (geom.x(i) + geom.x(i + 1)) / 2;
            return (
              <rect
                key={`hit-${i}`}
                x={left}
                y={0}
                width={Math.max(right - left, 1)}
                height={height}
                fill="transparent"
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive(i)}
              />
            );
          })}
        </svg>

        {sel && active !== null && (
          <div
            className="pointer-events-none absolute -top-1 px-2.5 py-1.5 rounded-xl bg-[#1B2030] border border-white/10 shadow-xl text-[11px] whitespace-nowrap"
            style={{
              left: Math.min(Math.max(geom.x(active) - 70, 0), Math.max(width - 140, 0)),
            }}
          >
            <span className="font-black text-white">{fmtWeight(sel.weight)} lb</span>
            <span className="text-gray-400"> × {sel.reps.join("-") || "—"}</span>
            <span className="block text-[10px] text-gray-500">{fmtShortDate(sel.date)}</span>
          </div>
        )}
      </div>

      <p className="text-[11px] text-gray-500 leading-relaxed">
        Each dot is the heaviest working set of a session (warm-ups excluded).
        <span className="text-emerald-400"> Green</span> = more weight than the session before,
        <span className="text-rose-400"> red</span> = less.
      </p>
    </div>
  );
}

function signed(diff: number): string {
  const abs = Math.abs(Math.round(diff * 10) / 10);
  const n = Number.isInteger(abs) ? String(abs) : abs.toFixed(1);
  return `${diff > 0 ? "+" : diff < 0 ? "−" : "±"}${n}`;
}

function niceStep(raw: number): number {
  if (raw <= 0) return 5;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / pow;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return nice * pow;
}

function Stat({
  label,
  value,
  sub,
  tone = "flat",
}: {
  label: string;
  value: string;
  sub: string;
  tone?: "up" | "down" | "flat";
}) {
  const color = tone === "up" ? "text-emerald-400" : tone === "down" ? "text-rose-400" : "text-white";
  const Icon = tone === "up" ? TrendingUp : tone === "down" ? TrendingDown : Minus;
  return (
    <div className="bg-[#0A0C10] rounded-2xl border border-white/5 p-2.5 sm:p-3 min-w-0">
      <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500 block truncate">{label}</span>
      <span className={`flex items-center gap-1 text-base sm:text-xl font-black ${color} truncate`}>
        {label !== "Now" && <Icon className="w-3.5 h-3.5 shrink-0" />}
        {value}
      </span>
      <span className="text-[10px] text-gray-500 block truncate">{sub}</span>
    </div>
  );
}
