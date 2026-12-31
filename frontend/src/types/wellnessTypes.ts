export type CategoryType = "exercise" | "nutrition" | "weight" | "habit";
export type FrequencyType = "daily" | "weekly" | "milestone";

export interface Member {
  id: number;
  name: string;
  avatar_color: string;
  is_claimed?: boolean;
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
  access_token: string;
}

export interface StoredSession {
  code: string;
  sessionName: string;
  memberId: number;
  memberName: string;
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

export interface WorkspaceStatus {
  linked: boolean;
  session: DuoSession | null;
  member: Member | null;
}

export interface LegacyPreview {
  code: string;
  session_name: string;
  unclaimed_members: Member[];
}
