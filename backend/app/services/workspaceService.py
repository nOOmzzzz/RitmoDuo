from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.security import hash_pin, verify_pin
from app.models.wellnessModels import DuoSession, Member
from app.schemas.sessionSchemas import MemberOut, SessionOut
from app.schemas.workspaceSchemas import (
    LegacyClaimIn,
    LegacyPreviewIn,
    LegacyPreviewOut,
    WorkspaceCreateIn,
    WorkspaceJoinIn,
    WorkspaceStatusOut,
)
from app.services.sessionService import (
    DEFAULT_COLORS,
    generate_session_code,
    get_session_or_404,
)


def _get_linked_member(db: Session, auth_user_id: str) -> Member | None:
    return db.scalar(
        select(Member)
        .options(selectinload(Member.session).selectinload(DuoSession.members))
        .where(Member.auth_user_id == auth_user_id)
    )


def get_workspace_for_user(db: Session, auth_user_id: str) -> WorkspaceStatusOut:
    member = _get_linked_member(db, auth_user_id)
    if not member or not member.session:
        return WorkspaceStatusOut(linked=False)
    return WorkspaceStatusOut(
        linked=True,
        session=SessionOut.model_validate(member.session),
        member=MemberOut.model_validate(member),
    )


def create_workspace_for_user(
    db: Session,
    auth_user_id: str,
    fallback_name: str,
    payload: WorkspaceCreateIn,
) -> WorkspaceStatusOut:
    if _get_linked_member(db, auth_user_id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Tu cuenta ya está vinculada a un espacio.",
        )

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

    display_name = (payload.member_name or fallback_name or "Integrante 1").strip()
    member = Member(
        session_id=session_obj.id,
        auth_user_id=auth_user_id,
        name=display_name,
        avatar_color=(payload.avatar_color or DEFAULT_COLORS[0]).strip(),
    )
    db.add(member)
    db.commit()

    loaded_session = get_session_or_404(db, code)
    db.refresh(member)
    return WorkspaceStatusOut(
        linked=True,
        session=SessionOut.model_validate(loaded_session),
        member=MemberOut.model_validate(member),
    )


def join_workspace_for_user(
    db: Session,
    auth_user_id: str,
    fallback_name: str,
    payload: WorkspaceJoinIn,
) -> WorkspaceStatusOut:
    if _get_linked_member(db, auth_user_id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Tu cuenta ya está vinculada a un espacio.",
        )

    session_obj = get_session_or_404(db, payload.code)
    if not verify_pin(payload.pin, session_obj.pin_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="PIN de invitación incorrecto.",
        )

    # If a 2nd placeholder member was pre-added without an account, link to it if name matches
    display_name = (payload.member_name or fallback_name or "Integrante 2").strip()
    for existing in session_obj.members:
        if existing.auth_user_id is None and existing.name.lower() == display_name.lower():
            existing.auth_user_id = auth_user_id
            db.commit()
            loaded_session = get_session_or_404(db, session_obj.code)
            db.refresh(existing)
            return WorkspaceStatusOut(
                linked=True,
                session=SessionOut.model_validate(loaded_session),
                member=MemberOut.model_validate(existing),
            )

    if len(session_obj.members) >= 2:
        has_unclaimed = any(m.auth_user_id is None for m in session_obj.members)
        if has_unclaimed:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    "Este espacio ya tiene 2 perfiles creados. Si uno es tuyo, usa "
                    "'Migrar espacio anterior' para reclamar tu perfil."
                ),
            )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Este espacio ya está cerrado con sus 2 cuentas vinculadas.",
        )

    fallback_color = (
        DEFAULT_COLORS[1]
        if session_obj.members and session_obj.members[0].avatar_color == DEFAULT_COLORS[0]
        else DEFAULT_COLORS[0]
    )
    member = Member(
        session_id=session_obj.id,
        auth_user_id=auth_user_id,
        name=display_name,
        avatar_color=(payload.avatar_color or fallback_color).strip(),
    )
    db.add(member)
    db.commit()

    loaded_session = get_session_or_404(db, session_obj.code)
    db.refresh(member)
    return WorkspaceStatusOut(
        linked=True,
        session=SessionOut.model_validate(loaded_session),
        member=MemberOut.model_validate(member),
    )


def preview_legacy_session(
    db: Session, auth_user_id: str, payload: LegacyPreviewIn
) -> LegacyPreviewOut:
    if _get_linked_member(db, auth_user_id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Tu cuenta ya está vinculada a un espacio.",
        )

    session_obj = get_session_or_404(db, payload.code)
    if session_obj.pin_hash and not verify_pin(payload.pin, session_obj.pin_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="PIN del espacio anterior incorrecto.",
        )

    unclaimed = [
        MemberOut.model_validate(m)
        for m in session_obj.members
        if m.auth_user_id is None
    ]
    if not unclaimed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Este espacio ya fue migrado por sus 2 integrantes y está cerrado.",
        )

    return LegacyPreviewOut(
        code=session_obj.code,
        session_name=session_obj.name,
        unclaimed_members=unclaimed,
    )


def claim_legacy_member(
    db: Session, auth_user_id: str, payload: LegacyClaimIn
) -> WorkspaceStatusOut:
    if _get_linked_member(db, auth_user_id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Tu cuenta ya está vinculada a un espacio.",
        )

    session_obj = get_session_or_404(db, payload.code)
    if session_obj.pin_hash and not verify_pin(payload.pin, session_obj.pin_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="PIN del espacio anterior incorrecto.",
        )

    target_member = next(
        (m for m in session_obj.members if m.id == payload.member_id), None
    )
    if not target_member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="El perfil seleccionado no existe en este espacio.",
        )
    if target_member.auth_user_id is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Este perfil ya fue reclamado por una cuenta.",
        )

    target_member.auth_user_id = auth_user_id
    db.commit()

    loaded_session = get_session_or_404(db, session_obj.code)
    db.refresh(target_member)
    return WorkspaceStatusOut(
        linked=True,
        session=SessionOut.model_validate(loaded_session),
        member=MemberOut.model_validate(target_member),
    )
