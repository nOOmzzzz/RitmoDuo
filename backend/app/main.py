from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import ensure_db_ready
from app.routers import (
    goalRouter,
    healthRouter,
    logRouter,
    routineRouter,
    sessionRouter,
    workspaceRouter,
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    ensure_db_ready()
    yield


def create_app() -> FastAPI:
    application = FastAPI(
        title="RitmoDuo API",
        version="1.0.0",
        description="API de seguimiento de rutina de bienestar para 2 personas.",
        docs_url=None if settings.is_production else "/docs",
        redoc_url=None if settings.is_production else "/redoc",
        openapi_url=None if settings.is_production else "/openapi.json",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    application.include_router(healthRouter.router)
    application.include_router(workspaceRouter.router)
    application.include_router(sessionRouter.router)
    application.include_router(goalRouter.router)
    application.include_router(routineRouter.router)
    application.include_router(logRouter.router)
    return application


app = create_app()
