from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class MemberOut(BaseModel):
    id: int
    name: str
    avatar_color: str
    is_claimed: bool = False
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
    pin: str = Field(..., min_length=4, max_length=16)
    avatar_color: str | None = Field(default="#00A884", max_length=20)
    start_date: date | None = None
    end_date: date | None = None


class SessionUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    start_date: date | None = None
    end_date: date | None = None


class SessionJoin(BaseModel):
    member_name: str = Field(..., min_length=1, max_length=80)
    pin: str = Field(..., min_length=4, max_length=16)
    avatar_color: str | None = Field(default="#F05438", max_length=20)


class MemberAdd(BaseModel):
    member_name: str = Field(..., min_length=1, max_length=80)
    avatar_color: str | None = Field(default="#F05438", max_length=20)


class SessionJoinResponse(BaseModel):
    session: SessionOut
    member: MemberOut
    access_token: str
