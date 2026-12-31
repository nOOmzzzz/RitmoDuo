from typing import Any

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_user_auth
from app.schemas.workspaceSchemas import (
    LegacyClaimIn,
    LegacyPreviewIn,
    LegacyPreviewOut,
    WorkspaceCreateIn,
    WorkspaceJoinIn,
    WorkspaceStatusOut,
)
from app.services import workspaceService

router = APIRouter(prefix="/api/v1/me/workspace", tags=["workspace"])


@router.get("", response_model=WorkspaceStatusOut)
def get_my_workspace(
    user: dict[str, Any] = Depends(require_user_auth),
    db: Session = Depends(get_db),
):
    return workspaceService.get_workspace_for_user(db, str(user["uid"]))


@router.post(
    "/create",
    response_model=WorkspaceStatusOut,
    status_code=status.HTTP_201_CREATED,
)
def create_my_workspace(
    payload: WorkspaceCreateIn,
    user: dict[str, Any] = Depends(require_user_auth),
    db: Session = Depends(get_db),
):
    return workspaceService.create_workspace_for_user(
        db, str(user["uid"]), str(user.get("name") or ""), payload
    )


@router.post("/join", response_model=WorkspaceStatusOut)
def join_my_workspace(
    payload: WorkspaceJoinIn,
    user: dict[str, Any] = Depends(require_user_auth),
    db: Session = Depends(get_db),
):
    return workspaceService.join_workspace_for_user(
        db, str(user["uid"]), str(user.get("name") or ""), payload
    )


@router.post("/legacy-preview", response_model=LegacyPreviewOut)
def preview_legacy(
    payload: LegacyPreviewIn,
    user: dict[str, Any] = Depends(require_user_auth),
    db: Session = Depends(get_db),
):
    return workspaceService.preview_legacy_session(db, str(user["uid"]), payload)


@router.post("/legacy-claim", response_model=WorkspaceStatusOut)
def claim_legacy(
    payload: LegacyClaimIn,
    user: dict[str, Any] = Depends(require_user_auth),
    db: Session = Depends(get_db),
):
    return workspaceService.claim_legacy_member(db, str(user["uid"]), payload)
