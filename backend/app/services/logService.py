from datetime import date, timedelta

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.wellnessModels import DailyLog, DuoSession, Goal, Routine
from app.schemas.goalSchemas import CategoryType
from app.schemas.logSchemas import (
    DailyLogCreate,
    DailyLogOut,
    DayActivity,
    DuoComparisonOut,
    MemberComparison,
    MemberSummary,
    SessionSummaryOut,
)
from app.schemas.sessionSchemas import MemberOut, SessionOut
from app.services.sessionService import get_session_or_404


def serialize_log(log: DailyLog) -> DailyLogOut:
    return DailyLogOut(
        id=log.id,
        session_id=log.session_id,
        member_id=log.member_id,
        member_name=log.member.name,
        member_color=log.member.avatar_color,
        goal_id=log.goal_id,
        goal_title=log.goal.title if log.goal else None,
        routine_id=log.routine_id,
        routine_title=log.routine.title if log.routine else None,
        log_date=log.log_date,
        category=log.category,  # type: ignore[arg-type]
        title=log.title,
        value=log.value,
        unit=log.unit,
        weight_delta=log.weight_delta,
        notes=log.notes,
        cheers_count=log.cheers_count,
        created_at=log.created_at,
    )


def list_logs(
    db: Session,
    code: str,
    log_date: date | None = None,
    member_id: int | None = None,
    category: CategoryType | None = None,
    days: int = 14,
) -> list[DailyLogOut]:
    session_obj = get_session_or_404(db, code)
    stmt = (
        select(DailyLog)
        .options(
            selectinload(DailyLog.member),
            selectinload(DailyLog.goal),
            selectinload(DailyLog.routine),
        )
        .where(DailyLog.session_id == session_obj.id)
    )
    if log_date is not None:
        stmt = stmt.where(DailyLog.log_date == log_date)
    else:
        cutoff = date.today() - timedelta(days=days - 1)
        stmt = stmt.where(DailyLog.log_date >= cutoff)
    if member_id is not None:
        stmt = stmt.where(DailyLog.member_id == member_id)
    if category is not None:
        stmt = stmt.where(DailyLog.category == category)

    stmt = stmt.order_by(DailyLog.log_date.desc(), DailyLog.created_at.desc())
    logs = db.scalars(stmt).all()
    return [serialize_log(log) for log in logs]


def create_log(db: Session, code: str, payload: DailyLogCreate) -> DailyLogOut:
    session_obj = get_session_or_404(db, code)
    member_ids = {m.id for m in session_obj.members}
    if payload.member_id not in member_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El integrante indicado no pertenece a esta sesión.",
        )

    if payload.goal_id is not None:
        goal_exists = db.scalar(
            select(Goal.id).where(
                Goal.id == payload.goal_id, Goal.session_id == session_obj.id
            )
        )
        if not goal_exists:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El objetivo vinculado no pertenece a esta sesión.",
            )

    if payload.routine_id is not None:
        routine_exists = db.scalar(
            select(Routine.id).where(
                Routine.id == payload.routine_id, Routine.session_id == session_obj.id
            )
        )
        if not routine_exists:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="La rutina vinculada no pertenece a esta sesión.",
            )

    entry_date = payload.log_date or date.today()
    computed_delta = payload.weight_delta

    if payload.category == "weight" and payload.value is not None and computed_delta is None:
        prev_weight = db.scalar(
            select(DailyLog.value)
            .where(
                DailyLog.session_id == session_obj.id,
                DailyLog.member_id == payload.member_id,
                DailyLog.category == "weight",
                DailyLog.value.is_not(None),
                DailyLog.log_date <= entry_date,
            )
            .order_by(DailyLog.log_date.desc(), DailyLog.created_at.desc())
            .limit(1)
        )
        if prev_weight is not None:
            computed_delta = round(payload.value - prev_weight, 2)

    log = DailyLog(
        session_id=session_obj.id,
        member_id=payload.member_id,
        goal_id=payload.goal_id,
        routine_id=payload.routine_id,
        log_date=entry_date,
        category=payload.category,
        title=payload.title.strip(),
        value=payload.value,
        unit=payload.unit.strip() if payload.unit else None,
        weight_delta=computed_delta,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(log)
    db.commit()

    loaded = db.scalar(
        select(DailyLog)
        .options(
            selectinload(DailyLog.member),
            selectinload(DailyLog.goal),
            selectinload(DailyLog.routine),
        )
        .where(DailyLog.id == log.id)
    )
    assert loaded is not None
    return serialize_log(loaded)


def cheer_log(db: Session, code: str, log_id: int) -> DailyLogOut:
    session_obj = get_session_or_404(db, code)
    log = db.scalar(
        select(DailyLog)
        .options(
            selectinload(DailyLog.member),
            selectinload(DailyLog.goal),
            selectinload(DailyLog.routine),
        )
        .where(DailyLog.id == log_id, DailyLog.session_id == session_obj.id)
    )
    if not log:
        raise HTTPException(status_code=404, detail="Registro no encontrado.")
    log.cheers_count += 1
    db.commit()
    db.refresh(log)
    return serialize_log(log)


def delete_log(db: Session, code: str, log_id: int) -> None:
    session_obj = get_session_or_404(db, code)
    log = db.scalar(
        select(DailyLog).where(
            DailyLog.id == log_id, DailyLog.session_id == session_obj.id
        )
    )
    if not log:
        raise HTTPException(status_code=404, detail="Registro no encontrado.")
    db.delete(log)
    db.commit()


def calculate_streak(active_dates: set[date], ref_today: date) -> int:
    if not active_dates:
        return 0
    cursor = ref_today if ref_today in active_dates else ref_today - timedelta(days=1)
    if cursor not in active_dates:
        return 0
    streak = 0
    while cursor in active_dates:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


def _build_comparison(
    session_obj: DuoSession, all_logs: list[DailyLog], ref_today: date
) -> DuoComparisonOut:
    has_custom_dates = (
        session_obj.start_date is not None and session_obj.end_date is not None
    )
    period_start = session_obj.start_date or (
        session_obj.created_at.date() if session_obj.created_at else ref_today
    )
    period_end = session_obj.end_date or max(ref_today, period_start)
    if period_end < period_start:
        period_end = period_start

    total_days = max(1, (period_end - period_start).days + 1)
    if ref_today < period_start:
        elapsed_days = 0
    elif ref_today > period_end:
        elapsed_days = total_days
    else:
        elapsed_days = (ref_today - period_start).days + 1
    days_remaining = max(0, (period_end - ref_today).days)
    progress_pct = min(100, max(0, round((elapsed_days / total_days) * 100)))

    period_members: list[MemberComparison] = []
    for member in session_obj.members:
        p_logs = [
            log
            for log in all_logs
            if log.member_id == member.id
            and period_start <= log.log_date <= period_end
        ]
        active_days = len({log.log_date for log in p_logs})
        exercise_logs = sum(1 for log in p_logs if log.category == "exercise")
        nutrition_logs = sum(1 for log in p_logs if log.category == "nutrition")
        p_weights = [
            log.value
            for log in p_logs
            if log.category == "weight" and log.value is not None
        ]
        weight_change = (
            round(p_weights[-1] - p_weights[0], 2) if len(p_weights) >= 2 else None
        )
        score = active_days * 10 + len(p_logs) * 2
        period_members.append(
            MemberComparison(
                member=MemberOut.model_validate(member),
                active_days=active_days,
                total_logs=len(p_logs),
                exercise_logs=exercise_logs,
                nutrition_logs=nutrition_logs,
                weight_change=weight_change,
                score=score,
            )
        )

    leader_member_id: int | None = None
    leader_name: str | None = None
    is_tie = False
    if len(period_members) < 2:
        headline = "Agrega al segundo integrante para ver quién avanza más en el periodo."
    else:
        ranked = sorted(
            period_members,
            key=lambda m: (m.score, m.active_days, m.total_logs),
            reverse=True,
        )
        first, second = ranked[0], ranked[1]
        if first.score == second.score:
            is_tie = True
            if first.total_logs == 0:
                headline = "Aún no hay registros en este periodo. ¡Suban su primera actividad!"
            else:
                days_lbl = "día activo" if first.active_days == 1 else "días activos"
                logs_lbl = "registro" if first.total_logs == 1 else "registros"
                headline = (
                    f"¡Empate! {first.member.name} y {second.member.name} llevan "
                    f"{first.active_days} {days_lbl} y {first.total_logs} {logs_lbl}."
                )
        else:
            leader_member_id = first.member.id
            leader_name = first.member.name
            diff_days = first.active_days - second.active_days
            diff_logs = first.total_logs - second.total_logs
            if diff_days > 0:
                detail = f"{diff_days} {'día activo' if diff_days == 1 else 'días activos'} más que {second.member.name}"
            else:
                detail = f"{diff_logs} {'registro' if diff_logs == 1 else 'registros'} más que {second.member.name}"
            days_lbl = "día activo" if first.active_days == 1 else "días activos"
            logs_lbl = "registro" if first.total_logs == 1 else "registros"
            headline = (
                f"{first.member.name} va adelante con {first.active_days} {days_lbl} "
                f"y {first.total_logs} {logs_lbl} ({detail})."
            )

    return DuoComparisonOut(
        has_custom_dates=has_custom_dates,
        start_date=period_start,
        end_date=period_end,
        total_days=total_days,
        elapsed_days=elapsed_days,
        days_remaining=days_remaining,
        progress_pct=progress_pct,
        leader_member_id=leader_member_id,
        leader_name=leader_name,
        is_tie=is_tie,
        headline=headline,
        members=period_members,
    )


def get_session_summary(
    db: Session, code: str, today: date | None = None
) -> SessionSummaryOut:
    session_obj = get_session_or_404(db, code)
    ref_today = today or date.today()
    last_7 = [ref_today - timedelta(days=offset) for offset in range(6, -1, -1)]

    all_logs = list(
        db.scalars(
            select(DailyLog)
            .where(DailyLog.session_id == session_obj.id)
            .order_by(DailyLog.log_date.asc(), DailyLog.created_at.asc())
        ).all()
    )

    active_goals_count = len(
        db.scalars(
            select(Goal.id).where(
                Goal.session_id == session_obj.id, Goal.is_active.is_(True)
            )
        ).all()
    )

    members_summary: list[MemberSummary] = []
    for member in session_obj.members:
        member_logs = [log for log in all_logs if log.member_id == member.id]
        by_day: dict[date, int] = {}
        for log in member_logs:
            by_day[log.log_date] = by_day.get(log.log_date, 0) + 1

        weight_logs = [
            log
            for log in member_logs
            if log.category == "weight" and log.value is not None
        ]
        latest_weight = weight_logs[-1].value if weight_logs else None
        weight_change_total = (
            round(weight_logs[-1].value - weight_logs[0].value, 2)
            if len(weight_logs) >= 2
            and weight_logs[-1].value is not None
            and weight_logs[0].value is not None
            else None
        )

        last_7_days = [DayActivity(date=d, count=by_day.get(d, 0)) for d in last_7]
        members_summary.append(
            MemberSummary(
                member=MemberOut.model_validate(member),
                streak_days=calculate_streak(set(by_day.keys()), ref_today),
                today_logs=by_day.get(ref_today, 0),
                total_logs_7d=sum(item.count for item in last_7_days),
                latest_weight=latest_weight,
                weight_change_total=weight_change_total,
                last_7_days=last_7_days,
            )
        )

    return SessionSummaryOut(
        session=SessionOut.model_validate(session_obj),
        today=ref_today,
        members_summary=members_summary,
        active_goals_count=active_goals_count,
        comparison=_build_comparison(session_obj, all_logs, ref_today),
    )
