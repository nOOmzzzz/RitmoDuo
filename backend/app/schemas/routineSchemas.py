from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.goalSchemas import CategoryType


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
