import { getOwnerToken } from "./owner";
export const BACKEND_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api").replace(/\/api\/?$/, "");
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

/**
 * fetch + the owner's key on requests that change data (the backend rejects them without it).
 * GETs go without it so they stay simple (no CORS preflight).
 */
async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method || "GET").toUpperCase();
  const headers = new Headers(init.headers || {});
  if (method !== "GET") {
    const token = getOwnerToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401 && method !== "GET") {
    throw new Error("Read-only: only the owner's linked devices can make changes.");
  }
  return res;
}

/** Images served by the backend (e.g. /api/exercises/12/media) need the backend host in front. */
export function assetUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (url.startsWith("/api/")) return `${BACKEND_URL}${url}`;
  return url;
}


export type ActivityKind = "RUNNING" | "STRENGTH_TRAINING" | "OTHER" | "MANUAL";

export interface SystemStatus {
  has_tokens: boolean;
  mock_mode: boolean;
  total_activities_stored: number;
  last_sync: {
    start: string | null;
    status: string;
    new_activities: number;
    message: string | null;
  } | null;
}

export interface PlannedRunChip {
  title: string | null;
  kind: string;
  label: string;
  emoji: string;
  distance_km: number | null;
  estimated_minutes: number | null;
  sent: boolean;
}

export interface WeekCalendarDay {
  planned_run?: PlannedRunChip | null;
  date: string;
  day_name: string;
  day_number: number;
  is_today: boolean;
  activities: {
    id: number;
    garmin_activity_id: number;
    name: string;
    type: ActivityKind;
    split?: string | null;
    start_time: string;
    duration_minutes: number;
    calories: number | null;
    average_hr: number | null;
    details: any;
  }[];
}

export interface WeekCalendarResponse {
  week_label: string;
  week_start: string;
  week_end: string;
  prev_week_date: string;
  next_week_date: string;
  is_current_week: boolean;
  summary: {
    total_workouts: number;
    manual_sessions?: number;
    running_workouts: number;
    running_km: number;
    gym_workouts: number;
    gym_days?: number;
    gym_volume_kg: number;
    gym_volume_lb?: number;
    total_hours: number;
    total_minutes?: number;
    total_calories: number;
  };
  days: WeekCalendarDay[];
}

export interface MonthCalendarDay {
  planned_run?: PlannedRunChip | null;
  date: string;
  day_number: number;
  day_name: string;
  is_current_month: boolean;
  is_today: boolean;
  activities: {
    id: number;
    garmin_activity_id: number;
    name: string;
    type: ActivityKind;
    split?: string | null;
    start_time: string;
    duration_minutes: number;
    calories: number | null;
    average_hr: number | null;
    details: any;
  }[];
}

export interface MonthCalendarResponse {
  month_label: string;
  year: number;
  month: number;
  first_day: string;
  last_day: string;
  prev_month_date: string;
  next_month_date: string;
  is_current_month: boolean;
  summary: {
    total_workouts: number;
    manual_sessions?: number;
    running_workouts: number;
    running_km: number;
    gym_workouts: number;
    gym_days: number;
    gym_volume_kg: number;
    gym_volume_lb?: number;
    total_hours: number;
    total_minutes?: number;
    total_calories: number;
  };
  weeks: MonthCalendarDay[][];
}

export interface RunningSplitData {
  lap_index: number;
  distance_m?: number;
  distance_km: number;
  duration_seconds: number;
  duration_formatted: string;
  pace_sec_km: number;
  pace_formatted: string;
  average_hr: number | null;
  max_hr: number | null;
  calories: number | null;
  elevation_gain: number | null;
}

export interface StrengthSetData {
  id?: number;
  set_order: number;
  set_type: "ACTIVE" | "REST" | "WARMUP";
  is_warmup?: boolean;
  set_type_source?: "AUTO" | "USER" | "GARMIN" | null;
  reps: number | null;
  weight_kg: number | null;
  weight_lb?: number | null;
  duration_seconds: number | null;
  duration_minutes?: number | null;
  rest_seconds: number | null;
  rest_minutes?: number | null;
}

export interface StrengthExerciseData {
  exercise_instance_id: number;
  exercise_id: number;
  exercise_name: string;
  muscle_group: string;
  order: number;
  best_weight_kg: number;
  best_weight_lb?: number;
  max_reps: number;
  total_active_sets: number;
  total_volume_kg: number;
  total_volume_lb?: number;
  image_url?: string | null;
  sets: StrengthSetData[];
  progression: {
    has_previous: boolean;
    status: string;
    badge_text: string;
    is_pr: boolean;
    current: {
      weight_kg: number;
      weight_lb?: number;
      max_reps: number;
      sets_count: number;
      volume_kg: number;
      volume_lb?: number;
      estimated_1rm: number;
    };
    previous?: {
      weight_kg: number;
      weight_lb?: number;
      max_reps: number;
      sets_count: number;
      volume_kg: number;
      volume_lb?: number;
      estimated_1rm: number;
    };
    deltas?: {
      weight_diff_kg: number;
      weight_diff_lb?: number;
      reps_diff: number;
      volume_diff_kg: number;
      volume_diff_lb?: number;
      estimated_1rm_diff: number;
    };
  };
}

export interface GymImpact {
  level: "fresh" | "caution" | "fatigued" | "heavy";
  label: string;
  advice: string;
  notes: string[];
}

export interface RunEffort {
  activity_id: number;
  date: string;
  type: "easy" | "intervals" | "tempo" | "long" | "race";
  type_label: string;
  effort: "easy" | "moderate" | "hard";
  effort_label: string;
  verdict: string;
  reasons: string[];
  data_source?: "garmin" | "history" | "basic";
  gym_impact?: GymImpact;
  performance?: { level: "above" | "usual" | "below"; label: string; notes: string[] } | null;
}

export interface RecentRunEffort extends RunEffort {
  name: string;
  distance_km: number | null;
}

export async function fetchRecentRunEffort(limit = 6): Promise<{ runs: RecentRunEffort[]; latest_gym_impact: GymImpact | null }> {
  const res = await apiFetch(`${API_BASE}/running/recent-effort?limit=${limit}`, { cache: "no-store" });
  return jsonOrThrow(res, "Failed to load run analysis");
}

export interface ActivityDetailResponse {
  effort?: RunEffort | null;
  id: number;
  garmin_activity_id: number;
  name: string;
  original_name?: string | null;
  split?: string | null;
  split_emoji?: string | null;
  type: "RUNNING" | "STRENGTH_TRAINING" | "OTHER";
  raw_type_key: string;
  start_time_local: string;
  duration_seconds: number;
  duration_formatted: string;
  calories: number | null;
  average_hr: number | null;
  max_hr: number | null;
  running?: {
    distance_km: number;
    average_speed_mps: number;
    average_pace: string;
    elevation_gain: number | null;
    elevation_loss: number | null;
    avg_cadence: number | null;
    avg_stride_length: number | null;
    splits: RunningSplitData[];
  };
  strength?: {
    total_volume_kg: number;
    total_volume_lb?: number;
    total_sets: number;
    exercise_count: number;
    active_duration_minutes: number;
    rest_duration_minutes: number;
    exercises: StrengthExerciseData[];
  };
}

export interface ExerciseListItem {
  id: number;
  name: string;
  display_name: string;
  muscle_group: string;
  notes: string | null;
  image_url: string | null;
  sessions_count: number;
}

export interface RecommendationItem {
  action?: "INCREASE_WEIGHT" | "ADD_REPS" | "HOLD" | "RETRY_WEIGHT";
  headline?: string;
  exercise_id: number;
  exercise_name: string;
  raw_name: string;
  muscle_group: string;
  latest_performance: {
    weight_kg: number;
    weight_lb?: number;
    reps: number;
    sets: number;
    volume_kg: number;
    volume_lb?: number;
  };
  suggested_weight: number;
  suggested_sets: number;
  suggested_reps: string;
  confidence: number;
  reasons: string[];
}

export interface ExerciseSetDetail {
  set_num: number;
  reps: number;
  weight_lb: number;
  is_drop: boolean;
}

export interface ExerciseHistoryWeek {
  week_start: string;
  week_end: string;
  week_label: string;
  session_date?: string | null;
  warmup_sets?: number;
  status: "TRAINED" | "NOT_TRAINED";
  weight_lb?: number | null;
  weight_kg?: number | null;
  best_weight_kg: number | null;
  best_weight_lb?: number | null;
  reps_breakdown?: string | null;
  weight_dropped?: boolean;
  weight_drop_note?: string | null;
  sets_detail?: ExerciseSetDetail[];
  reps: number | null;
  sets: number | null;
  volume_kg: number | null;
  volume_lb?: number | null;
  estimated_1rm: number | null;
  sessions_in_week: number;
}

export interface ExerciseHistoryResponse {
  media?: ExerciseMediaInfo | null;
  exercise_id: number;
  exercise_name: string;
  muscle_group: string;
  notes: string | null;
  image_url: string | null;
  all_time_pr_weight_kg: number;
  all_time_pr_weight_lb?: number;
  all_time_pr_reps: number;
  total_weeks_analyzed: number;
  trained_weeks_count: number;
  skipped_weeks_count: number;
  weeks: ExerciseHistoryWeek[];
  recommendation: RecommendationItem | null;
}

export async function fetchSystemStatus(): Promise<SystemStatus> {
  const res = await apiFetch(`${API_BASE}/status`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch system status");
  return res.json();
}

export async function fetchWeekCalendar(dateStr?: string, activityType?: string): Promise<WeekCalendarResponse> {
  const params = new URLSearchParams();
  if (dateStr) params.append("date", dateStr);
  if (activityType && activityType !== "all") params.append("activity_type", activityType);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await apiFetch(`${API_BASE}/calendar/week${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch week calendar");
  const data = await res.json();
  if (!data || !Array.isArray(data.days)) {
    throw new Error("Invalid response format from week calendar API");
  }
  return data;
}

export async function fetchMonthCalendar(dateStr?: string, activityType?: string): Promise<MonthCalendarResponse> {
  const params = new URLSearchParams();
  if (dateStr) params.append("date", dateStr);
  if (activityType && activityType !== "all") params.append("activity_type", activityType);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await apiFetch(`${API_BASE}/calendar/month${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch month calendar");
  const data = await res.json();
  if (!data || !Array.isArray(data.weeks)) {
    throw new Error("Invalid response format from month calendar API");
  }
  return data;
}

export async function fetchActivityDetail(id: number | string): Promise<ActivityDetailResponse> {
  const res = await apiFetch(`${API_BASE}/activities/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch activity detail");
  return res.json();
}

export async function fetchExercises(muscleGroup?: string, search?: string): Promise<ExerciseListItem[]> {
  const params = new URLSearchParams();
  if (muscleGroup && muscleGroup !== "Todos" && muscleGroup !== "All") {
    params.append("muscle_group", muscleGroup);
  }
  if (search) params.append("search", search);
  const res = await apiFetch(`${API_BASE}/exercises?${params.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch exercises");
  return res.json();
}

export async function updateExerciseMetadata(
  exerciseId: number,
  muscleGroup: string,
  notes?: string,
  imageUrl?: string | null
): Promise<any> {
  const res = await apiFetch(`${API_BASE}/exercises/${exerciseId}/metadata`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ muscle_group: muscleGroup, notes, image_url: imageUrl }),
  });
  if (!res.ok) throw new Error("Failed to update exercise metadata");
  return res.json();
}

export async function fetchExerciseHistory(exerciseId: number | string): Promise<ExerciseHistoryResponse> {
  const res = await apiFetch(`${API_BASE}/exercises/${exerciseId}/history`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch exercise history");
  return res.json();
}

export async function fetchNextWeekRecommendations(): Promise<RecommendationItem[]> {
  const res = await apiFetch(`${API_BASE}/recommendations/next-week`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch recommendations");
  return res.json();
}

export async function triggerGarminSync(startDate?: string): Promise<any> {
  const res = await apiFetch(`${API_BASE}/sync`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ start_date: startDate }),
  });
  if (!res.ok) throw new Error("Sync failed");
  return res.json();
}

export interface RunLogItem {
  id: number;
  garmin_activity_id: number;
  name: string;
  date: string;
  date_formatted: string;
  time: string;
  distance_km: number;
  distance_bracket?: string;
  duration_seconds: number;
  duration_formatted: string;
  pace_sec_km: number;
  pace_formatted: string;
  average_hr: number | null;
  max_hr: number | null;
  cadence: number | null;
  elevation_gain_m: number | null;
  calories: number | null;
  rank?: number;
  is_pr?: boolean;
}

export interface DistanceBracketItem {
  bracket: string;
  runs_count: number;
  total_km: number;
  best_time_seconds: number;
  best_time_formatted: string;
  best_time_date: string;
  best_time_activity_id: number;
  best_pace_sec_km: number;
  best_pace_formatted: string;
  best_pace_date: string;
  best_pace_activity_id: number;
  average_hr: number | null;
  average_cadence: number | null;
  average_calories: number | null;
  runs?: RunLogItem[];
}

export interface WeeklyWorkloadItem {
  week_start: string;
  week_end: string;
  week_label: string;
  distance_km: number;
  runs_count: number;
  total_minutes: number;
  volume_change_pct: number | null;
  overload_flag: "SAFE" | "MODERATE" | "SPIKE" | "REDUCED";
  year?: number;
  month_key?: string;
  month_name?: string;
  month_short?: string;
}

export interface MonthlyWorkloadItem {
  month_key: string;
  month_label: string;
  month_short?: string;
  year?: number;
  month_num?: number;
  distance_km: number;
  runs_count: number;
  total_hours: number;
  avg_pace_formatted: string;
  average_hr: number | null;
}

export interface RunningAnalyticsResponse {
  summary: {
    total_runs: number;
    total_distance_km: number;
    total_duration_hours: number;
    total_calories: number;
    all_time_best_pace: string | null;
    all_time_best_pace_activity_id: number | null;
    longest_run_km: number;
    longest_run_activity_id: number | null;
    longest_run_date: string | null;
    peak_weekly_km: number;
    peak_week_label: string;
    peak_monthly_km: number;
    peak_month_label: string;
    workload_status: string;
  };
  distance_brackets: DistanceBracketItem[];
  weekly_workload: WeeklyWorkloadItem[];
  monthly_workload: MonthlyWorkloadItem[];
  history: RunLogItem[];
}

export async function fetchRunningAnalytics(): Promise<RunningAnalyticsResponse> {
  const res = await apiFetch(`${API_BASE}/running/analytics`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch running analytics");
  return res.json();
}



// ---------------------------------------------------------------------------
// Warm-up toggle
// ---------------------------------------------------------------------------
export async function updateSetWarmup(setId: number, isWarmup: boolean): Promise<{
  set_id: number;
  is_warmup: boolean;
  exercise_instance_id: number;
  best_weight_lb: number;
  max_reps: number;
  total_active_sets: number;
  total_volume_lb: number;
}> {
  const res = await apiFetch(`${API_BASE}/sets/${setId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ is_warmup: isWarmup }),
  });
  if (!res.ok) throw new Error("Failed to update set");
  return res.json();
}

// ---------------------------------------------------------------------------
// Today's plan
// ---------------------------------------------------------------------------
export interface PlanSetItem {
  weight: number;
  reps: number;
}

export interface PlanSessionSummary {
  date: string | null;
  weight: number;
  reps_at_top: number[];
  sets: PlanSetItem[];
  working_sets: number;
  warmup_sets: number;
  volume: number;
}

export interface PlanSuggestion {
  action: "INCREASE_WEIGHT" | "ADD_REPS" | "HOLD" | "RETRY_WEIGHT" | "DELOAD" | "SKIP";
  headline: string;
  suggested_weight: number;
  suggested_sets: number;
  suggested_reps: string;
  reasons: string[];
  confidence: number;
  increment?: number;
  history?: {
    sessions: number;
    since: string | null;
    best_weight: number | null;
    best_date: string | null;
    sessions_at_current_weight: number;
    e1rm_change_pct: number | null;
    /** everything ever done on the exercise */
    all_time?: {
      sessions: number;
      first_date: string;
      max_weight: number;
      max_weight_reps: number;
      max_weight_date: string;
      min_weight: number;
      min_weight_date: string;
      best_e1rm: number;
      best_e1rm_date: string;
      last_90d_vs_before_pct: number | null;
    } | null;
  };
  days_since_last?: number | null;
  comeback?: { days_off?: number; factor?: number; pre_break_weight?: number; ramp_back_to?: number };
  /** skipped because everything is very heavy today (not an injury) */
  fatigue_skip?: boolean;
  /** today's target set by set (back-off / drop sets included) */
  set_plan?: Array<{ weight: number; reps: number }>;
  injury_adjustment?: {
    injury_id: number;
    zone: string;
    label: string;
    phase: number;
    phase_label: string;
    skip: boolean;
    factor: number | null;
    original: { action: string; weight: number; reps: string };
  };
  running_adjustment?: {
    level: LoadLevel;
    label: string;
    notes: string[];
    changed: boolean;
    original: { action: string; weight: number; reps: string } | null;
  };
}

export type LoadLevel = "fresh" | "caution" | "fatigued" | "heavy";

export interface LoadContext {
  score: number;
  level: LoadLevel;
  label: string;
  notes: string[];
  /** which watch data went into today's loads (names only) */
  signals?: { watch_data: string[]; watch_day: string | null; missing_watch_data: boolean };
  /** active injuries that change today's exercises */
  injuries?: Array<{ id: number; label: string; phase: number; phase_label: string; running: string | null; checkin_due: boolean }>;
}

export interface PlanExercise {
  exercise_id: number;
  exercise_key?: string;
  name: string;
  muscle_group: string;
  image_url: string | null;
  skipped_last_time: boolean;
  last: PlanSessionSummary;
  previous: PlanSessionSummary | null;
  weight_change_vs_previous: number | null;
  suggestion: PlanSuggestion;
  /** triceps + biceps done together at the end */
  superset?: string | null;
  /** sessions left out of the target because their weight was impossible (recording error) */
  weight_alert?: { date: string; weight: number }[] | null;
}

export interface PlanSplit {
  key: string;
  label: string;
  short: string;
  emoji: string;
  done_this_week: boolean;
  done_on: string | null;
  done_activity_id: number | null;
  last_session_date: string | null;
  is_suggested: boolean;
}

export interface TodayPlanResponse {
  /** whether the loads come from fresh Garmin data */
  data_status?: { stale: boolean; last_sync_failed: boolean; last_ok: string | null };
  today: string;
  week_start: string;
  week_end: string;
  rotation: string[];
  splits: PlanSplit[];
  done_count: number;
  total_splits: number;
  pending: string[];
  suggested_split: string | null;
  days_left_in_week: number;
  trained_today: { id: number; name: string; split: string | null }[];
  selected_split: string | null;
  /** "schedule" = fixed week (Mon..Sun) from Settings, "rotation" = rolling order */
  mode?: "schedule" | "rotation" | "auto";
  schedule?: Array<string | null> | null;
  rest_day?: boolean;
  week?: WeekPlanDay[];
  unscheduled?: string[];
  run_today?: RunEntry | null;
  /** today's run session (km, minutes, on the watch) */
  run_session?: PlannedRunChip | null;
  day_status?: DayStatus | null;
  plan: {
    split: string;
    label: string;
    emoji: string;
    load_context?: LoadContext;
    /** fatigue is extreme: resting is the suggestion (if he trains, only the main lifts) */
    rest_suggested?: boolean;
    reference_session: {
      activity_id: number;
      date: string;
      name: string;
      days_ago: number;
      is_this_week: boolean;
      total_volume_lb: number;
      total_sets: number;
    } | null;
    exercises: PlanExercise[];
  } | null;
}

export type RunKind = "easy" | "intervals" | "tempo" | "long" | "race";

export const RUN_KINDS: { key: RunKind; label: string; emoji: string; hard: boolean }[] = [
  { key: "easy", label: "Easy run", emoji: "🟢", hard: false },
  { key: "intervals", label: "Intervals", emoji: "🔴", hard: true },
  { key: "tempo", label: "Tempo", emoji: "🟠", hard: true },
  { key: "long", label: "Long run", emoji: "🔵", hard: true },
  { key: "race", label: "Race", emoji: "🏁", hard: true },
];

export interface RunEntry {
  kind: RunKind;
  label: string;
  emoji: string;
  hard: boolean;
  source: "done" | "planned";
  note: string | null;
  distance_km: number | null;
  activity_id: number | null;
}

export interface WeekPlanDay {
  date: string;
  weekday: string;
  is_today: boolean;
  is_past: boolean;
  run: RunEntry | null;
  gym: {
    split: string;
    short: string;
    emoji: string;
    status: "done" | "suggested";
    load: LoadContext;
  } | null;
  /** what was picked for this exact date: 1-2 splits, [] = rest, null = the usual week */
  override?: string[] | null;
  /** why the app put this session on this day (automatic planning) */
  why?: string[];
}

export async function fetchAutoPlan(): Promise<boolean> {
  const res = await apiFetch(`${API_BASE}/settings/auto-plan`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load the planning mode");
  return !!(await res.json()).auto;
}

export async function saveAutoPlan(auto: boolean): Promise<void> {
  const res = await apiFetch(`${API_BASE}/settings/auto-plan`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ auto }),
  });
  if (!res.ok) throw new Error("Could not save the planning mode");
}

/** Picks what to train on one date (chest+back, rest...). splits null = back to the usual week. */
export type DayStatus = "sick" | "sore";

/** How you feel today: sick = the day is off; sore = lighter gym and run. null = back to normal. */
export async function saveDayStatus(date: string, status: DayStatus | null): Promise<{ warning?: string }> {
  const res = await apiFetch(`${API_BASE}/plan/status`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date, status }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.detail || "Could not save it");
  return res.json();
}

export interface WeekRecovery {
  sleep_hours: number | null;
  hrv: number | null;
  resting_hr: number | null;
  readiness: number | null;
}

export interface WeekReport {
  week_start: string;
  week_end: string;
  is_current: boolean;
  gym: {
    done: number;
    planned: number;
    sessions: { key: string; label: string; emoji: string; done: boolean }[];
    volume_lb: number;
    volume_prev_lb: number;
  };
  running: {
    km: number;
    km_prev: number;
    planned_km: number;
    runs: number;
    days: { date: string; planned_km: number | null; km: number; effort: "easy" | "moderate" | "hard" | null; state: "done" | "missed" | "to_do" | "sick" }[];
  };
  progress: { exercise_id: number; name: string; weight: number; reps: number[]; weight_change: number; reps_change: number; up: boolean }[];
  recovery: { now: WeekRecovery; before: WeekRecovery };
  status_days: Record<string, DayStatus>;
  next: { from: string; mode: string; week_km: number; reasons: string[]; runs: { date: string; title: string; km: number }[] } | null;
}

export async function fetchWeekReport(date?: string): Promise<WeekReport> {
  const res = await apiFetch(`${API_BASE}/summary/week${date ? `?date=${date}` : ""}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Could not load the weekly summary");
  return res.json();
}

export interface DayPlanSaved {
  /** only when today was changed: what happened on the watch */
  watch: { status: "SUCCESS" | "FAILED" | "SKIPPED" | "REMOVED"; message?: string; workout_name?: string } | null;
}

/** syncWatch (today only): the new session replaces the old one on the watch. */
export async function saveDayPlan(date: string, splits: string[] | null, syncWatch = false): Promise<DayPlanSaved> {
  const res = await apiFetch(`${API_BASE}/plan/day`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date, splits, sync_watch: syncWatch }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.detail || "Could not save the day");
  return res.json();
}

/** Local calendar date (YYYY-MM-DD) of the device, not UTC. */
export function localISODate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function fetchTodayPlan(split?: string, dateStr?: string): Promise<TodayPlanResponse> {
  const params = new URLSearchParams();
  params.append("date", dateStr || localISODate());
  if (split) params.append("split", split);
  const res = await apiFetch(`${API_BASE}/plan/today?${params.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch today's plan");
  return res.json();
}

// ---------------------------------------------------------------------------
// Planned running days
// ---------------------------------------------------------------------------
export interface PlannedRun {
  date: string;
  kind: RunKind;
  note: string | null;
  label: string;
  emoji: string;
  hard: boolean;
  /** present when the day has a pasted structured session */
  session?: RunSession;
  title?: string | null;
  sent?: boolean;
  sent_at?: string | null;
  send_error?: string | null;
}

// ---------------------------------------------------------------------------
// Pasted running sessions (text -> run plan -> Garmin workout on the watch)
// ---------------------------------------------------------------------------
export interface RunTarget {
  kind: "pace" | "hr_zone" | "hr";
  low: number | null;
  high: number | null;
  zone: number | null;
}

export interface RunStep {
  type: "warmup" | "interval" | "recovery" | "rest" | "cooldown";
  end: "time" | "distance" | "lap";
  value: number | null;
  note: string | null;
  label: string;
  targets: RunTarget[];
}

export interface RunRepeat {
  repeat: number;
  steps: RunNode[];
}

export type RunNode = RunStep | RunRepeat;

export interface RunSession {
  date: string | null;
  title: string;
  kind: RunKind;
  steps: RunNode[];
  distance_km: number;
  estimated_minutes: number;
  errors?: { line: number | null; message: string }[];
  ok?: boolean;
}

export async function previewRunSessions(text: string): Promise<{ sessions: RunSession[]; ok: boolean }> {
  const res = await apiFetch(`${API_BASE}/running/sessions/preview`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  return jsonOrThrow(res, "Could not read the sessions");
}

export async function saveRunSessions(text: string, send?: boolean): Promise<{ sent: boolean; sessions: PlannedRun[] }> {
  const res = await apiFetch(`${API_BASE}/running/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, send }),
  });
  return jsonOrThrow(res, "Could not save the sessions");
}

export async function sendRunSession(date: string): Promise<PlannedRun> {
  const res = await apiFetch(`${API_BASE}/running/sessions/${date}/send`, { method: "POST" });
  return jsonOrThrow(res, "Could not send to Garmin");
}

export async function deleteRunSession(date: string): Promise<{ deleted: string }> {
  const res = await apiFetch(`${API_BASE}/running/sessions/${date}`, { method: "DELETE" });
  return jsonOrThrow(res, "Could not delete the session");
}

export interface AppSettings {
  auto_send_running: boolean;
}

export async function fetchAppSettings(): Promise<AppSettings> {
  const res = await apiFetch(`${API_BASE}/settings/app`, { cache: "no-store" });
  return jsonOrThrow(res, "Could not load settings");
}

export async function updateAppSettings(settings: AppSettings): Promise<AppSettings> {
  const res = await apiFetch(`${API_BASE}/settings/app`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  });
  return jsonOrThrow(res, "Could not save settings");
}

export async function fetchPlannedRuns(start: string, end: string): Promise<PlannedRun[]> {
  const res = await apiFetch(`${API_BASE}/running/planned?start=${start}&end=${end}`, { cache: "no-store" });
  return jsonOrThrow(res, "Failed to load planned runs");
}

export async function savePlannedRuns(
  start: string,
  end: string,
  runs: { date: string; kind: RunKind; note?: string | null }[]
): Promise<PlannedRun[]> {
  const res = await apiFetch(`${API_BASE}/running/planned`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ start, end, runs }),
  });
  return jsonOrThrow(res, "Failed to save planned runs");
}

// ---------------------------------------------------------------------------
// Gym workouts -> Garmin
// ---------------------------------------------------------------------------
export interface WorkoutPushChange {
  exercise: string;
  exercise_key: string;
  action: string;
  from_weight: number;
  to_weight: number;
  from_reps: number | null;
  to_reps: number | null;
  sets_in_workout: number;
  suggested_sets: number;
  note: string;
}

export interface WorkoutPushResult {
  /** warm-up sets per exercise, as they go to the watch */
  warmups?: Record<string, WarmupSet[]>;
  /** exercises whose warm-ups were set by hand earlier */
  custom_warmups?: string[];
  status: "SUCCESS" | "FAILED" | "DRY_RUN" | "SKIPPED";
  message?: string;
  date: string;
  split?: string;
  workout_name?: string;
  changes?: WorkoutPushChange[];
  unmatched_in_workout?: string[];
  not_in_workout?: string[];
}

export interface WorkoutPushLog {
  id: number;
  created_at: string | null;
  date: string;
  split: string;
  workout_id: number;
  workout_name: string | null;
  status: string;
  message: string | null;
  scheduled: boolean;
  has_backup: boolean;
  summary: { changes: WorkoutPushChange[] } | null;
}

/** Edits made in the app before sending: weights always in lb. */
export interface WarmupSet {
  weight: number;
  reps: number;
}

export interface RoutineOverrides {
  /** exactly these warm-ups per exercise ([] = none, null = back to automatic) */
  warmups?: Record<string, WarmupSet[] | null>;
  remove?: string[];
  edit?: Record<string, { sets?: number; reps?: number; weight?: number }>;
  add?: { category: string; exercise: string; sets: number; reps: number; weight: number }[];
}

export interface LibraryExercise {
  key: string;
  name: string;
  category: string;
  exercise: string;
  group: string;
  has_media: boolean;
  media_name: string | null;
}

export interface LibraryStatus {
  total: number;
  done: number;
  with_media: number;
  remaining: number;
}

export async function searchLibrary(q: string, group?: string): Promise<{ groups: string[]; results: LibraryExercise[]; status: LibraryStatus }> {
  const p = new URLSearchParams({ q });
  if (group) p.set("group", group);
  const res = await apiFetch(`${API_BASE}/exercise-library/search?${p}`, { cache: "no-store" });
  return jsonOrThrow(res, "Failed to search exercises");
}

export async function matchLibrary(): Promise<LibraryStatus & { catalog_ready: number }> {
  const res = await apiFetch(`${API_BASE}/exercise-library/match?budget=8`, { method: "POST" });
  return jsonOrThrow(res, "Failed to match exercises");
}

/** Called when an exercise is added to a routine: creates it and loads its demo. */
export async function loadLibraryMedia(category: string, exercise: string): Promise<{ exercise_id: number; name: string; image_url: string | null }> {
  const res = await apiFetch(`${API_BASE}/exercise-library/media`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category, exercise }),
  });
  return jsonOrThrow(res, "Failed to load the exercise demo");
}

export async function pushWorkoutToGarmin(input: { date?: string; split?: string; dry_run?: boolean; preview?: boolean; overrides?: RoutineOverrides }): Promise<WorkoutPushResult> {
  const res = await apiFetch(`${API_BASE}/garmin/workouts/push`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return jsonOrThrow(res, "Failed to send the workout to Garmin");
}

export async function fetchWorkoutPushes(limit = 5): Promise<WorkoutPushLog[]> {
  const res = await apiFetch(`${API_BASE}/garmin/workouts/pushes?limit=${limit}`, { cache: "no-store" });
  return jsonOrThrow(res, "Failed to load Garmin pushes");
}

export async function restoreWorkoutPush(id: number): Promise<{ status: string; workout_name: string | null }> {
  const res = await apiFetch(`${API_BASE}/garmin/workouts/pushes/${id}/restore`, { method: "POST" });
  return jsonOrThrow(res, "Failed to restore the workout");
}

// ---------------------------------------------------------------------------
// Manual sessions (therapy / strengthening / mobility)
// ---------------------------------------------------------------------------
export type ManualCategory = "therapy" | "strengthening" | "mobility" | "other";

export const MANUAL_CATEGORIES: { key: ManualCategory; label: string; emoji: string }[] = [
  { key: "therapy", label: "Physio / Therapy", emoji: "🩺" },
  { key: "strengthening", label: "Strengthening", emoji: "🛡️" },
  { key: "mobility", label: "Mobility & Stretch", emoji: "🧘" },
  { key: "other", label: "Other", emoji: "✨" },
];

export interface ManualSession {
  id: number;
  session_date: string;
  start_time: string | null;
  category: ManualCategory;
  category_label: string;
  emoji: string;
  title: string;
  description: string | null;
  duration_minutes: number | null;
  photo_data?: string | null;
  has_photo?: boolean;
  created_at: string | null;
}

export interface ManualSessionInput {
  session_date: string;
  start_time?: string | null;
  category: ManualCategory;
  title: string;
  description?: string | null;
  duration_minutes?: number | null;
  photo_data?: string | null;
  remove_photo?: boolean;
  /** Re-use the photo of an existing session without uploading it again. */
  copy_photo_from?: number | null;
}

/** A session already logged (same category + title) that can be re-used in one tap. */
export interface ManualTemplate {
  id: number;
  category: ManualCategory;
  category_label: string;
  emoji: string;
  title: string;
  description: string | null;
  duration_minutes: number | null;
  start_time: string | null;
  last_date: string;
  times_used: number;
  photo_from: number | null;
  pinned: boolean;
}

async function jsonOrThrow(res: Response, fallback: string) {
  if (!res.ok) {
    let detail = fallback;
    try {
      const body = await res.json();
      const d = body?.detail;
      if (typeof d === "string") detail = d;
      else if (Array.isArray(d) && d.length) {
        // FastAPI validation errors (422): [{loc: [...], msg: "..."}]
        detail = d.map((e: { loc?: unknown[]; msg?: string }) => `${(e.loc || []).slice(1).join(".")} ${e.msg || ""}`.trim()).join("; ");
      }
    } catch {}
    throw new Error(detail);
  }
  return res.json();
}

export async function fetchManualSession(id: number | string): Promise<ManualSession> {
  const res = await apiFetch(`${API_BASE}/manual-sessions/${id}`, { cache: "no-store" });
  return jsonOrThrow(res, "Failed to load session");
}

export async function fetchManualTemplates(): Promise<ManualTemplate[]> {
  const res = await apiFetch(`${API_BASE}/manual-sessions/templates`, { cache: "no-store" });
  return jsonOrThrow(res, "Failed to load saved sessions");
}

export async function pinManualTemplate(category: ManualCategory, title: string, pinned: boolean): Promise<void> {
  const res = await apiFetch(`${API_BASE}/manual-sessions/templates/pin`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category, title, pinned }),
  });
  await jsonOrThrow(res, "Could not pin it");
}

export async function renameManualTemplate(category: ManualCategory, title: string, newTitle: string): Promise<void> {
  const res = await apiFetch(`${API_BASE}/manual-sessions/templates/rename`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category, title, new_title: newTitle }),
  });
  await jsonOrThrow(res, "Could not rename it");
}

/** Every logged manual session (without photos): used by the "optimize photos" maintenance. */
export async function fetchManualSessionList(): Promise<ManualSession[]> {
  const res = await apiFetch(`${API_BASE}/manual-sessions`, { cache: "no-store" });
  return jsonOrThrow(res, "Failed to load sessions");
}

/** Server side: moves inline photos to the shared table (identical photos are stored once). */
export async function optimizeManualPhotos(): Promise<{ moved: number; unique_photos: number; removed_orphans: number }> {
  const res = await apiFetch(`${API_BASE}/maintenance/optimize-photos`, { method: "POST" });
  return jsonOrThrow(res, "Could not optimize the photos");
}

export async function createManualSession(input: ManualSessionInput): Promise<ManualSession> {
  const res = await apiFetch(`${API_BASE}/manual-sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return jsonOrThrow(res, "Failed to save session");
}

export async function updateManualSession(id: number, input: ManualSessionInput): Promise<ManualSession> {
  const res = await apiFetch(`${API_BASE}/manual-sessions/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return jsonOrThrow(res, "Failed to update session");
}

export async function deleteManualSession(id: number): Promise<void> {
  const res = await apiFetch(`${API_BASE}/manual-sessions/${id}`, { method: "DELETE" });
  await jsonOrThrow(res, "Failed to delete session");
}

/**
 * Resize + compress a picked photo in the browser so it stays small (target ~100 KB; physio
 * sheets are mostly text, so this still reads fine). Uses WebP when the browser supports it,
 * JPEG otherwise, lowering the quality and then the size until it fits the budget.
 */
export function compressImage(file: Blob, maxSide = 1100, targetBytes = 110_000): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format"));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas not supported"));
        const webp = canvas.toDataURL("image/webp", 0.5).startsWith("data:image/webp");
        const mime = webp ? "image/webp" : "image/jpeg";
        // base64 text is ~4/3 of the binary size
        const fits = (url: string) => (url.length * 3) / 4 <= targetBytes;

        let side = maxSide;
        let best = "";
        for (let attempt = 0; attempt < 4; attempt++) {
          const scale = Math.min(1, side / Math.max(img.width, img.height));
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          ctx.fillStyle = "#ffffff"; // flatten transparency (PNG screenshots)
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          for (const q of [0.72, 0.62, 0.52, 0.42]) {
            best = canvas.toDataURL(mime, q);
            if (fits(best)) return resolve(best);
          }
          side = Math.round(side * 0.82);
        }
        resolve(best);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/** Re-compress a photo that is already stored (data URL). Returns null when it is already small enough. */
export async function recompressDataUrl(dataUrl: string, minBytes = 140_000): Promise<string | null> {
  if ((dataUrl.length * 3) / 4 <= minBytes) return null;
  const blob = await (await fetch(dataUrl)).blob();
  const out = await compressImage(blob);
  return out.length < dataUrl.length * 0.9 ? out : null;
}

// ---------------------------------------------------------------------------
// Gym rotation order (Settings)
// ---------------------------------------------------------------------------
export interface RotationSplit {
  key: string;
  label: string;
  short: string;
  emoji: string;
}

export async function fetchRotation(): Promise<{ rotation: string[]; available: RotationSplit[] }> {
  const res = await apiFetch(`${API_BASE}/settings/rotation`, { cache: "no-store" });
  return jsonOrThrow(res, "Failed to load the rotation");
}

export async function saveRotation(rotation: string[]): Promise<string[]> {
  const res = await apiFetch(`${API_BASE}/settings/rotation`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rotation }),
  });
  return (await jsonOrThrow(res, "Could not save the rotation")).rotation;
}

// ---------------------------------------------------------------------------
// Small shared formatters
// ---------------------------------------------------------------------------
export function fmtWeight(w: number | null | undefined): string {
  if (w === null || w === undefined) return "—";
  if (w <= 0) return "BW";
  return `${Number.isInteger(w) ? w : w.toFixed(1)}`;
}

export function fmtShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}


// ---------------------------------------------------------------------------
// Exercise media (ExerciseDB GIFs / free-exercise-db photos stored by the backend)
// ---------------------------------------------------------------------------
export interface ExerciseMediaInfo {
  status: "OK" | "NOT_FOUND" | "ERROR" | "PENDING";
  source: string;
  external_id: string | null;
  external_name: string | null;
  target_muscles: string[];
  secondary_muscles: string[];
  equipments: string[];
  instructions: string[];
  locked: boolean;
  match_score: number | null;
  message: string | null;
}

export interface MediaCandidate {
  source: "exercisedb" | "freedb";
  external_id: string;
  name: string;
  gif_url: string;
  target_muscles: string[];
  equipments: string[];
}

export async function fetchMediaCandidates(exerciseId: number, q?: string): Promise<MediaCandidate[]> {
  const qs = q ? `?q=${encodeURIComponent(q)}` : "";
  const res = await apiFetch(`${API_BASE}/exercises/${exerciseId}/media/candidates${qs}`, { cache: "no-store" });
  return jsonOrThrow(res, "Search failed");
}

export async function chooseExerciseMedia(
  exerciseId: number,
  externalId: string,
  source: MediaCandidate["source"] = "exercisedb"
): Promise<{ image_url: string; media: ExerciseMediaInfo }> {
  const res = await apiFetch(`${API_BASE}/exercises/${exerciseId}/media`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ external_id: externalId, source }),
  });
  return jsonOrThrow(res, "Could not save the animation");
}

export interface MediaCatalogStatus {
  ready: boolean;
  exercisedb: { rows: number; complete: boolean };
  freedb: { rows: number; complete: boolean };
  errors?: string[];
}

export interface MediaFillResult {
  checked: number;
  found: number;
  remaining: number;
  more: boolean;
  catalog: MediaCatalogStatus;
}

export async function fillExerciseMedia(maxItems = 6): Promise<MediaFillResult> {
  const res = await apiFetch(`${API_BASE}/media/fill?max_items=${maxItems}`, { method: "POST" });
  return jsonOrThrow(res, "Could not download animations");
}


/* ------------------------------------------------------------------ */
/* Injuries (body map, phased return plan, check-ins)                  */
/* ------------------------------------------------------------------ */
export type InjuryView = "front" | "back";
export type InjuryAnswer = "better" | "same" | "worse" | "healed";

export interface InjuryZone {
  key: string;
  label: string;
  region: string;
  view: InjuryView;
  sides: "lr" | "mid";
}

export interface InjuryCatalog {
  zones: InjuryZone[];
  pain_types: Array<{ key: string; label: string; emoji: string; hint: string }>;
  severities: Array<{ key: string; label: string; hint: string }>;
  phases: Array<{ phase: number; label: string; summary: string }>;
  answers: Array<{ key: InjuryAnswer; label: string; emoji: string }>;
}

export interface Injury {
  id: number;
  zone: string;
  side: "left" | "right" | null;
  label: string;
  zone_label: string;
  region: string | null;
  pain_type: string;
  pain_label: string;
  severity: "mild" | "moderate" | "strong";
  status: "active" | "resolved";
  phase: number;
  phase_label: string;
  phase_summary: string;
  started_on: string;
  days_since_start: number;
  next_checkin: string | null;
  checkin_due: boolean;
  see_professional: boolean;
  tip: string | null;
  running: string | null;
  note: string | null;
  resolved_on: string | null;
  checkins: Array<{ day: string; answer: InjuryAnswer; phase_before: number; phase_after: number }>;
  affected_exercises?: Array<{ exercise_id: number; name: string; muscle_group: string | null; skip: boolean; percent: number | null }>;
}

export interface InjuriesResponse {
  today: string;
  active: Injury[];
  resolved: Injury[];
  due: number[];
}

let injuryCatalogCache: Promise<InjuryCatalog> | null = null;

export function fetchInjuryCatalog(): Promise<InjuryCatalog> {
  if (!injuryCatalogCache) {
    injuryCatalogCache = apiFetch(`${API_BASE}/injuries/catalog`)
      .then((r) => jsonOrThrow(r, "Could not load the body zones"))
      .catch((e) => {
        injuryCatalogCache = null;
        throw e;
      });
  }
  return injuryCatalogCache;
}

export async function fetchInjuries(): Promise<InjuriesResponse> {
  const res = await apiFetch(`${API_BASE}/injuries`, { cache: "no-store" });
  return jsonOrThrow(res, "Could not load injuries");
}

export async function createInjury(input: {
  zone: string;
  side: "left" | "right" | null;
  pain_type: string;
  severity: string;
  note?: string;
  /** YYYY-MM-DD, when it started if it's logged late */
  started_on?: string;
}): Promise<Injury> {
  const res = await apiFetch(`${API_BASE}/injuries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return jsonOrThrow(res, "Could not save the injury");
}

export async function injuryCheckin(id: number, answer: InjuryAnswer, note?: string): Promise<InjuriesResponse> {
  const res = await apiFetch(`${API_BASE}/injuries/${id}/checkin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answer, note }),
  });
  return jsonOrThrow(res, "Could not save the check-in");
}

export async function resolveInjury(id: number): Promise<InjuriesResponse> {
  const res = await apiFetch(`${API_BASE}/injuries/${id}/resolve`, { method: "POST" });
  return jsonOrThrow(res, "Could not close the injury");
}

export async function deleteInjury(id: number): Promise<InjuriesResponse> {
  const res = await apiFetch(`${API_BASE}/injuries/${id}`, { method: "DELETE" });
  return jsonOrThrow(res, "Could not delete the injury");
}


// ---------------------------------------------------------------------------
// Fixed training week (Settings): Monday..Sunday -> split or rest
// ---------------------------------------------------------------------------
export async function fetchWeekSchedule(): Promise<{ schedule: Array<string | null> | null; weekdays: string[]; available: RotationSplit[] }> {
  const res = await apiFetch(`${API_BASE}/settings/schedule`, { cache: "no-store" });
  return jsonOrThrow(res, "Failed to load the training week");
}

export async function saveWeekSchedule(schedule: Array<string | null> | null): Promise<Array<string | null> | null> {
  const res = await apiFetch(`${API_BASE}/settings/schedule`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ schedule }),
  });
  return (await jsonOrThrow(res, "Failed to save the training week")).schedule;
}

// ---------------------------------------------------------------------------
// Heart-rate / pace targets for runs (while he plans his own runs)
// ---------------------------------------------------------------------------
export type RunTargetType = "easy" | "long" | "tempo" | "intervals" | "recovery" | "race";
type Range = { low: number; high: number };
type PaceRange = { fast: number; slow: number };

export interface RunTarget {
  date: string;
  weekday: string;
  type: RunTargetType;
  label: string;
  base_type: RunTargetType;
  from_pattern: boolean;
  planned_title: string | null;
  notes: string[];
  hr: Range | null;
  pace: PaceRange | null;
  work: { pace: PaceRange | null; hr: Range | null } | null;
  recovery: { hr: Range | null } | null;
  strides: boolean;
  mode: "hr" | "pace" | "both" | "none";
  summary: string;
}

export async function fetchRunTargets(start?: string, end?: string): Promise<{ enabled: boolean; targets: RunTarget[] }> {
  const q = new URLSearchParams();
  if (start) q.set("start", start);
  if (end) q.set("end", end);
  const res = await apiFetch(`${API_BASE}/running/targets?${q.toString()}`, { cache: "no-store" });
  return jsonOrThrow(res, "Could not load the run targets");
}

export interface RunTargetSettings {
  enabled: boolean;
  pattern: Record<string, string | null>;
  types?: string[];
}

export async function fetchRunTargetSettings(): Promise<RunTargetSettings> {
  const res = await apiFetch(`${API_BASE}/settings/run-targets`, { cache: "no-store" });
  return jsonOrThrow(res, "Could not load the run settings");
}

export async function saveRunTargetSettings(s: Partial<RunTargetSettings>): Promise<RunTargetSettings> {
  const res = await apiFetch(`${API_BASE}/settings/run-targets`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(s),
  });
  return jsonOrThrow(res, "Could not save the run settings");
}

export function fmtPace(sec: number | null | undefined): string {
  if (!sec) return "—";
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// Edit / move a saved run session, WhatsApp summaries
// ---------------------------------------------------------------------------
export async function fetchRunSessionText(date: string): Promise<string> {
  const res = await apiFetch(`${API_BASE}/running/sessions/${date}/text`, { cache: "no-store" });
  return (await jsonOrThrow(res, "Could not load the session")).text;
}

export async function editRunSession(date: string, text: string, send?: boolean): Promise<PlannedRun> {
  const res = await apiFetch(`${API_BASE}/running/sessions/${date}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, send }),
  });
  return jsonOrThrow(res, "Could not save the session");
}

export async function moveRunSession(date: string, to: string): Promise<PlannedRun> {
  const res = await apiFetch(`${API_BASE}/running/sessions/${date}/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to }),
  });
  return jsonOrThrow(res, "Could not move the session");
}

export async function exportRunText(activityId: number | string): Promise<string> {
  const res = await apiFetch(`${API_BASE}/running/export/activity/${activityId}`, { cache: "no-store" });
  return (await jsonOrThrow(res, "Could not build the summary")).text;
}

export async function exportWeekText(date?: string): Promise<{ start: string; end: string; runs: number; text: string }> {
  const q = date ? `?date=${date}` : "";
  const res = await apiFetch(`${API_BASE}/running/export/week${q}`, { cache: "no-store" });
  return jsonOrThrow(res, "Could not build the week summary");
}

// ---------------------------------------------------------------------------
// Automatic running distances
// ---------------------------------------------------------------------------
export interface AutoRunSession {
  date: string;
  title: string;
  kind: string;
  role: string;
  distance_km: number;
  estimated_minutes: number;
  why: string[];
}

export interface AutoRunPlan {
  from: string;
  mode: "start" | "build" | "hold" | "deload" | "return";
  target_km: number;
  week_km: number;
  reasons: string[];
  sessions: AutoRunSession[];
  rebuilding: boolean;
  stats: {
    weeks: Array<{ start: string; km: number; runs: number }>;
    chronic: number;
    peak: number;
    adherence: number | null;
    strain: number | null;
    longest_28d: number;
    good_weeks: number;
  };
}

export async function fetchAutoRun(): Promise<{ enabled: boolean; plan: AutoRunPlan }> {
  const res = await apiFetch(`${API_BASE}/running/auto`, { cache: "no-store" });
  return jsonOrThrow(res, "Could not load the automatic distances");
}

export async function saveAutoRun(enabled: boolean): Promise<{ enabled: boolean; plan?: AutoRunPlan; changed?: string[]; sent?: string[] }> {
  const res = await apiFetch(`${API_BASE}/running/auto`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ enabled }),
  });
  return jsonOrThrow(res, "Could not change the automatic distances");
}

export async function applyAutoRun(): Promise<{ plan: AutoRunPlan; changed: string[]; sent: string[] }> {
  const res = await apiFetch(`${API_BASE}/running/auto/apply`, { method: "POST" });
  return jsonOrThrow(res, "Could not recalculate the distances");
}
