import type { ReactNode } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";

/** Joins class names, skipping falsy values. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/* ------------------------------------------------------------------ */
/* Page header: one consistent title block for every screen            */
/* ------------------------------------------------------------------ */
export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  icon,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="eyebrow mb-1.5 flex items-center gap-1.5">
            {icon}
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-gray-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Card + header used by Settings-style panels                         */
/* ------------------------------------------------------------------ */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("card space-y-4 p-5 sm:p-6", className)}>{children}</section>;
}

export function CardHeader({
  title,
  subtitle,
  icon,
  tone = "neutral",
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border", TONE[tone])}>{icon}</span>
        )}
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-white sm:text-lg">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs leading-relaxed text-gray-400 sm:text-sm">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Section title with an optional action on the right                  */
/* ------------------------------------------------------------------ */
export function SectionHeader({
  title,
  hint,
  action,
  icon,
}: {
  title: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="section-title flex items-center gap-2">
          {icon}
          {title}
        </h2>
        {hint && <p className="mt-0.5 text-xs text-gray-400">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Badge / pill                                                        */
/* ------------------------------------------------------------------ */
export type Tone = "neutral" | "orange" | "sky" | "emerald" | "amber" | "rose" | "violet";

const TONE: Record<Tone, string> = {
  neutral: "border-line-strong bg-white/[0.05] text-gray-300",
  orange: "border-orange-400/30 bg-orange-500/10 text-orange-300",
  sky: "border-sky-400/30 bg-sky-500/10 text-sky-300",
  emerald: "border-emerald-400/30 bg-emerald-500/10 text-emerald-300",
  amber: "border-amber-400/30 bg-amber-500/10 text-amber-300",
  rose: "border-rose-400/30 bg-rose-500/10 text-rose-300",
  violet: "border-violet-400/30 bg-violet-500/10 text-violet-300",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold",
        TONE[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Stat tile                                                           */
/* ------------------------------------------------------------------ */
const STAT_ACCENT: Record<Tone, string> = {
  neutral: "text-gray-400",
  orange: "text-orange-400",
  sky: "text-sky-400",
  emerald: "text-emerald-400",
  amber: "text-amber-400",
  rose: "text-rose-400",
  violet: "text-violet-400",
};

export function StatCard({
  label,
  value,
  unit,
  hint,
  icon,
  tone = "neutral",
  onClick,
  active,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
  onClick?: () => void;
  active?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-gray-400">{label}</span>
        {icon && <span className={cx("shrink-0", STAT_ACCENT[tone])}>{icon}</span>}
      </div>
      <div className="mt-2">
        <span className="tabular text-2xl font-semibold tracking-tight text-white">{value}</span>
        {unit && <span className="ml-1 text-sm font-medium text-gray-400">{unit}</span>}
      </div>
      {hint && <p className="mt-0.5 truncate text-xs text-gray-400">{hint}</p>}
    </>
  );
  const cls = cx(
    "card block w-full p-4 text-left",
    onClick && "transition-colors hover:border-line-strong hover:bg-surface-2",
    active && "border-violet-400/40"
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/* ------------------------------------------------------------------ */
/* Segmented control (view toggles, filters)                           */
/* ------------------------------------------------------------------ */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: ReactNode; title?: string }>;
  label?: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.title}
          data-active={o.value === value}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className="segmented-item"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* States                                                              */
/* ------------------------------------------------------------------ */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("shimmer rounded-xl", className)} />;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card mx-auto flex max-w-xl flex-col items-center gap-3 p-8 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-500/10 text-rose-300">
        <AlertTriangle className="h-5 w-5" />
      </span>
      <p className="text-sm text-gray-300">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary btn-sm">
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children, icon }: { title: string; children?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 p-8 text-center">
      {icon && <span className="text-gray-500">{icon}</span>}
      <p className="text-sm font-semibold text-white">{title}</p>
      {children && <p className="max-w-md text-sm text-gray-400">{children}</p>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cx("h-4 w-4 animate-spin", className)} />;
}

/** Inline notice: info / success / warning / danger. */
export function Notice({ tone = "neutral", icon, children }: { tone?: Tone; icon?: ReactNode; children: ReactNode }) {
  return (
    <div className={cx("flex items-start gap-3 rounded-xl border px-4 py-3 text-sm", TONE[tone])}>
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0 flex-1 text-gray-100">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Progress ring                                                       */
/* ------------------------------------------------------------------ */
const RING: Partial<Record<Tone, string>> = { orange: "#fb923c", sky: "#38bdf8", emerald: "#34d399", rose: "#fb7185", violet: "#a78bfa", amber: "#fbbf24" };

export function Ring({ value, total, tone = "orange", size = 84, children, label }: { value: number; total: number; tone?: Tone; size?: number; children?: ReactNode; label: string }) {
  const width = 7;
  const r = (size - width) / 2;
  const length = 2 * Math.PI * r;
  const share = total > 0 ? Math.min(1, value / total) : 0;
  const color = RING[tone] ?? "#9ca3af";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={width} />
        {share > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={width}
            strokeLinecap="round"
            strokeDasharray={`${length * share} ${length}`}
            style={{ filter: `drop-shadow(0 0 5px ${color}66)`, transition: "stroke-dasharray 0.6s ease" }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
