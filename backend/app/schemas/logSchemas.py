from datetime import date, datetime

from pydantic import BaseModel, Field

from app.schemas.goalSchemas import CategoryType
from app.schemas.sessionSchemas import MemberOut, SessionOut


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
