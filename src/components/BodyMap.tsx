"use client";

/**
 * Body map (front / back)
 * -----------------------
 * Each region is drawn on the viewer's left half and mirrored for the other side.
 * Front view: the viewer's left is the person's RIGHT; back view: the person's LEFT.
 * Midline regions (neck, abs, spine) are one shape across the middle.
 * Shapes are smooth curves through a few points (Catmull-Rom), viewBox 220 x 480.
 */

import { cx } from "@/components/ui";
import type { InjuryView } from "@/lib/api";

type Pt = [number, number];
type Side = "left" | "right" | null;

const W = 220;

const OUTLINE: Pt[] = [
  [110, 56], [101, 58], [99, 72], [88, 78], [70, 82], [58, 88], [51, 100], [47, 122], [44, 148], [42, 172],
  [40, 188], [37, 212], [34, 238], [32, 256], [28, 268], [27, 283], [32, 293], [39, 291], [41, 277], [44, 262],
  [47, 240], [51, 214], [54, 192], [57, 170], [61, 148], [66, 136], [72, 130], [75, 160], [78, 196], [76, 226],
  [73, 252], [73, 282], [75, 322], [78, 356], [79, 382], [81, 412], [84, 440], [85, 455], [79, 465], [83, 473],
  [102, 473], [104, 462], [100, 452], [101, 420], [102, 388], [104, 352], [106, 312], [108, 282], [110, 274],
];

export const REGION_SHAPES: Record<InjuryView, Record<string, Pt[]>> = {
  front: {
    neck: [[110, 61], [101, 62], [99, 78], [110, 81]],
    shoulder: [[53, 98], [66, 86], [84, 85], [91, 91], [84, 108], [73, 124], [58, 122], [51, 110]],
    chest: [[93, 92], [108, 91], [108, 134], [97, 140], [83, 134], [77, 126], [85, 110]],
    biceps: [[55, 124], [68, 131], [64, 152], [60, 190], [45, 188], [47, 150]],
    forearm: [[44, 193], [58, 195], [53, 216], [47, 250], [44, 264], [41, 280], [38, 292], [30, 292], [26, 280], [30, 262], [34, 250], [38, 216]],
    abs: [[110, 143], [99, 143], [97, 222], [110, 233]],
    obliques: [[81, 138], [96, 142], [95, 222], [85, 226], [79, 196], [77, 160]],
    hip_front: [[79, 230], [95, 231], [105, 248], [104, 262], [92, 258], [77, 251]],
    quad: [[76, 258], [92, 263], [106, 268], [106, 292], [103, 322], [98, 356], [83, 358], [77, 322]],
    knee: [[80, 361], [100, 361], [101, 390], [81, 390]],
    shin: [[83, 393], [100, 393], [99, 420], [96, 446], [88, 446], [84, 420]],
    ankle_foot: [[86, 449], [98, 449], [102, 462], [101, 470], [84, 470], [81, 464]],
  },
  back: {
    neck_back: [[110, 60], [101, 61], [100, 75], [110, 77]],
    traps: [[110, 79], [100, 77], [76, 86], [98, 98], [110, 106]],
    shoulder_back: [[53, 98], [70, 86], [88, 94], [82, 114], [62, 122], [51, 110]],
    upper_back: [[110, 108], [100, 104], [100, 148], [110, 156]],
    lats: [[84, 114], [97, 106], [97, 152], [92, 190], [82, 172], [77, 140]],
    lower_back: [[110, 194], [93, 194], [88, 232], [110, 241]],
    triceps: [[55, 124], [68, 131], [64, 152], [59, 182], [46, 180], [47, 150]],
    forearm_back: [[44, 188], [57, 191], [53, 214], [46, 254], [34, 252], [38, 214]],
    glutes: [[79, 238], [108, 246], [109, 286], [94, 296], [77, 286], [74, 260]],
    hamstring: [[77, 292], [95, 300], [106, 300], [103, 330], [99, 356], [83, 358], [77, 324]],
    knee_back: [[80, 361], [100, 361], [101, 384], [81, 384]],
    calf: [[82, 388], [101, 388], [100, 420], [97, 452], [101, 470], [84, 470], [86, 452], [83, 420]],
  },
};

/**
 * Parts of the regions that have several (zone keys from the backend), drawn on the viewer's left half
 * like REGION_SHAPES. Shown big in the zoomed picker and as faint division lines on the main map.
 */
export const PART_SHAPES: Record<string, Pt[]> = {
  // front
  ac_joint: [[56, 95], [64, 87], [84, 85], [88, 89], [70, 95]],
  shoulder_front: [[71, 97], [90, 92], [84, 108], [73, 124], [70, 108]],
  shoulder_side: [[53, 100], [69, 97], [69, 108], [73, 124], [58, 122], [51, 110]],
  chest: [[93, 92], [108, 91], [108, 134], [97, 140], [85, 134], [89, 121], [86, 106]],
  pec_tendon: [[84, 104], [87, 121], [83, 133], [77, 126], [78, 112]],
  biceps_proximal: [[55, 124], [68, 131], [66, 142], [50, 142]],
  biceps_belly: [[50, 144], [66, 144], [63, 161], [48, 161]],
  biceps_distal: [[48, 163], [63, 163], [61, 176], [46, 176]],
  elbow_crease: [[46, 178], [61, 178], [60, 190], [45, 188]],
  forearm_front: [[44, 193], [58, 195], [53, 216], [50, 237], [37, 236], [38, 216]],
  wrist: [[37, 239], [50, 239], [47, 252], [34, 250]],
  hand: [[34, 253], [47, 254], [44, 264], [41, 280], [38, 292], [30, 292], [26, 280], [30, 262]],
  hip_flexor: [[79, 230], [95, 231], [99, 241], [91, 252], [77, 251]],
  groin: [[100, 242], [105, 248], [104, 262], [92, 257]],
  quad_upper: [[76, 258], [92, 263], [106, 268], [106, 292], [77, 292]],
  quad_belly: [[77, 294], [106, 294], [104, 312], [102, 330], [78, 330]],
  quad_lower: [[78, 332], [102, 332], [98, 356], [83, 358]],
  knee_outer: [[80, 361], [85, 361], [85, 390], [81, 390]],
  knee_front: [[86, 361], [95, 361], [95, 377], [86, 377]],
  patellar_tendon: [[86, 379], [95, 379], [95, 390], [86, 390]],
  knee_inner: [[96, 361], [100, 361], [101, 390], [96, 390]],
  shin: [[83, 393], [93, 393], [92, 446], [88, 446], [84, 420]],
  shin_inner: [[94, 393], [100, 393], [99, 420], [96, 446], [93, 446]],
  ankle_outer: [[84, 449], [88, 449], [88, 459], [82, 459]],
  ankle: [[89, 449], [95, 449], [95, 459], [89, 459]],
  ankle_inner: [[96, 449], [99, 449], [100, 459], [96, 459]],
  foot: [[84, 461], [100, 461], [102, 463], [101, 470], [84, 470], [81, 465]],
  // back
  triceps_belly: [[55, 124], [68, 131], [64, 152], [62, 166], [48, 165], [47, 150]],
  elbow_back: [[48, 167], [62, 168], [59, 182], [46, 180]],
  elbow_outer: [[44, 188], [50, 189], [49, 212], [39, 211]],
  elbow_inner: [[51, 189], [57, 191], [54, 212], [50, 212]],
  forearm_back: [[39, 214], [54, 214], [51, 230], [46, 254], [34, 252], [37, 230]],
  glute_med: [[79, 238], [86, 241], [85, 262], [85, 289], [77, 286], [74, 260]],
  piriformis: [[87, 242], [97, 244], [97, 272], [87, 272]],
  si_joint: [[98, 244], [108, 246], [108, 272], [98, 272]],
  glute: [[86, 274], [108, 274], [109, 286], [94, 296], [86, 290]],
  hamstring_upper: [[77, 292], [95, 300], [106, 300], [105, 316], [77, 316]],
  hamstring_belly: [[77, 318], [105, 318], [103, 330], [101, 340], [79, 340]],
  hamstring_lower: [[79, 342], [101, 342], [99, 356], [83, 358]],
  calf: [[82, 388], [101, 388], [100, 420], [98, 436], [85, 436], [83, 420]],
  achilles: [[85, 438], [98, 438], [97, 452], [86, 452]],
  heel: [[86, 454], [97, 454], [98, 462], [85, 462]],
  plantar: [[85, 464], [98, 464], [101, 470], [84, 470]],
};

/** Regions drawn as one shape across the midline (no left/right). */
export const MIDLINE_REGIONS = new Set(["neck", "neck_back", "abs", "upper_back", "lower_back"]);

export const REGION_LABELS: Record<string, string> = {
  neck: "Neck", neck_back: "Back of the neck", shoulder: "Shoulder", chest: "Chest", biceps: "Biceps / elbow crease",
  forearm: "Forearm / wrist / hand", abs: "Abs",
  obliques: "Obliques", hip_front: "Hip / groin", quad: "Quadriceps", knee: "Knee", shin: "Shin",
  ankle_foot: "Ankle / foot", traps: "Traps", shoulder_back: "Back of the shoulder", upper_back: "Upper back",
  lats: "Lats", lower_back: "Lower back", triceps: "Triceps / back of elbow", forearm_back: "Elbow / outer forearm",
  glutes: "Glutes / side of hip", hamstring: "Hamstring", knee_back: "Back of the knee", calf: "Calf / Achilles / heel",
};

const mirror = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [W - x, y] as Pt);

function smooth(pts: Pt[]): string {
  const n = pts.length;
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return d + " Z";
}

const BODY = smooth([...OUTLINE, ...mirror(OUTLINE).reverse().slice(1, -1)]);

/** Which side of the PERSON a drawn half is. */
function sideOf(view: InjuryView, mirrored: boolean): "left" | "right" {
  if (view === "front") return mirrored ? "left" : "right";
  return mirrored ? "right" : "left";
}

export type MarkTone = "rose" | "amber" | "emerald" | "orange";
const MARK: Record<MarkTone, string> = {
  rose: "fill-rose-500/80 stroke-rose-300",
  amber: "fill-amber-500/75 stroke-amber-200",
  emerald: "fill-emerald-500/60 stroke-emerald-200",
  orange: "fill-orange-500/90 stroke-orange-200",
};

export function markKey(region: string, side: Side) {
  return `${region}:${side ?? "mid"}`;
}

export function BodyMap({
  view,
  marks = {},
  selected,
  onSelect,
  disabled,
}: {
  view: InjuryView;
  /** markKey(region, side) -> tone */
  marks?: Record<string, MarkTone>;
  selected?: string | null;
  onSelect?: (region: string, side: Side) => void;
  disabled?: boolean;
}) {
  const shapes = REGION_SHAPES[view];
  const parts: Array<{ region: string; side: Side; d: string }> = [];
  for (const [region, pts] of Object.entries(shapes)) {
    if (MIDLINE_REGIONS.has(region)) {
      parts.push({ region, side: null, d: smooth([...pts, ...mirror(pts).reverse().slice(1, -1)]) });
    } else {
      parts.push({ region, side: sideOf(view, false), d: smooth(pts) });
      parts.push({ region, side: sideOf(view, true), d: smooth(mirror(pts)) });
    }
  }
  const leftLabelX = view === "front" ? 196 : 24;
  const rightLabelX = view === "front" ? 24 : 196;

  return (
    <svg viewBox={`0 0 ${W} 480`} className="mx-auto h-auto w-full max-w-[300px] select-none" role="img"
         aria-label={`Body map, ${view} view`}>
      <path d={BODY} className="fill-surface-2 stroke-white/10" strokeWidth={1} />
      <ellipse cx={110} cy={34} rx={18} ry={22} className="fill-surface-2 stroke-white/10" />
      {view === "back" && <path d="M110,108 L110,240" className="stroke-white/10" strokeWidth={0.8} />}
      {parts.map(({ region, side, d }) => {
        const key = markKey(region, side);
        const tone = marks[key];
        const isSel = selected === key;
        return (
          <path
            key={key}
            d={d}
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-label={`${REGION_LABELS[region] ?? region}${side ? ` (${side})` : ""}`}
            onClick={() => !disabled && onSelect?.(region, side)}
            onKeyDown={(e) => {
              if (!disabled && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                onSelect?.(region, side);
              }
            }}
            strokeWidth={isSel ? 1.6 : 0.8}
            className={cx(
              "outline-none transition-colors duration-150",
              !disabled && "cursor-pointer",
              isSel ? MARK.orange : tone ? MARK[tone] : "fill-[#2a3142] stroke-[#3a4359]",
              !disabled && !isSel && !tone && "hover:fill-[#38415a] focus-visible:fill-[#38415a]"
            )}
          />
        );
      })}
      <g className="pointer-events-none fill-none stroke-black/35" strokeWidth={0.6}>
        {Object.entries(PART_SHAPES)
          .filter(([zone]) => PART_VIEW[zone] === view)
          .flatMap(([zone, pts]) => [
            <path key={`${zone}-a`} d={smooth(pts)} />,
            <path key={`${zone}-b`} d={smooth(mirror(pts))} />,
          ])}
      </g>
      {view === "front" && (
        <g className="pointer-events-none stroke-white/10" strokeWidth={0.8} fill="none">
          {[166, 189, 211].map((y) => (
            <path key={y} d={`M98,${y} Q110,${y + 3} 122,${y}`} />
          ))}
          <path d="M110,146 L110,228" />
        </g>
      )}
      <text x={leftLabelX} y={70} textAnchor="middle" className="fill-gray-500 text-[9px] font-semibold">L</text>
      <text x={rightLabelX} y={70} textAnchor="middle" className="fill-gray-500 text-[9px] font-semibold">R</text>
    </svg>
  );
}

const BACK_PARTS = new Set([
  "triceps_belly", "elbow_back", "elbow_outer", "elbow_inner", "forearm_back", "glute_med", "glute", "si_joint", "piriformis", "plantar",
  "hamstring_upper", "hamstring_belly", "hamstring_lower", "calf", "achilles", "heel",
]);
const PART_VIEW: Record<string, InjuryView> = Object.fromEntries(
  Object.keys(PART_SHAPES).map((k) => [k, BACK_PARTS.has(k) ? "back" : "front"])
);

function centroid(pts: Pt[]): Pt {
  const x = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const y = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return [x, y];
}

/**
 * Zoomed picture of one region with its parts numbered, to pick exactly where it hurts.
 * `parts` keeps the order of the list under it (1, 2, 3...).
 */
export function RegionZoom({
  view,
  side,
  parts,
  selected,
  onPick,
}: {
  view: InjuryView;
  side: Side;
  parts: Array<{ key: string; label: string }>;
  selected?: string | null;
  onPick: (zone: string) => void;
}) {
  // the drawn half is the person's right on the front view and the left on the back view
  const mirrored = side !== null && side !== sideOf(view, false);
  const shapes = parts
    .filter((p) => PART_SHAPES[p.key])
    .map((p, i) => ({ ...p, n: i + 1, pts: mirrored ? mirror(PART_SHAPES[p.key]) : PART_SHAPES[p.key] }));
  if (!shapes.length) return null;
  const xs = shapes.flatMap((s) => s.pts.map((p) => p[0]));
  const ys = shapes.flatMap((s) => s.pts.map((p) => p[1]));
  const pad = 14;
  let x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  // keep a pleasant, not too thin frame
  const minW = (y1 - y0) * 0.75;
  if (x1 - x0 < minW) {
    const c = (x0 + x1) / 2;
    x0 = c - minW / 2;
    x1 = c + minW / 2;
  }
  const scale = Math.max(x1 - x0, y1 - y0) / 120;

  return (
    <svg viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} className="mx-auto h-56 w-full max-w-[320px] select-none" role="group"
         aria-label="Pick the exact spot">
      <path d={BODY} className="fill-surface-2 stroke-white/10" strokeWidth={0.6 * scale} />
      {Object.entries(REGION_SHAPES[view]).map(([region, pts]) =>
        MIDLINE_REGIONS.has(region) ? (
          <path key={region} d={smooth([...pts, ...mirror(pts).reverse().slice(1, -1)])} className="fill-[#232a39]" />
        ) : (
          [<path key={`${region}-a`} d={smooth(pts)} className="fill-[#232a39]" />,
           <path key={`${region}-b`} d={smooth(mirror(pts))} className="fill-[#232a39]" />]
        )
      )}
      {shapes.map((s) => {
        const isSel = selected === s.key;
        const [cx_, cy_] = centroid(s.pts);
        return (
          <g key={s.key} role="button" tabIndex={0} aria-label={`${s.n}. ${s.label}`} className="cursor-pointer outline-none"
             onClick={() => onPick(s.key)}
             onKeyDown={(e) => {
               if (e.key === "Enter" || e.key === " ") {
                 e.preventDefault();
                 onPick(s.key);
               }
             }}>
            <path d={smooth(s.pts)} strokeWidth={0.8 * scale}
                  className={cx("transition-colors", isSel ? "fill-orange-500/90 stroke-orange-200" : "fill-rose-500/35 stroke-rose-300/80 hover:fill-rose-500/55")} />
            <circle cx={cx_} cy={cy_} r={4.2 * scale} className="pointer-events-none fill-black/60" />
            <text x={cx_} y={cy_} dy={1.6 * scale} textAnchor="middle" className="pointer-events-none fill-white font-bold"
                  style={{ fontSize: 5 * scale }}>
              {s.n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
