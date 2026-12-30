import {
  CategoryType,
  DailyLog,
  DuoSession,
  FrequencyType,
  Goal,
  PartnerAlert,
  Routine,
  SessionJoinResponse,
  SessionSummary,
} from "@/types/wellnessTypes";
import { localTodayISO } from "@/utils/dateUtils";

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

export const wellnessApi = {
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

  listLogs: (code: string, days = 21) =>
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
};
