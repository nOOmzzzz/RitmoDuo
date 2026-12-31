from datetime import date

from pydantic import BaseModel, Field

from app.schemas.sessionSchemas import MemberOut, SessionOut


class WorkspaceStatusOut(BaseModel):
    linked: bool
    session: SessionOut | None = None
    member: MemberOut | None = None


class WorkspaceCreateIn(BaseModel):
    session_name: str = Field(..., min_length=2, max_length=120)
    member_name: str | None = Field(default=None, max_length=80)
    pin: str = Field(..., min_length=4, max_length=16)
    avatar_color: str | None = Field(default="#00A884", max_length=20)
    start_date: date | None = None
    end_date: date | None = None


class WorkspaceJoinIn(BaseModel):
    code: str = Field(..., min_length=4, max_length=20)
    pin: str = Field(..., min_length=4, max_length=16)
    member_name: str | None = Field(default=None, max_length=80)
    avatar_color: str | None = Field(default="#F05438", max_length=20)


class LegacyPreviewIn(BaseModel):
    code: str = Field(..., min_length=4, max_length=20)
    pin: str | None = Field(default=None, max_length=16)


class LegacyPreviewOut(BaseModel):
    code: str
    session_name: str
    unclaimed_members: list[MemberOut]


class LegacyClaimIn(BaseModel):
    code: str = Field(..., min_length=4, max_length=20)
    pin: str | None = Field(default=None, max_length=16)
    member_id: int
