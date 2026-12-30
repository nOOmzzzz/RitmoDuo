from datetime import date

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.logSchemas import SessionSummaryOut
from app.schemas.sessionSchemas import (
    SessionCreate,
    SessionJoin,
    SessionJoinResponse,
    SessionOut,
    SessionUpdate,
)
from app.services import logService, sessionService

router = APIRouter(prefix="/api/v1/sessions", tags=["sessions"])


@router.post("", response_model=SessionJoinResponse, status_code=status.HTTP_201_CREATED)
def create_session(payload: SessionCreate, db: Session = Depends(get_db)):
    return sessionService.create_session(db, payload)


@router.get("/{code}", response_model=SessionOut)
def get_session(code: str, db: Session = Depends(get_db)):
    return sessionService.get_session_or_404(db, code)


@router.patch("/{code}", response_model=SessionOut)
def update_session(code: str, payload: SessionUpdate, db: Session = Depends(get_db)):
    return sessionService.update_session(db, code, payload)


@router.post("/{code}/join", response_model=SessionJoinResponse)
def join_session(code: str, payload: SessionJoin, db: Session = Depends(get_db)):
    return sessionService.join_session(db, code, payload)


@router.get("/{code}/summary", response_model=SessionSummaryOut)
def get_summary(
    code: str,
    today: date | None = None,
    db: Session = Depends(get_db),
):
    return logService.get_session_summary(db, code, today)
