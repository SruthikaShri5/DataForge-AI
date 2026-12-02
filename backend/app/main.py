from fastapi import FastAPI, Request, status, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import logging
import traceback
import os

from app.core.config import settings
from app.database.base import init_db, close_db
from app.api import auth, datasets, experiments, dashboard, drift
from app.api.deps import get_current_user
from app.database.models import User

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting DataForge AI ...")
    await init_db()
    yield
    logger.info("Shutting down DataForge AI ...")
    await close_db()


app = FastAPI(
    title="DataForge AI",
    description="Adaptive Dataset Optimization & ML Readiness Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error: {exc}\n{traceback.format_exc()}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal server error occurred. Please try again."},
    )


# Routers
app.include_router(auth.router,        prefix="/api")
app.include_router(datasets.router,    prefix="/api")
app.include_router(experiments.router, prefix="/api")
app.include_router(dashboard.router,   prefix="/api")
app.include_router(drift.router,       prefix="/api")

# Serve demo datasets
_demo_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "demo_data")
if os.path.isdir(_demo_dir):
    app.mount("/demo", StaticFiles(directory=_demo_dir), name="demo")


@app.get("/api/auth/me", tags=["Authentication"])
async def me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "created_at": current_user.created_at.isoformat() if current_user.created_at else None,
    }


@app.get("/api/health", tags=["Health"])
async def health():
    return {"status": "ok", "service": "DataForge AI", "db": "SQLite"}
