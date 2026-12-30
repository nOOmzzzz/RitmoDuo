export type CategoryType = "exercise" | "nutrition" | "weight" | "habit";
export type FrequencyType = "daily" | "weekly" | "milestone";

export interface Member {
  id: number;
  name: string;
  avatar_color: string;
  joined_at: string;
}

export interface DuoSession {
  id: number;
  code: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  members: Member[];
}

export interface SessionJoinResponse {
  session: DuoSession;
  member: Member;
}

export interface Goal {
  id: number;
  session_id: number;
  member_id: number | null;
  category: CategoryType;
  title: string;
  target_value: number | null;
  start_value: number | null;
  unit: string | null;
  frequency: FrequencyType;
  is_active: boolean;
  created_at: string;
}

export interface DailyLog {
  id: number;
  session_id: number;
  member_id: number;
  member_name: string;
  member_color: string;
  goal_id: number | null;
  goal_title: string | null;
  routine_id: number | null;
  routine_title: string | null;
  log_date: string;
  category: CategoryType;
  title: string;
  value: number | null;
  unit: string | null;
  weight_delta: number | null;
  notes: string | null;
  cheers_count: number;
  created_at: string;
}

export interface RoutineDayStatus {
  weekday: number;
  date: string;
  scheduled: boolean;
  status: "unscheduled" | "completed" | "overdue" | "pending_today" | "upcoming";
}

export interface RoutineMemberProgress {
  member_id: number;
  member_name: string;
  member_color: string;
  days: RoutineDayStatus[];
}

export interface Routine {
  id: number;
  session_id: number;
  member_id: number | null;
  category: CategoryType;
  title: string;
  days_of_week: number[];
  target_value: number | null;
  unit: string | null;
  is_active: boolean;
  created_at: string;
  week_progress: RoutineMemberProgress[];
}

export interface PartnerAlert {
  id: string;
  routine_id: number;
  routine_title: string;
  category: CategoryType;
  missing_member_id: number;
  missing_member_name: string;
  missing_member_color: string;
  notify_member_id: number | null;
  scheduled_date: string;
  day_label: string;
  severity: "overdue" | "pending_today";
  message: string;
}

export interface DayActivity {
  date: string;
  count: number;
}

export interface MemberSummary {
  member: Member;
  streak_days: number;
  today_logs: number;
  total_logs_7d: number;
  latest_weight: number | null;
  weight_change_total: number | null;
  last_7_days: DayActivity[];
}

export interface MemberComparison {
  member: Member;
  active_days: number;
  total_logs: number;
  exercise_logs: number;
  nutrition_logs: number;
  weight_change: number | null;
  score: number;
}

export interface DuoComparison {
  has_custom_dates: boolean;
  start_date: string;
  end_date: string;
  total_days: number;
  elapsed_days: number;
  days_remaining: number;
  progress_pct: number;
  leader_member_id: number | null;
  leader_name: string | null;
  is_tie: boolean;
  headline: string;
  members: MemberComparison[];
}

export interface SessionSummary {
  session: DuoSession;
  today: string;
  members_summary: MemberSummary[];
  active_goals_count: number;
  comparison: DuoComparison;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let message = `Error ${res.status}`;
    try {
      const data = await res.json();
      if (typeof data?.detail === "string") {
        message = data.detail;
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

function localTodayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

export const api = {
  createSession: (body: {
    session_name: string;
    member_name: string;
    avatar_color?: string;
    start_date?: string | null;
    end_date?: string | null;
  }) =>
    request<SessionJoinResponse>("/api/v1/sessions", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getSession: (code: string) =>
    request<DuoSession>(`/api/v1/sessions/${encodeURIComponent(code)}`),

  updateSession: (
    code: string,
    body: {
      name?: string;
      start_date?: string | null;
      end_date?: string | null;
    }
  ) =>
    request<DuoSession>(`/api/v1/sessions/${encodeURIComponent(code)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  joinSession: (
    code: string,
    body: { member_name: string; avatar_color?: string }
  ) =>
    request<SessionJoinResponse>(
      `/api/v1/sessions/${encodeURIComponent(code)}/join`,
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    ),

  getSummary: (code: string) =>
    request<SessionSummary>(
      `/api/v1/sessions/${encodeURIComponent(code)}/summary?today=${localTodayISO()}`
    ),

  listGoals: (code: string) =>
    request<Goal[]>(`/api/v1/sessions/${encodeURIComponent(code)}/goals`),

  createGoal: (
    code: string,
    body: {
      member_id: number | null;
      category: CategoryType;
      title: string;
      target_value: number | null;
      start_value?: number | null;
      unit: string | null;
      frequency: FrequencyType;
    }
  ) =>
    request<Goal>(`/api/v1/sessions/${encodeURIComponent(code)}/goals`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  deleteGoal: (code: string, goalId: number) =>
    request<void>(
      `/api/v1/sessions/${encodeURIComponent(code)}/goals/${goalId}`,
      { method: "DELETE" }
    ),

  listLogs: (code: string, days = 14) =>
    request<DailyLog[]>(
      `/api/v1/sessions/${encodeURIComponent(code)}/logs?days=${days}`
    ),

  createLog: (
    code: string,
    body: {
      member_id: number;
      goal_id: number | null;
      routine_id?: number | null;
      log_date: string;
      category: CategoryType;
      title: string;
      value: number | null;
      unit: string | null;
      notes: string | null;
    }
  ) =>
    request<DailyLog>(`/api/v1/sessions/${encodeURIComponent(code)}/logs`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listRoutines: (code: string) =>
    request<Routine[]>(
      `/api/v1/sessions/${encodeURIComponent(code)}/routines?today=${localTodayISO()}`
    ),

  createRoutine: (
    code: string,
    body: {
      member_id: number | null;
      category: CategoryType;
      title: string;
      days_of_week: number[];
      target_value: number | null;
      unit: string | null;
    }
  ) =>
    request<Routine>(
      `/api/v1/sessions/${encodeURIComponent(code)}/routines?today=${localTodayISO()}`,
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    ),

  deleteRoutine: (code: string, routineId: number) =>
    request<void>(
      `/api/v1/sessions/${encodeURIComponent(code)}/routines/${routineId}`,
      { method: "DELETE" }
    ),

  listAlerts: (code: string) =>
    request<PartnerAlert[]>(
      `/api/v1/sessions/${encodeURIComponent(code)}/alerts?today=${localTodayISO()}`
    ),

  cheerLog: (code: string, logId: number) =>
    request<DailyLog>(
      `/api/v1/sessions/${encodeURIComponent(code)}/logs/${logId}/cheer`,
      { method: "POST" }
    ),

  deleteLog: (code: string, logId: number) =>
    request<void>(
      `/api/v1/sessions/${encodeURIComponent(code)}/logs/${logId}`,
      { method: "DELETE" }
    ),
};
