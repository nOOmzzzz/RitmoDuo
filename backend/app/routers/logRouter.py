from datetime import date
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_session_auth
from app.schemas.goalSchemas import CategoryType
from app.schemas.logSchemas import DailyLogCreate, DailyLogOut
from app.services import logService

router = APIRouter(
    prefix="/api/v1/sessions/{code}/logs",
    tags=["logs"],
    dependencies=[Depends(require_session_auth)],
)


@router.get("", response_model=list[DailyLogOut])
def list_logs(
    code: str,
    log_date: date | None = None,
    member_id: int | None = None,
    category: CategoryType | None = None,
    days: int = Query(default=14, ge=1, le=90),
    db: Session = Depends(get_db),
):
    return logService.list_logs(db, code, log_date, member_id, category, days)


@router.post("", response_model=DailyLogOut, status_code=status.HTTP_201_CREATED)
def create_log(
    code: str,
    payload: DailyLogCreate,
    auth_payload: dict[str, Any] = Depends(require_session_auth),
    db: Session = Depends(get_db),
):
    if auth_payload.get("uid") and auth_payload.get("mid") != payload.member_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo puedes registrar actividades con tu propio perfil.",
        )
    return logService.create_log(db, code, payload)


@router.post("/{log_id}/cheer", response_model=DailyLogOut)
def cheer_log(code: str, log_id: int, db: Session = Depends(get_db)):
    return logService.cheer_log(db, code, log_id)


@router.delete("/{log_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_log(code: str, log_id: int, db: Session = Depends(get_db)):
    logService.delete_log(db, code, log_id)
