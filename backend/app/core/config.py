from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    # Database — SQLite by default, swap to postgresql+asyncpg://... for production
    DATABASE_URL: str = "sqlite+aiosqlite:///./dataforge.db"

    JWT_SECRET: str = "dev-secret-change-in-production-min-32-chars"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 10080  # 7 days

    UPLOAD_DIR: str = "./uploads/datasets"
    MAX_UPLOAD_SIZE: int = 52428800  # 50 MB
    ALLOWED_EXTENSIONS: List[str] = [".csv"]

    APP_ENV: str = "development"
    CORS_ORIGINS: List[str] = ["http://localhost:5173"]

    # ML settings
    CV_FOLDS: int = 5
    MAX_PIPELINES: int = 8
    RANDOM_SEED: int = 42
    MAX_ROWS_FOR_FULL_PROFILE: int = 100000
    SAMPLE_SIZE_FOR_LARGE: int = 50000

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
