import secrets
import string
from contextlib import asynccontextmanager
from datetime import date, timedelta

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, select, text
from sqlalchemy.orm import Session, selectinload

from app.config import settings
from app.database import Base, engine, get_db
from app.models import DailyLog, DuoSession, Goal, Member, Routine
from app.schemas import (
    CategoryType,
    DailyLogCreate,
    DailyLogOut,
    DayActivity,
    DuoComparisonOut,
    GoalCreate,
    GoalOut,
    GoalUpdate,
    MemberComparison,
    MemberOut,
    MemberSummary,
    PartnerAlertOut,
    RoutineCreate,
    RoutineDayStatus,
    RoutineMemberProgress,
    RoutineOut,
    SessionCreate,
    SessionJoin,
    SessionJoinResponse,
    SessionOut,
    SessionSummaryOut,
    SessionUpdate,
)

CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
DEFAULT_COLORS = ["#00A884", "#F05438"]
WEEKDAY_NAMES_ES = [
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
    "Domingo",
]


def generate_session_code(db: Session) -> str:
    for _ in range(20):
        suffix = "".join(secrets.choice(CODE_ALPHABET) for _ in range(4))
        code = f"DUO-{suffix}"
        exists = db.scalar(select(DuoSession.id).where(DuoSession.code == code))
        if not exists:
            return code
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="No se pudo generar un código de sesión único.",
    )


def get_session_or_404(db: Session, code: str) -> DuoSession:
    normalized = code.strip().upper()
    session_obj = db.scalar(
        select(DuoSession)
        .options(selectinload(DuoSession.members))
        .where(DuoSession.code == normalized)
    )
    if not session_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No existe una sesión con el código '{normalized}'.",
        )
    return session_obj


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


def ensure_schema_columns() -> None:
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    if "daily_logs" in tables:
        cols = {c["name"] for c in inspector.get_columns("daily_logs")}
        if "routine_id" not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE daily_logs ADD COLUMN routine_id INT NULL"))
    if "sessions" in tables:
        cols = {c["name"] for c in inspector.get_columns("sessions")}
        with engine.begin() as conn:
            if "start_date" not in cols:
                conn.execute(text("ALTER TABLE sessions ADD COLUMN start_date DATE NULL"))
            if "end_date" not in cols:
                conn.execute(text("ALTER TABLE sessions ADD COLUMN end_date DATE NULL"))


_db_initialized = False


def ensure_db_ready() -> None:
    global _db_initialized
    if _db_initialized:
        return
    Base.metadata.create_all(bind=engine)
    ensure_schema_columns()
    _db_initialized = True


@asynccontextmanager
async def lifespan(_: FastAPI):
    ensure_db_ready()
    yield


app = FastAPI(
    title="RitmoDuo API",
    version="1.0.0",
    description="API de seguimiento de rutina de bienestar para 2 personas.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/v1/health")
def health_check(db: Session = Depends(get_db)):
    ensure_db_ready()
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}


@app.post(
    "/api/v1/sessions",
    response_model=SessionJoinResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_session(payload: SessionCreate, db: Session = Depends(get_db)):
    if (
        payload.start_date is not None
        and payload.end_date is not None
        and payload.end_date < payload.start_date
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La fecha de fin no puede ser anterior a la fecha de inicio.",
        )

    code = generate_session_code(db)
    session_obj = DuoSession(
        code=code,
        name=payload.session_name.strip(),
        start_date=payload.start_date,
        end_date=payload.end_date,
    )
    db.add(session_obj)
    db.flush()

    member = Member(
        session_id=session_obj.id,
        name=payload.member_name.strip(),
        avatar_color=(payload.avatar_color or DEFAULT_COLORS[0]).strip(),
    )
    db.add(member)
    db.commit()
    db.refresh(session_obj)
    db.refresh(member)

    session_loaded = get_session_or_404(db, session_obj.code)
    return SessionJoinResponse(
        session=SessionOut.model_validate(session_loaded),
        member=MemberOut.model_validate(member),
    )


@app.get("/api/v1/sessions/{code}", response_model=SessionOut)
def get_session(code: str, db: Session = Depends(get_db)):
    return get_session_or_404(db, code)


@app.patch("/api/v1/sessions/{code}", response_model=SessionOut)
def update_session(code: str, payload: SessionUpdate, db: Session = Depends(get_db)):
    session_obj = get_session_or_404(db, code)
    updates = payload.model_dump(exclude_unset=True)

    new_start = updates.get("start_date", session_obj.start_date)
    new_end = updates.get("end_date", session_obj.end_date)
    if new_start is not None and new_end is not None and new_end < new_start:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La fecha de fin no puede ser anterior a la fecha de inicio.",
        )

    if "name" in updates and updates["name"]:
        session_obj.name = updates["name"].strip()
    if "start_date" in updates:
        session_obj.start_date = updates["start_date"]
    if "end_date" in updates:
        session_obj.end_date = updates["end_date"]

    db.commit()
    return get_session_or_404(db, code)


@app.post("/api/v1/sessions/{code}/join", response_model=SessionJoinResponse)
def join_session(code: str, payload: SessionJoin, db: Session = Depends(get_db)):
    session_obj = get_session_or_404(db, code)
    requested_name = payload.member_name.strip()

    for existing in session_obj.members:
        if existing.name.lower() == requested_name.lower():
            return SessionJoinResponse(
                session=SessionOut.model_validate(session_obj),
                member=MemberOut.model_validate(existing),
            )

    if len(session_obj.members) >= 2:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Esta sesión ya tiene sus 2 integrantes completos.",
        )

    fallback_color = (
        DEFAULT_COLORS[1]
        if session_obj.members and session_obj.members[0].avatar_color == DEFAULT_COLORS[0]
        else DEFAULT_COLORS[0]
    )
    member = Member(
        session_id=session_obj.id,
        name=requested_name,
        avatar_color=(payload.avatar_color or fallback_color).strip(),
    )
    db.add(member)
    db.commit()
    db.refresh(member)

    session_loaded = get_session_or_404(db, session_obj.code)
    return SessionJoinResponse(
        session=SessionOut.model_validate(session_loaded),
        member=MemberOut.model_validate(member),
    )


@app.get("/api/v1/sessions/{code}/goals", response_model=list[GoalOut])
def list_goals(
    code: str,
    include_inactive: bool = False,
    db: Session = Depends(get_db),
):
    session_obj = get_session_or_404(db, code)
    stmt = select(Goal).where(Goal.session_id == session_obj.id)
    if not include_inactive:
        stmt = stmt.where(Goal.is_active.is_(True))
    stmt = stmt.order_by(Goal.created_at.desc())
    return list(db.scalars(stmt).all())


@app.post(
    "/api/v1/sessions/{code}/goals",
    response_model=GoalOut,
    status_code=status.HTTP_201_CREATED,
)
def create_goal(code: str, payload: GoalCreate, db: Session = Depends(get_db)):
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


@app.patch("/api/v1/sessions/{code}/goals/{goal_id}", response_model=GoalOut)
def update_goal(
    code: str,
    goal_id: int,
    payload: GoalUpdate,
    db: Session = Depends(get_db),
):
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


@app.delete(
    "/api/v1/sessions/{code}/goals/{goal_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_goal(code: str, goal_id: int, db: Session = Depends(get_db)):
    session_obj = get_session_or_404(db, code)
    goal = db.scalar(
        select(Goal).where(Goal.id == goal_id, Goal.session_id == session_obj.id)
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Objetivo no encontrado.")
    db.delete(goal)
    db.commit()


@app.get("/api/v1/sessions/{code}/logs", response_model=list[DailyLogOut])
def list_logs(
    code: str,
    log_date: date | None = None,
    member_id: int | None = None,
    category: CategoryType | None = None,
    days: int = Query(default=14, ge=1, le=90),
    db: Session = Depends(get_db),
):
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


@app.post(
    "/api/v1/sessions/{code}/logs",
    response_model=DailyLogOut,
    status_code=status.HTTP_201_CREATED,
)
def create_log(code: str, payload: DailyLogCreate, db: Session = Depends(get_db)):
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


@app.post("/api/v1/sessions/{code}/logs/{log_id}/cheer", response_model=DailyLogOut)
def cheer_log(code: str, log_id: int, db: Session = Depends(get_db)):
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


@app.delete(
    "/api/v1/sessions/{code}/logs/{log_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_log(code: str, log_id: int, db: Session = Depends(get_db)):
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


def calculate_streak(active_dates: set[date], today: date) -> int:
    if not active_dates:
        return 0
    cursor = today if today in active_dates else today - timedelta(days=1)
    if cursor not in active_dates:
        return 0
    streak = 0
    while cursor in active_dates:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


@app.get("/api/v1/sessions/{code}/summary", response_model=SessionSummaryOut)
def get_summary(
    code: str,
    today: date | None = None,
    db: Session = Depends(get_db),
):
    session_obj = get_session_or_404(db, code)
    ref_today = today or date.today()
    last_7 = [ref_today - timedelta(days=offset) for offset in range(6, -1, -1)]

    all_logs = db.scalars(
        select(DailyLog)
        .where(DailyLog.session_id == session_obj.id)
        .order_by(DailyLog.log_date.asc(), DailyLog.created_at.asc())
    ).all()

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
                headline = (
                    f"¡Empate! {first.member.name} y {second.member.name} llevan "
                    f"{first.active_days} días activos y {first.total_logs} registros."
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
            headline = (
                f"{first.member.name} va adelante con {first.active_days} "
                f"{'día activo' if first.active_days == 1 else 'días activos'} y "
                f"{first.total_logs} registros ({detail})."
            )

    comparison = DuoComparisonOut(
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

    return SessionSummaryOut(
        session=SessionOut.model_validate(session_obj),
        today=ref_today,
        members_summary=members_summary,
        active_goals_count=active_goals_count,
        comparison=comparison,
    )


def parse_days_of_week(raw: str) -> list[int]:
    days = sorted({int(part) for part in raw.split(",") if part.strip().isdigit()})
    return [d for d in days if 0 <= d <= 6]


def routine_is_completed_on_day(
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


def evaluate_routines_and_alerts(
    session_obj: DuoSession,
    routines: list[Routine],
    week_logs: list[DailyLog],
    today: date,
) -> tuple[list[RoutineOut], list[PartnerAlertOut]]:
    week_start = today - timedelta(days=today.weekday())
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

                completed = routine_is_completed_on_day(
                    routine, member.id, day_date, week_logs
                )
                if completed:
                    day_status = "completed"
                elif day_date < today:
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
                elif day_date == today:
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
                            message=(
                                f"{member.name} aún no registra '{routine.title}' hoy."
                            ),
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


@app.get("/api/v1/sessions/{code}/routines", response_model=list[RoutineOut])
def list_routines(
    code: str,
    today: date | None = None,
    db: Session = Depends(get_db),
):
    session_obj = get_session_or_404(db, code)
    ref_today = today or date.today()
    week_start = ref_today - timedelta(days=ref_today.weekday())
    week_end = week_start + timedelta(days=6)

    routines = list(
        db.scalars(
            select(Routine)
            .where(Routine.session_id == session_obj.id, Routine.is_active.is_(True))
            .order_by(Routine.created_at.desc())
        ).all()
    )
    week_logs = list(
        db.scalars(
            select(DailyLog).where(
                DailyLog.session_id == session_obj.id,
                DailyLog.log_date >= week_start,
                DailyLog.log_date <= week_end,
            )
        ).all()
    )

    routine_outputs, _ = evaluate_routines_and_alerts(
        session_obj, routines, week_logs, ref_today
    )
    return routine_outputs


@app.post(
    "/api/v1/sessions/{code}/routines",
    response_model=RoutineOut,
    status_code=status.HTTP_201_CREATED,
)
def create_routine(
    code: str,
    payload: RoutineCreate,
    today: date | None = None,
    db: Session = Depends(get_db),
):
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
    week_start = ref_today - timedelta(days=ref_today.weekday())
    week_end = week_start + timedelta(days=6)
    week_logs = list(
        db.scalars(
            select(DailyLog).where(
                DailyLog.session_id == session_obj.id,
                DailyLog.log_date >= week_start,
                DailyLog.log_date <= week_end,
            )
        ).all()
    )
    routine_outputs, _ = evaluate_routines_and_alerts(
        session_obj, [routine], week_logs, ref_today
    )
    return routine_outputs[0]


@app.delete(
    "/api/v1/sessions/{code}/routines/{routine_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_routine(code: str, routine_id: int, db: Session = Depends(get_db)):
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


@app.get("/api/v1/sessions/{code}/alerts", response_model=list[PartnerAlertOut])
def list_alerts(
    code: str,
    for_member_id: int | None = None,
    today: date | None = None,
    db: Session = Depends(get_db),
):
    session_obj = get_session_or_404(db, code)
    ref_today = today or date.today()
    week_start = ref_today - timedelta(days=ref_today.weekday())
    week_end = week_start + timedelta(days=6)

    routines = list(
        db.scalars(
            select(Routine).where(
                Routine.session_id == session_obj.id, Routine.is_active.is_(True)
            )
        ).all()
    )
    week_logs = list(
        db.scalars(
            select(DailyLog).where(
                DailyLog.session_id == session_obj.id,
                DailyLog.log_date >= week_start,
                DailyLog.log_date <= week_end,
            )
        ).all()
    )

    _, alerts = evaluate_routines_and_alerts(session_obj, routines, week_logs, ref_today)
    if for_member_id is not None:
        alerts = [a for a in alerts if a.notify_member_id == for_member_id]
    return alerts
