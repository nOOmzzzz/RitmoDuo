import {
  CategoryType,
  DailyLog,
  DuoSession,
  FrequencyType,
  Goal,
  LegacyPreview,
  PartnerAlert,
  Routine,
  SessionSummary,
  WorkspaceStatus,
} from "@/types/wellnessTypes";
import { localTodayISO } from "@/utils/dateUtils";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/wellness${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...((init?.headers as Record<string, string>) || {}),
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
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const wellnessApi = {
  getMyWorkspace: () => request<WorkspaceStatus>("/me/workspace"),

  createMyWorkspace: (body: {
    session_name: string;
    member_name?: string;
    pin: string;
    avatar_color?: string;
    start_date?: string | null;
    end_date?: string | null;
  }) =>
    request<WorkspaceStatus>("/me/workspace/create", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  joinMyWorkspace: (body: {
    code: string;
    pin: string;
    member_name?: string;
    avatar_color?: string;
  }) =>
    request<WorkspaceStatus>("/me/workspace/join", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  previewLegacyWorkspace: (body: { code: string; pin?: string }) =>
    request<LegacyPreview>("/me/workspace/legacy-preview", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  claimLegacyWorkspace: (body: {
    code: string;
    pin?: string;
    member_id: number;
  }) =>
    request<WorkspaceStatus>("/me/workspace/legacy-claim", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateSession: (
    code: string,
    body: {
      name?: string;
      start_date?: string | null;
      end_date?: string | null;
    }
  ) =>
    request<DuoSession>(`/sessions/${encodeURIComponent(code)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  getSummary: (code: string) =>
    request<SessionSummary>(
      `/sessions/${encodeURIComponent(code)}/summary?today=${localTodayISO()}`
    ),

  listGoals: (code: string) =>
    request<Goal[]>(`/sessions/${encodeURIComponent(code)}/goals`),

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
    request<Goal>(`/sessions/${encodeURIComponent(code)}/goals`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  deleteGoal: (code: string, goalId: number) =>
    request<void>(`/sessions/${encodeURIComponent(code)}/goals/${goalId}`, {
      method: "DELETE",
    }),

  listLogs: (code: string, days = 21) =>
    request<DailyLog[]>(
      `/sessions/${encodeURIComponent(code)}/logs?days=${days}`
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
    request<DailyLog>(`/sessions/${encodeURIComponent(code)}/logs`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  cheerLog: (code: string, logId: number) =>
    request<DailyLog>(
      `/sessions/${encodeURIComponent(code)}/logs/${logId}/cheer`,
      { method: "POST" }
    ),

  deleteLog: (code: string, logId: number) =>
    request<void>(`/sessions/${encodeURIComponent(code)}/logs/${logId}`, {
      method: "DELETE",
    }),

  listRoutines: (code: string) =>
    request<Routine[]>(
      `/sessions/${encodeURIComponent(code)}/routines?today=${localTodayISO()}`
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
      `/sessions/${encodeURIComponent(code)}/routines?today=${localTodayISO()}`,
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    ),

  deleteRoutine: (code: string, routineId: number) =>
    request<void>(
      `/sessions/${encodeURIComponent(code)}/routines/${routineId}`,
      { method: "DELETE" }
    ),

  listAlerts: (code: string) =>
    request<PartnerAlert[]>(
      `/sessions/${encodeURIComponent(code)}/alerts?today=${localTodayISO()}`
    ),
};
