from datetime import date

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_session_auth
from app.schemas.routineSchemas import PartnerAlertOut, RoutineCreate, RoutineOut
from app.services import routineService

router = APIRouter(
    prefix="/api/v1/sessions/{code}",
    tags=["routines"],
    dependencies=[Depends(require_session_auth)],
)


@router.get("/routines", response_model=list[RoutineOut])
def list_routines(
    code: str,
    today: date | None = None,
    db: Session = Depends(get_db),
):
    return routineService.list_routines(db, code, today)


@router.post(
    "/routines", response_model=RoutineOut, status_code=status.HTTP_201_CREATED
)
def create_routine(
    code: str,
    payload: RoutineCreate,
    today: date | None = None,
    db: Session = Depends(get_db),
):
    return routineService.create_routine(db, code, payload, today)


@router.delete("/routines/{routine_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_routine(code: str, routine_id: int, db: Session = Depends(get_db)):
    routineService.delete_routine(db, code, routine_id)


@router.get("/alerts", response_model=list[PartnerAlertOut])
def list_alerts(
    code: str,
    for_member_id: int | None = None,
    today: date | None = None,
    db: Session = Depends(get_db),
):
    return routineService.list_alerts(db, code, for_member_id, today)
