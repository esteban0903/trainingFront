export const BACKEND_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api").replace(/\/api\/?$/, "");
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";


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

export interface WeekCalendarDay {
  date: string;
  day_name: string;
  day_number: number;
  is_today: boolean;
  activities: {
    id: number;
    garmin_activity_id: number;
    name: string;
    type: "RUNNING" | "STRENGTH_TRAINING" | "OTHER";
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
  date: string;
  day_number: number;
  day_name: string;
  is_current_month: boolean;
  is_today: boolean;
  activities: {
    id: number;
    garmin_activity_id: number;
    name: string;
    type: "RUNNING" | "STRENGTH_TRAINING" | "OTHER";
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
  set_order: number;
  set_type: "ACTIVE" | "REST" | "WARMUP";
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

export interface ActivityDetailResponse {
  id: number;
  garmin_activity_id: number;
  name: string;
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
  const res = await fetch(`${API_BASE}/status`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch system status");
  return res.json();
}

export async function fetchWeekCalendar(dateStr?: string, activityType?: string): Promise<WeekCalendarResponse> {
  const params = new URLSearchParams();
  if (dateStr) params.append("date", dateStr);
  if (activityType && activityType !== "all") params.append("activity_type", activityType);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${API_BASE}/calendar/week${qs}`, { cache: "no-store" });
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
  const res = await fetch(`${API_BASE}/calendar/month${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch month calendar");
  const data = await res.json();
  if (!data || !Array.isArray(data.weeks)) {
    throw new Error("Invalid response format from month calendar API");
  }
  return data;
}

export async function fetchActivityDetail(id: number | string): Promise<ActivityDetailResponse> {
  const res = await fetch(`${API_BASE}/activities/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch activity detail");
  return res.json();
}

export async function fetchExercises(muscleGroup?: string, search?: string): Promise<ExerciseListItem[]> {
  const params = new URLSearchParams();
  if (muscleGroup && muscleGroup !== "Todos" && muscleGroup !== "All") {
    params.append("muscle_group", muscleGroup);
  }
  if (search) params.append("search", search);
  const res = await fetch(`${API_BASE}/exercises?${params.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch exercises");
  return res.json();
}

export async function updateExerciseMetadata(
  exerciseId: number,
  muscleGroup: string,
  notes?: string,
  imageUrl?: string | null
): Promise<any> {
  const res = await fetch(`${API_BASE}/exercises/${exerciseId}/metadata`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ muscle_group: muscleGroup, notes, image_url: imageUrl }),
  });
  if (!res.ok) throw new Error("Failed to update exercise metadata");
  return res.json();
}

export async function fetchExerciseHistory(exerciseId: number | string): Promise<ExerciseHistoryResponse> {
  const res = await fetch(`${API_BASE}/exercises/${exerciseId}/history`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch exercise history");
  return res.json();
}

export async function fetchNextWeekRecommendations(): Promise<RecommendationItem[]> {
  const res = await fetch(`${API_BASE}/recommendations/next-week`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch recommendations");
  return res.json();
}

export async function triggerGarminSync(startDate?: string): Promise<any> {
  const res = await fetch(`${API_BASE}/sync`, {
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
  const res = await fetch(`${API_BASE}/running/analytics`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch running analytics");
  return res.json();
}

