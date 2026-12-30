from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import ensure_db_ready, get_db

router = APIRouter(prefix="/api/v1", tags=["health"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    ensure_db_ready()
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}
