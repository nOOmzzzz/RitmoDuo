from datetime import date, timedelta

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.wellnessModels import DailyLog, DuoSession, Routine
from app.schemas.routineSchemas import (
    PartnerAlertOut,
    RoutineCreate,
    RoutineDayStatus,
    RoutineMemberProgress,
    RoutineOut,
)
from app.services.sessionService import get_session_or_404

WEEKDAY_NAMES_ES = [
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
    "Domingo",
]


def parse_days_of_week(raw: str) -> list[int]:
    days = sorted({int(part) for part in raw.split(",") if part.strip().isdigit()})
    return [d for d in days if 0 <= d <= 6]


def _routine_completed_on_day(
    routine: Routine,
    member_id: int,
    target_date: date,
    week_logs: list[DailyLog],
) -> bool:
    for log in week_logs:
        if log.member_id != member_id or log.log_date != target_date:
            continue
        if log.routine_id == routine.id or log.category == routine.category:
            return True
    return False


def _load_week_logs(db: Session, session_id: int, ref_today: date) -> list[DailyLog]:
    week_start = ref_today - timedelta(days=ref_today.weekday())
    week_end = week_start + timedelta(days=6)
    return list(
        db.scalars(
            select(DailyLog).where(
                DailyLog.session_id == session_id,
                DailyLog.log_date >= week_start,
                DailyLog.log_date <= week_end,
            )
        ).all()
    )


def evaluate_routines_and_alerts(
    session_obj: DuoSession,
    routines: list[Routine],
    week_logs: list[DailyLog],
    ref_today: date,
) -> tuple[list[RoutineOut], list[PartnerAlertOut]]:
    week_start = ref_today - timedelta(days=ref_today.weekday())
    week_dates = [week_start + timedelta(days=offset) for offset in range(7)]

    routine_outputs: list[RoutineOut] = []
    alerts: list[PartnerAlertOut] = []

    for routine in routines:
        scheduled_days = parse_days_of_week(routine.days_of_week)
        scheduled_set = set(scheduled_days)
        created_day = routine.created_at.date() if routine.created_at else week_start

        assigned_members = (
            [m for m in session_obj.members if m.id == routine.member_id]
            if routine.member_id is not None
            else list(session_obj.members)
        )

        progress_list: list[RoutineMemberProgress] = []
        for member in assigned_members:
            partner = next(
                (m for m in session_obj.members if m.id != member.id), None
            )
            day_statuses: list[RoutineDayStatus] = []

            for wd, day_date in enumerate(week_dates):
                if wd not in scheduled_set:
                    day_statuses.append(
                        RoutineDayStatus(
                            weekday=wd,
                            date=day_date,
                            scheduled=False,
                            status="unscheduled",
                        )
                    )
                    continue

                completed = _routine_completed_on_day(
                    routine, member.id, day_date, week_logs
                )
                if completed:
                    day_status = "completed"
                elif day_date < ref_today:
                    if day_date >= created_day:
                        day_status = "overdue"
                        day_label = WEEKDAY_NAMES_ES[wd]
                        alerts.append(
                            PartnerAlertOut(
                                id=f"{routine.id}-{member.id}-{day_date.isoformat()}",
                                routine_id=routine.id,
                                routine_title=routine.title,
                                category=routine.category,  # type: ignore[arg-type]
                                missing_member_id=member.id,
                                missing_member_name=member.name,
                                missing_member_color=member.avatar_color,
                                notify_member_id=partner.id if partner else None,
                                scheduled_date=day_date,
                                day_label=day_label,
                                severity="overdue",
                                message=(
                                    f"{member.name} no registró '{routine.title}' "
                                    f"el {day_label} ({day_date.strftime('%d/%m')})."
                                ),
                            )
                        )
                    else:
                        day_status = "unscheduled"
                elif day_date == ref_today:
                    day_status = "pending_today"
                    alerts.append(
                        PartnerAlertOut(
                            id=f"{routine.id}-{member.id}-{day_date.isoformat()}",
                            routine_id=routine.id,
                            routine_title=routine.title,
                            category=routine.category,  # type: ignore[arg-type]
                            missing_member_id=member.id,
                            missing_member_name=member.name,
                            missing_member_color=member.avatar_color,
                            notify_member_id=partner.id if partner else None,
                            scheduled_date=day_date,
                            day_label="Hoy",
                            severity="pending_today",
                            message=f"{member.name} aún no registra '{routine.title}' hoy.",
                        )
                    )
                else:
                    day_status = "upcoming"

                day_statuses.append(
                    RoutineDayStatus(
                        weekday=wd,
                        date=day_date,
                        scheduled=True,
                        status=day_status,  # type: ignore[arg-type]
                    )
                )

            progress_list.append(
                RoutineMemberProgress(
                    member_id=member.id,
                    member_name=member.name,
                    member_color=member.avatar_color,
                    days=day_statuses,
                )
            )

        routine_outputs.append(
            RoutineOut(
                id=routine.id,
                session_id=routine.session_id,
                member_id=routine.member_id,
                category=routine.category,  # type: ignore[arg-type]
                title=routine.title,
                days_of_week=scheduled_days,
                target_value=routine.target_value,
                unit=routine.unit,
                is_active=routine.is_active,
                created_at=routine.created_at,
                week_progress=progress_list,
            )
        )

    alerts.sort(key=lambda a: (0 if a.severity == "overdue" else 1, a.scheduled_date))
    return routine_outputs, alerts


def list_routines(db: Session, code: str, today: date | None = None) -> list[RoutineOut]:
    session_obj = get_session_or_404(db, code)
    ref_today = today or date.today()
    routines = list(
        db.scalars(
            select(Routine)
            .where(Routine.session_id == session_obj.id, Routine.is_active.is_(True))
            .order_by(Routine.created_at.desc())
        ).all()
    )
    week_logs = _load_week_logs(db, session_obj.id, ref_today)
    routine_outputs, _ = evaluate_routines_and_alerts(
        session_obj, routines, week_logs, ref_today
    )
    return routine_outputs


def create_routine(
    db: Session,
    code: str,
    payload: RoutineCreate,
    today: date | None = None,
) -> RoutineOut:
    session_obj = get_session_or_404(db, code)
    if payload.member_id is not None:
        member_ids = {m.id for m in session_obj.members}
        if payload.member_id not in member_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El integrante indicado no pertenece a esta sesión.",
            )

    clean_days = sorted({d for d in payload.days_of_week if 0 <= d <= 6})
    if not clean_days:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Debes seleccionar al menos un día de la semana (0=Lunes a 6=Domingo).",
        )

    routine = Routine(
        session_id=session_obj.id,
        member_id=payload.member_id,
        category=payload.category,
        title=payload.title.strip(),
        days_of_week=",".join(str(d) for d in clean_days),
        target_value=payload.target_value,
        unit=payload.unit.strip() if payload.unit else None,
    )
    db.add(routine)
    db.commit()
    db.refresh(routine)

    ref_today = today or date.today()
    week_logs = _load_week_logs(db, session_obj.id, ref_today)
    routine_outputs, _ = evaluate_routines_and_alerts(
        session_obj, [routine], week_logs, ref_today
    )
    return routine_outputs[0]


def delete_routine(db: Session, code: str, routine_id: int) -> None:
    session_obj = get_session_or_404(db, code)
    routine = db.scalar(
        select(Routine).where(
            Routine.id == routine_id, Routine.session_id == session_obj.id
        )
    )
    if not routine:
        raise HTTPException(status_code=404, detail="Rutina no encontrada.")
    db.delete(routine)
    db.commit()


def list_alerts(
    db: Session,
    code: str,
    for_member_id: int | None = None,
    today: date | None = None,
) -> list[PartnerAlertOut]:
    session_obj = get_session_or_404(db, code)
    ref_today = today or date.today()
    routines = list(
        db.scalars(
            select(Routine).where(
                Routine.session_id == session_obj.id, Routine.is_active.is_(True)
            )
        ).all()
    )
    week_logs = _load_week_logs(db, session_obj.id, ref_today)
    _, alerts = evaluate_routines_and_alerts(session_obj, routines, week_logs, ref_today)
    if for_member_id is not None:
        alerts = [a for a in alerts if a.notify_member_id == for_member_id]
    return alerts
