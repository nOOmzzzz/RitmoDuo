from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

CategoryType = Literal["exercise", "nutrition", "weight", "habit"]
FrequencyType = Literal["daily", "weekly", "milestone"]


class MemberOut(BaseModel):
    id: int
    name: str
    avatar_color: str
    joined_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SessionOut(BaseModel):
    id: int
    code: str
    name: str
    start_date: date | None = None
    end_date: date | None = None
    created_at: datetime
    members: list[MemberOut] = []

    model_config = ConfigDict(from_attributes=True)


class SessionCreate(BaseModel):
    session_name: str = Field(..., min_length=2, max_length=120)
    member_name: str = Field(..., min_length=1, max_length=80)
    avatar_color: str | None = Field(default="#2F6F5E", max_length=20)
    start_date: date | None = None
    end_date: date | None = None


class SessionUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    start_date: date | None = None
    end_date: date | None = None


class SessionJoin(BaseModel):
    member_name: str = Field(..., min_length=1, max_length=80)
    avatar_color: str | None = Field(default="#D96B43", max_length=20)


class SessionJoinResponse(BaseModel):
    session: SessionOut
    member: MemberOut


class GoalCreate(BaseModel):
    member_id: int | None = None
    category: CategoryType
    title: str = Field(..., min_length=2, max_length=160)
    target_value: float | None = None
    start_value: float | None = None
    unit: str | None = Field(default=None, max_length=32)
    frequency: FrequencyType = "daily"


class GoalUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=160)
    target_value: float | None = None
    start_value: float | None = None
    unit: str | None = Field(default=None, max_length=32)
    frequency: FrequencyType | None = None
    is_active: bool | None = None


class GoalOut(BaseModel):
    id: int
    session_id: int
    member_id: int | None
    category: CategoryType
    title: str
    target_value: float | None
    start_value: float | None
    unit: str | None
    frequency: FrequencyType
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DailyLogCreate(BaseModel):
    member_id: int
    goal_id: int | None = None
    routine_id: int | None = None
    log_date: date | None = None
    category: CategoryType
    title: str = Field(..., min_length=2, max_length=180)
    value: float | None = None
    unit: str | None = Field(default=None, max_length=32)
    weight_delta: float | None = None
    notes: str | None = Field(default=None, max_length=1000)


class DailyLogOut(BaseModel):
    id: int
    session_id: int
    member_id: int
    member_name: str
    member_color: str
    goal_id: int | None
    goal_title: str | None
    routine_id: int | None = None
    routine_title: str | None = None
    log_date: date
    category: CategoryType
    title: str
    value: float | None
    unit: str | None
    weight_delta: float | None
    notes: str | None
    cheers_count: int
    created_at: datetime


class DayActivity(BaseModel):
    date: date
    count: int


class MemberSummary(BaseModel):
    member: MemberOut
    streak_days: int
    today_logs: int
    total_logs_7d: int
    latest_weight: float | None
    weight_change_total: float | None
    last_7_days: list[DayActivity]


class MemberComparison(BaseModel):
    member: MemberOut
    active_days: int
    total_logs: int
    exercise_logs: int
    nutrition_logs: int
    weight_change: float | None
    score: int


class DuoComparisonOut(BaseModel):
    has_custom_dates: bool
    start_date: date
    end_date: date
    total_days: int
    elapsed_days: int
    days_remaining: int
    progress_pct: int
    leader_member_id: int | None
    leader_name: str | None
    is_tie: bool
    headline: str
    members: list[MemberComparison]


class SessionSummaryOut(BaseModel):
    session: SessionOut
    today: date
    members_summary: list[MemberSummary]
    active_goals_count: int
    comparison: DuoComparisonOut


class RoutineCreate(BaseModel):
    member_id: int | None = None
    category: CategoryType = "exercise"
    title: str = Field(..., min_length=2, max_length=160)
    days_of_week: list[int] = Field(..., min_length=1, max_length=7)
    target_value: float | None = None
    unit: str | None = Field(default=None, max_length=32)


class RoutineDayStatus(BaseModel):
    weekday: int
    date: date
    scheduled: bool
    status: Literal["unscheduled", "completed", "overdue", "pending_today", "upcoming"]


class RoutineMemberProgress(BaseModel):
    member_id: int
    member_name: str
    member_color: str
    days: list[RoutineDayStatus]


class RoutineOut(BaseModel):
    id: int
    session_id: int
    member_id: int | None
    category: CategoryType
    title: str
    days_of_week: list[int]
    target_value: float | None
    unit: str | None
    is_active: bool
    created_at: datetime
    week_progress: list[RoutineMemberProgress] = []


class PartnerAlertOut(BaseModel):
    id: str
    routine_id: int
    routine_title: str
    category: CategoryType
    missing_member_id: int
    missing_member_name: str
    missing_member_color: str
    notify_member_id: int | None
    scheduled_date: date
    day_label: str
    severity: Literal["overdue", "pending_today"]
    message: str
