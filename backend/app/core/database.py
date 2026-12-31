from collections.abc import Generator
import ssl

import certifi
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    pass


def _build_connect_args(db_url: str) -> dict:
    if db_url.startswith("sqlite"):
        return {"check_same_thread": False}
    if settings.use_tls:
        ssl_ctx = ssl.create_default_context(cafile=certifi.where())
        ssl_ctx.check_hostname = True
        ssl_ctx.verify_mode = ssl.CERT_REQUIRED
        return {"ssl": ssl_ctx}
    return {}


db_url = settings.effective_database_url

engine = create_engine(
    db_url,
    pool_pre_ping=True,
    pool_recycle=280,
    connect_args=_build_connect_args(db_url),
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

_schema_ready = False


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
            if "pin_hash" not in cols:
                conn.execute(text("ALTER TABLE sessions ADD COLUMN pin_hash VARCHAR(255) NULL"))
    if "members" in tables:
        cols = {c["name"] for c in inspector.get_columns("members")}
        if "auth_user_id" not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE members ADD COLUMN auth_user_id VARCHAR(64) NULL"))
                conn.execute(text("CREATE UNIQUE INDEX ix_members_auth_user_id ON members (auth_user_id)"))


def ensure_db_ready() -> None:
    global _schema_ready
    if _schema_ready:
        return
    Base.metadata.create_all(bind=engine)
    ensure_schema_columns()
    _schema_ready = True


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
