from collections.abc import Generator
import ssl

import certifi
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings


class Base(DeclarativeBase):
    pass


db_url = settings.effective_database_url
connect_args: dict = {}

if db_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
elif settings.use_tls:
    ssl_ctx = ssl.create_default_context(cafile=certifi.where())
    ssl_ctx.check_hostname = True
    ssl_ctx.verify_mode = ssl.CERT_REQUIRED
    connect_args = {"ssl": ssl_ctx}

engine = create_engine(
    db_url,
    pool_pre_ping=True,
    pool_recycle=280,
    connect_args=connect_args,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
