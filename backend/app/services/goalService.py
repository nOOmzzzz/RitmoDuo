from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.wellnessModels import Goal
from app.schemas.goalSchemas import GoalCreate, GoalUpdate
from app.services.sessionService import get_session_or_404


def list_goals(db: Session, code: str, include_inactive: bool = False) -> list[Goal]:
    session_obj = get_session_or_404(db, code)
    stmt = select(Goal).where(Goal.session_id == session_obj.id)
    if not include_inactive:
        stmt = stmt.where(Goal.is_active.is_(True))
    stmt = stmt.order_by(Goal.created_at.desc())
    return list(db.scalars(stmt).all())


def create_goal(db: Session, code: str, payload: GoalCreate) -> Goal:
    session_obj = get_session_or_404(db, code)
    if payload.member_id is not None:
        member_ids = {m.id for m in session_obj.members}
        if payload.member_id not in member_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El integrante indicado no pertenece a esta sesión.",
            )

    goal = Goal(
        session_id=session_obj.id,
        member_id=payload.member_id,
        category=payload.category,
        title=payload.title.strip(),
        target_value=payload.target_value,
        start_value=payload.start_value,
        unit=payload.unit.strip() if payload.unit else None,
        frequency=payload.frequency,
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


def update_goal(db: Session, code: str, goal_id: int, payload: GoalUpdate) -> Goal:
    session_obj = get_session_or_404(db, code)
    goal = db.scalar(
        select(Goal).where(Goal.id == goal_id, Goal.session_id == session_obj.id)
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Objetivo no encontrado.")

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(goal, field, value)

    db.commit()
    db.refresh(goal)
    return goal


def delete_goal(db: Session, code: str, goal_id: int) -> None:
    session_obj = get_session_or_404(db, code)
    goal = db.scalar(
        select(Goal).where(Goal.id == goal_id, Goal.session_id == session_obj.id)
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Objetivo no encontrado.")
    db.delete(goal)
    db.commit()
