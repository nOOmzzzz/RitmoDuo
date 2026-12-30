from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

CategoryType = Literal["exercise", "nutrition", "weight", "habit"]
FrequencyType = Literal["daily", "weekly", "milestone"]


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
