from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_session_auth
from app.schemas.goalSchemas import GoalCreate, GoalOut, GoalUpdate
from app.services import goalService

router = APIRouter(
    prefix="/api/v1/sessions/{code}/goals",
    tags=["goals"],
    dependencies=[Depends(require_session_auth)],
)


@router.get("", response_model=list[GoalOut])
def list_goals(
    code: str,
    include_inactive: bool = False,
    db: Session = Depends(get_db),
):
    return goalService.list_goals(db, code, include_inactive)


@router.post("", response_model=GoalOut, status_code=status.HTTP_201_CREATED)
def create_goal(code: str, payload: GoalCreate, db: Session = Depends(get_db)):
    return goalService.create_goal(db, code, payload)


@router.patch("/{goal_id}", response_model=GoalOut)
def update_goal(
    code: str,
    goal_id: int,
    payload: GoalUpdate,
    db: Session = Depends(get_db),
):
    return goalService.update_goal(db, code, goal_id, payload)


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_goal(code: str, goal_id: int, db: Session = Depends(get_db)):
    goalService.delete_goal(db, code, goal_id)
