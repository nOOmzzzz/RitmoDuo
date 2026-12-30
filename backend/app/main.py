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
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_origin_regex=r"https://.*\.vercel\.app",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(healthRouter.router)
    application.include_router(sessionRouter.router)
    application.include_router(goalRouter.router)
    application.include_router(routineRouter.router)
    application.include_router(logRouter.router)
    return application


app = create_app()
