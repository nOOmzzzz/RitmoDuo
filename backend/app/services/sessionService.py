import secrets

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.security import create_access_token, hash_pin, verify_pin
from app.models.wellnessModels import DuoSession, Member
from app.schemas.sessionSchemas import (
    MemberAdd,
    MemberOut,
    SessionCreate,
    SessionJoin,
    SessionJoinResponse,
    SessionOut,
    SessionUpdate,
)

CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
DEFAULT_COLORS = ["#00A884", "#F05438"]


def generate_session_code(db: Session) -> str:
    for _ in range(20):
        suffix = "".join(secrets.choice(CODE_ALPHABET) for _ in range(6))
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


def create_session(db: Session, payload: SessionCreate) -> SessionJoinResponse:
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
        pin_hash=hash_pin(payload.pin),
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
    db.refresh(member)

    session_loaded = get_session_or_404(db, code)
    token = create_access_token(code, member.id)
    return SessionJoinResponse(
        session=SessionOut.model_validate(session_loaded),
        member=MemberOut.model_validate(member),
        access_token=token,
    )


def update_session(db: Session, code: str, payload: SessionUpdate) -> DuoSession:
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


def _add_or_match_member(
    db: Session, session_obj: DuoSession, member_name: str, avatar_color: str | None
) -> SessionJoinResponse:
    requested_name = member_name.strip()

    for existing in session_obj.members:
        if existing.name.lower() == requested_name.lower():
            token = create_access_token(session_obj.code, existing.id)
            return SessionJoinResponse(
                session=SessionOut.model_validate(session_obj),
                member=MemberOut.model_validate(existing),
                access_token=token,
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
        avatar_color=(avatar_color or fallback_color).strip(),
    )
    db.add(member)
    db.commit()
    db.refresh(member)

    session_loaded = get_session_or_404(db, session_obj.code)
    token = create_access_token(session_obj.code, member.id)
    return SessionJoinResponse(
        session=SessionOut.model_validate(session_loaded),
        member=MemberOut.model_validate(member),
        access_token=token,
    )


def join_session(db: Session, code: str, payload: SessionJoin) -> SessionJoinResponse:
    session_obj = get_session_or_404(db, code)
    if not verify_pin(payload.pin, session_obj.pin_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="PIN incorrecto.",
        )
    return _add_or_match_member(db, session_obj, payload.member_name, payload.avatar_color)


def add_member_authenticated(
    db: Session, code: str, payload: MemberAdd
) -> SessionJoinResponse:
    session_obj = get_session_or_404(db, code)
    return _add_or_match_member(db, session_obj, payload.member_name, payload.avatar_color)
