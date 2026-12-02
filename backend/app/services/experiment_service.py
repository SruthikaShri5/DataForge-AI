"""
Experiment service — manages optimization lifecycle using SQLAlchemy.
"""
import uuid
import logging
import asyncio
import functools
from datetime import datetime
from typing import Dict, Any, List

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database.models import Experiment, Pipeline, Dataset, OptimizationHistory
from app.core.config import settings

logger = logging.getLogger(__name__)


async def run_experiment(db: AsyncSession, experiment_id: str) -> None:
    """
    Execute optimization in background.
    The db session is held for the full duration — acceptable for SQLite.
    For PostgreSQL, split into shorter-lived sessions.
    """
    result = await db.execute(select(Experiment).where(Experiment.id == experiment_id))
    exp = result.scalar_one_or_none()
    if not exp:
        logger.error(f"Experiment {experiment_id} not found")
        return

    ds_result = await db.execute(select(Dataset).where(Dataset.id == exp.dataset_id))
    dataset = ds_result.scalar_one_or_none()

    from app.database.models import DatasetProfile
    prof_result = await db.execute(
        select(DatasetProfile).where(DatasetProfile.dataset_id == exp.dataset_id)
    )
    profile_doc = prof_result.scalar_one_or_none()

    if not dataset or not profile_doc:
        await _fail(db, exp, "Dataset or profile not found")
        return

    exp.status = "running"
    exp.progress = 0
    exp.progress_step = "Starting..."
    exp.updated_at = datetime.utcnow()
    await db.commit()

    # ── Thread-safe progress updates via event loop ───────────────────────────
    # Use experiment_id (not the shared db session) to open fresh sessions
    # from the worker thread — avoids cross-thread session conflicts.
    loop = asyncio.get_running_loop()

    def _sync_progress_callback(step: str, pct: int):
        """Called from worker thread — opens its own session to avoid conflicts."""
        asyncio.run_coroutine_threadsafe(
            _update_progress_by_id(experiment_id, step, pct), loop
        )

    try:
        fingerprint = profile_doc.fingerprint or {}

        # Historical suggestions
        hist_result = await db.execute(
            select(OptimizationHistory)
            .where(OptimizationHistory.user_id == exp.user_id)
            .order_by(OptimizationHistory.created_at.desc())
            .limit(50)
        )
        history = [
            {
                "fingerprint": h.fingerprint,
                "selected_config": h.selected_config,
                "primary_metric": h.primary_metric,
                "task_type": h.task_type,
            }
            for h in hist_result.scalars().all()
        ]

        historical_suggestion = None
        if history:
            from app.ml.optimization.history_recommender import generate_historical_suggestions
            historical_suggestion = generate_historical_suggestions(fingerprint, history)

        from app.ml.optimization.optimizer import run_optimization

        # Run CPU-bound optimization in a thread pool (doesn't block event loop)
        opt_result = await loop.run_in_executor(
            None,
            functools.partial(
                run_optimization,
                file_path=dataset.file_path,
                target_column=exp.target_column,
                task_type=exp.task_type,
                fingerprint=fingerprint,
                mode=exp.mode,
                manual_config=exp.manual_config,
                progress_callback=_sync_progress_callback,
            ),
        )

        now = datetime.utcnow()
        exp.status                = "completed"
        exp.progress              = 100
        exp.progress_step         = "Completed"
        exp.selected_pipeline     = opt_result["selected_pipeline"]
        exp.final_metrics         = opt_result["selected_pipeline"]["metrics"]
        exp.baseline_metrics      = opt_result["baseline_metrics"]
        exp.all_results           = opt_result["all_results"]
        exp.improvement           = opt_result["improvement"]
        exp.explanation           = opt_result["explanation"]
        exp.feature_importance    = opt_result["feature_importance"]
        exp.historical_suggestion = historical_suggestion
        exp.n_candidates          = opt_result["n_candidates"]
        exp.n_valid               = opt_result["n_valid"]
        exp.numeric_features      = opt_result["numeric_features"]
        exp.categorical_features  = opt_result["categorical_features"]
        exp.completed_at          = now
        exp.updated_at            = now
        await db.commit()

        # Save to optimization history
        best = opt_result.get("selected_pipeline", {})
        hist_entry = OptimizationHistory(
            id=str(uuid.uuid4()),
            user_id=exp.user_id,
            dataset_id=exp.dataset_id,
            fingerprint=fingerprint,
            selected_config=best.get("config", {}),
            primary_metric=best.get("primary_metric", 0),
            task_type=exp.task_type,
        )
        db.add(hist_entry)

        # Save individual pipelines
        for r in opt_result.get("all_results", []):
            desc    = r.get("description", {})
            metrics = r.get("metrics", {})
            pipe = Pipeline(
                id=str(uuid.uuid4()),
                experiment_id=experiment_id,
                pipeline_id=r.get("pipeline_id"),
                preprocessing=desc.get("preprocessing", {}),
                feature_selection=desc.get("feature_selection"),
                balancing=r.get("config", {}).get("balancing", "none"),
                model=desc.get("model", ""),
                metrics=metrics,
                execution_time=metrics.get("execution_time"),
                status=r.get("status", "unknown"),
                primary_metric=r.get("primary_metric"),
            )
            db.add(pipe)

        await db.commit()
        logger.info(f"Experiment {experiment_id} completed successfully")

    except Exception as e:
        logger.error(f"Experiment {experiment_id} failed: {e}", exc_info=True)
        await _fail(db, exp, str(e))


async def _update_progress_by_id(experiment_id: str, step: str, pct: int):
    """Open a fresh session for progress update — safe to call from any context."""
    from app.database.base import AsyncSessionLocal
    db = AsyncSessionLocal()
    try:
        result = await db.execute(select(Experiment).where(Experiment.id == experiment_id))
        exp = result.scalar_one_or_none()
        if exp:
            exp.progress = pct
            exp.progress_step = step
            exp.updated_at = datetime.utcnow()
            await db.commit()
    except Exception as e:
        logger.warning(f"Progress update failed (non-critical): {e}")
    finally:
        await db.close()


async def _update_progress(db: AsyncSession, exp: Experiment, step: str, pct: int):
    """Update progress in DB — called from thread via run_coroutine_threadsafe."""
    try:
        exp.progress      = pct
        exp.progress_step = step
        exp.updated_at    = datetime.utcnow()
        await db.commit()
    except Exception as e:
        logger.warning(f"Progress update failed (non-critical): {e}")


async def _fail(db: AsyncSession, exp: Experiment, error: str):
    """Mark experiment as failed — rollback first to clear any dirty session state."""
    try:
        await db.rollback()
        exp.status        = "failed"
        exp.error_message = str(error)[:2000]  # Truncate very long errors
        exp.updated_at    = datetime.utcnow()
        await db.commit()
    except Exception as e:
        logger.error(f"Failed to save experiment failure state: {e}")


def build_fitted_pipeline_sync(
    file_path: str,
    target_column: str,
    task_type: str,
    config: Dict[str, Any],
):
    """Build and fit the best pipeline on the full dataset — for model export and prediction."""
    from app.ml.optimization.optimizer import load_dataset, get_feature_types
    from app.ml.optimization.pipeline_builder import build_full_pipeline
    from sklearn.preprocessing import LabelEncoder

    X, y = load_dataset(file_path, target_column)
    numeric_features, categorical_features = get_feature_types(X)
    seed = settings.RANDOM_SEED
    pipeline, _ = build_full_pipeline(config, numeric_features, categorical_features, task_type, seed)
    if task_type == "classification":
        le = LabelEncoder()
        y_enc = le.fit_transform(y.astype(str))
        pipeline.fit(X, y_enc)
        pipeline._label_encoder = le
    else:
        pipeline.fit(X, y)
    return pipeline


def run_predict_sync(
    file_path: str,
    target_column: str,
    task_type: str,
    config: Dict[str, Any],
    features: Dict[str, Any],
) -> Dict[str, Any]:
    """Fit best pipeline on full data, predict on a single input row."""
    import pandas as pd
    pipeline = build_fitted_pipeline_sync(file_path, target_column, task_type, config)
    row = pd.DataFrame([features])

    if task_type == "classification":
        le = getattr(pipeline, "_label_encoder", None)
        pred_enc = pipeline.predict(row)[0]
        prediction = le.inverse_transform([pred_enc])[0] if le else str(pred_enc)
        proba = None
        if hasattr(pipeline, "predict_proba"):
            try:
                proba_arr = pipeline.predict_proba(row)[0]
                classes = le.classes_.tolist() if le else list(range(len(proba_arr)))
                proba = {str(c): round(float(p), 4) for c, p in zip(classes, proba_arr)}
            except Exception:
                pass
        return {"prediction": str(prediction), "probabilities": proba, "task_type": task_type}
    else:
        pred = float(pipeline.predict(row)[0])
        return {"prediction": round(pred, 4), "probabilities": None, "task_type": task_type}


def run_what_if_sync(
    file_path: str,
    target_column: str,
    task_type: str,
    config_a: Dict[str, Any],
    config_b: Dict[str, Any],
) -> Dict[str, Any]:
    """Synchronous what-if comparison — called via run_in_executor."""
    from app.ml.optimization.optimizer import load_dataset, get_feature_types
    from app.ml.optimization.pipeline_builder import build_full_pipeline
    from app.ml.evaluation.evaluator import evaluate_pipeline, get_primary_metric

    X, y = load_dataset(file_path, target_column)
    numeric_features, categorical_features = get_feature_types(X)
    seed = settings.RANDOM_SEED

    results: Dict[str, Any] = {}
    for label, cfg in [("config_a", config_a), ("config_b", config_b)]:
        try:
            pipeline, desc = build_full_pipeline(
                cfg, numeric_features, categorical_features, task_type, seed
            )
            metrics = evaluate_pipeline(pipeline, X, y, task_type, cv_folds=3, seed=seed)
            results[label] = {
                "config": cfg, "description": desc,
                "metrics": metrics, "status": "success",
            }
        except Exception as e:
            results[label] = {
                "config": cfg,
                "metrics": {"error": str(e)},
                "status": "failed",
            }

    score_a = get_primary_metric(results["config_a"]["metrics"], task_type)
    score_b = get_primary_metric(results["config_b"]["metrics"], task_type)
    delta   = round(score_b - score_a, 4)
    metric_name = "F1 Score" if task_type == "classification" else "R²"

    return {
        "config_a": results["config_a"],
        "config_b": results["config_b"],
        "comparison": {
            "metric_name": metric_name,
            "score_a": score_a,
            "score_b": score_b,
            "delta": delta,
            "winner": "B" if delta > 0 else ("A" if delta < 0 else "Tie"),
        },
    }
