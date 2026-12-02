"""
Dataset service — orchestrates profiling and analysis using SQLAlchemy.
"""
import pandas as pd
import numpy as np
from datetime import datetime
from typing import Optional
import uuid
import logging

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database.models import Dataset, DatasetProfile
from app.ml.profiling.profiler import profile_dataset
from app.ml.fingerprinting.fingerprint import generate_fingerprint
from app.ml.risk_detection.detector import detect_risks
from app.ml.risk_detection.health_score import calculate_health_score
from app.ml.optimization.recommender import generate_recommendations
from app.core.config import settings

logger = logging.getLogger(__name__)


async def analyze_dataset(
    db: AsyncSession,
    dataset_id: str,
    file_path: str,
    user_id: str,
) -> None:
    """
    Run full dataset analysis and persist results.
    Called from a background task with its own DB session.
    """
    try:
        df = pd.read_csv(file_path)

        if df.empty:
            raise ValueError("Dataset is empty")
        if len(df.columns) < 2:
            raise ValueError("Dataset must have at least 2 columns")
        if len(df) < 10:
            raise ValueError("Dataset has too few rows (minimum 10)")
        if len(df.columns) != len(set(df.columns)):
            raise ValueError("Dataset contains duplicate column names")

        # Update status
        result = await db.execute(select(Dataset).where(Dataset.id == dataset_id))
        dataset = result.scalar_one_or_none()
        if not dataset:
            return

        dataset.row_count    = len(df)
        dataset.column_count = len(df.columns)
        dataset.columns_list = list(df.columns)
        dataset.status       = "profiling"
        dataset.updated_at   = datetime.utcnow()
        await db.commit()

        # Sample for large datasets
        sample_df = df
        if len(df) > settings.MAX_ROWS_FOR_FULL_PROFILE:
            sample_df = df.sample(n=settings.SAMPLE_SIZE_FOR_LARGE, random_state=settings.RANDOM_SEED)

        target_col = dataset.target_column
        task_type  = dataset.task_type or "classification"

        profile      = profile_dataset(sample_df, target_column=target_col)
        fingerprint  = generate_fingerprint(sample_df, profile, target_column=target_col)
        risks        = detect_risks(sample_df, profile, fingerprint, target_column=target_col)
        health_score = calculate_health_score(fingerprint, profile, risks)
        recommendations = generate_recommendations(fingerprint, profile, task_type=task_type)

        feature_stats_clean = {
            col: _clean_stat(stat)
            for col, stat in profile["feature_statistics"].items()
        }

        # Upsert profile
        prof_result = await db.execute(
            select(DatasetProfile).where(DatasetProfile.dataset_id == dataset_id)
        )
        prof = prof_result.scalar_one_or_none()

        now = datetime.utcnow()
        if prof:
            prof.fingerprint       = fingerprint
            prof.health_score      = health_score
            prof.risks             = risks
            prof.feature_statistics = feature_stats_clean
            prof.target_statistics = profile.get("target_statistics")
            prof.correlation_pairs = profile.get("correlation_pairs", [])
            prof.recommendations   = recommendations
            prof.updated_at        = now
        else:
            prof = DatasetProfile(
                id=str(uuid.uuid4()),
                dataset_id=dataset_id,
                fingerprint=fingerprint,
                health_score=health_score,
                risks=risks,
                feature_statistics=feature_stats_clean,
                target_statistics=profile.get("target_statistics"),
                correlation_pairs=profile.get("correlation_pairs", []),
                recommendations=recommendations,
            )
            db.add(prof)

        dataset.status     = "ready"
        dataset.updated_at = now
        await db.commit()
        logger.info(f"Dataset {dataset_id} analysis complete")

    except Exception as e:
        logger.error(f"Dataset analysis failed for {dataset_id}: {e}", exc_info=True)
        try:
            result = await db.execute(select(Dataset).where(Dataset.id == dataset_id))
            dataset = result.scalar_one_or_none()
            if dataset:
                dataset.status        = "error"
                dataset.error_message = str(e)
                dataset.updated_at    = datetime.utcnow()
                await db.commit()
        except Exception:
            pass


def _clean_stat(stat: dict) -> dict:
    """Convert numpy types to Python native for JSON serialisation."""
    result = {}
    for k, v in stat.items():
        if isinstance(v, (np.integer,)):
            result[k] = int(v)
        elif isinstance(v, (np.floating,)):
            result[k] = float(v) if not (np.isnan(v) or np.isinf(v)) else None
        elif isinstance(v, (np.bool_,)):
            result[k] = bool(v)
        elif isinstance(v, list):
            result[k] = [str(i) for i in v]
        else:
            result[k] = v
    return result
