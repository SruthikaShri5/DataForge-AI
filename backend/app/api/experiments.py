import os
import logging
import pickle
import io
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional
from datetime import datetime
import uuid

from app.api.deps import get_current_user
from app.database.base import get_db
from app.database.models import Experiment, Pipeline, Report, Dataset, User
from app.schemas.experiment import CreateExperimentRequest, WhatIfRequest, PredictRequest

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/experiments", tags=["Experiments"])


async def _run_background(experiment_id: str):
    from app.database.base import AsyncSessionLocal
    from app.services.experiment_service import run_experiment
    db = AsyncSessionLocal()
    try:
        await run_experiment(db, experiment_id)
    except Exception as e:
        logger.error(f"Background experiment {experiment_id} failed: {e}", exc_info=True)
    finally:
        await db.close()


@router.post("", status_code=201)
async def create_experiment(
    req: CreateExperimentRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify dataset ownership
    ds_result = await db.execute(
        select(Dataset).where(Dataset.id == req.dataset_id, Dataset.user_id == current_user.id)
    )
    dataset = ds_result.scalar_one_or_none()
    if not dataset:
        raise HTTPException(404, "Dataset not found or access denied")
    if not dataset.task_type or not dataset.target_column:
        raise HTTPException(400, "Set task type and target column before running an experiment")

    now = datetime.utcnow()
    exp = Experiment(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        dataset_id=req.dataset_id,
        name=req.name or f"Experiment {now.strftime('%Y-%m-%d %H:%M')}",
        mode=req.mode,
        status="queued",
        task_type=dataset.task_type,
        target_column=dataset.target_column,
        manual_config=req.manual_config,
        progress=0,
        progress_step="Queued",
    )
    db.add(exp)
    await db.commit()
    await db.refresh(exp)

    background_tasks.add_task(_run_background, exp.id)
    return _exp_dict(exp)


@router.get("")
async def list_experiments(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    dataset_id: Optional[str] = None,
    skip: int = 0, limit: int = 20,
):
    q = select(Experiment).where(Experiment.user_id == current_user.id)
    if dataset_id:
        q = q.where(Experiment.dataset_id == dataset_id)
    q = q.order_by(Experiment.created_at.desc()).offset(skip).limit(limit)

    result = await db.execute(q)
    experiments = result.scalars().all()

    count_q = select(func.count()).select_from(Experiment).where(Experiment.user_id == current_user.id)
    if dataset_id:
        count_q = count_q.where(Experiment.dataset_id == dataset_id)
    total = (await db.execute(count_q)).scalar()

    return {"experiments": [_exp_dict(e, include_results=False) for e in experiments], "total": total}


@router.get("/{experiment_id}")
async def get_experiment(
    experiment_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    exp = await _get_owned(db, experiment_id, current_user.id)
    return _exp_dict(exp)


@router.get("/{experiment_id}/status")
async def get_status(
    experiment_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    exp = await _get_owned(db, experiment_id, current_user.id)
    return {
        "id": exp.id, "status": exp.status,
        "progress": exp.progress or 0,
        "progress_step": exp.progress_step or "",
        "error_message": exp.error_message,
    }


@router.get("/{experiment_id}/pipelines")
async def get_pipelines(
    experiment_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _get_owned(db, experiment_id, current_user.id)
    result = await db.execute(
        select(Pipeline).where(Pipeline.experiment_id == experiment_id)
        .order_by(Pipeline.primary_metric.desc())
    )
    pipelines = result.scalars().all()
    return {"pipelines": [_pipeline_dict(p) for p in pipelines]}


@router.post("/{experiment_id}/what-if")
async def what_if(
    experiment_id: str,
    req: WhatIfRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    exp = await _get_owned(db, experiment_id, current_user.id)
    ds_result = await db.execute(select(Dataset).where(Dataset.id == exp.dataset_id))
    dataset = ds_result.scalar_one_or_none()
    if not dataset:
        raise HTTPException(404, "Dataset not found")

    try:
        from app.services.experiment_service import run_what_if_sync
        import asyncio
        # Use get_running_loop (not deprecated get_event_loop)
        loop = asyncio.get_running_loop()
        result = await loop.run_in_executor(
            None, lambda: run_what_if_sync(
                dataset.file_path, exp.target_column, exp.task_type,
                req.config_a, req.config_b
            )
        )
        return result
    except Exception as e:
        raise HTTPException(500, f"What-if analysis failed: {str(e)}")


@router.patch("/{experiment_id}")
async def update_experiment(
    experiment_id: str,
    body: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    exp = await _get_owned(db, experiment_id, current_user.id)
    if "name" in body and body["name"]:
        exp.name = str(body["name"])
        exp.updated_at = datetime.utcnow()
        await db.commit()
    return {"status": "ok"}


@router.post("/{experiment_id}/predict")
async def predict(
    experiment_id: str,
    req: PredictRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    exp = await _get_owned(db, experiment_id, current_user.id)
    if exp.status != "completed":
        raise HTTPException(400, "Experiment must be completed before predicting")

    ds_result = await db.execute(select(Dataset).where(Dataset.id == exp.dataset_id))
    dataset = ds_result.scalar_one_or_none()
    if not dataset:
        raise HTTPException(404, "Dataset not found")

    try:
        import asyncio
        from app.services.experiment_service import run_predict_sync
        loop = asyncio.get_running_loop()
        result = await loop.run_in_executor(
            None, lambda: run_predict_sync(
                dataset.file_path, exp.target_column, exp.task_type,
                exp.selected_pipeline["config"], req.features
            )
        )
        return result
    except Exception as e:
        raise HTTPException(500, f"Prediction failed: {str(e)}")


@router.get("/{experiment_id}/download-model")
async def download_model(
    experiment_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    exp = await _get_owned(db, experiment_id, current_user.id)
    if exp.status != "completed":
        raise HTTPException(400, "Experiment must be completed")

    ds_result = await db.execute(select(Dataset).where(Dataset.id == exp.dataset_id))
    dataset = ds_result.scalar_one_or_none()
    if not dataset:
        raise HTTPException(404, "Dataset not found")

    try:
        import asyncio
        from app.services.experiment_service import build_fitted_pipeline_sync
        loop = asyncio.get_running_loop()
        fitted = await loop.run_in_executor(
            None, lambda: build_fitted_pipeline_sync(
                dataset.file_path, exp.target_column, exp.task_type,
                exp.selected_pipeline["config"]
            )
        )
        buf = io.BytesIO(pickle.dumps(fitted))
        buf.seek(0)
        model_name = exp.selected_pipeline["config"].get("model", "model")
        filename = f"{model_name}_{experiment_id[:8]}.pkl"
        return StreamingResponse(
            buf,
            media_type="application/octet-stream",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    except Exception as e:
        raise HTTPException(500, f"Model export failed: {str(e)}")


@router.delete("/{experiment_id}", status_code=204)
async def delete_experiment(
    experiment_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    exp = await _get_owned(db, experiment_id, current_user.id)
    await db.delete(exp)
    await db.commit()
    return None


@router.get("/{experiment_id}/report")
async def get_report(
    experiment_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    exp = await _get_owned(db, experiment_id, current_user.id)
    if exp.status != "completed":
        raise HTTPException(400, "Experiment must be completed before generating a report")

    report_result = await db.execute(select(Report).where(Report.experiment_id == experiment_id))
    report = report_result.scalar_one_or_none()

    if not report or not os.path.exists(report.report_path or ""):
        ds_result = await db.execute(select(Dataset).where(Dataset.id == exp.dataset_id))
        dataset = ds_result.scalar_one_or_none()
        from app.database.models import DatasetProfile
        prof_result = await db.execute(
            select(DatasetProfile).where(DatasetProfile.dataset_id == exp.dataset_id)
        )
        profile = prof_result.scalar_one_or_none()

        # Use absolute path anchored to UPLOAD_DIR to avoid CWD issues
        from app.core.config import settings
        report_dir = os.path.abspath(os.path.join(settings.UPLOAD_DIR, "..", "reports"))
        os.makedirs(report_dir, exist_ok=True)
        report_path = os.path.join(report_dir, f"report_{experiment_id}.pdf")

        from app.reports.pdf_generator import generate_report
        import asyncio

        exp_data = _exp_dict(exp)

        # Run PDF generation in executor — it is CPU-bound and synchronous
        loop = asyncio.get_running_loop()
        await loop.run_in_executor(
            None,
            lambda: generate_report(
                experiment=exp_data,
                dataset=_ds_to_dict(dataset) if dataset else {},
                profile={
                    "fingerprint":    profile.fingerprint,
                    "health_score":   profile.health_score,
                    "risks":          profile.risks,
                    "recommendations": profile.recommendations,
                } if profile else {},
                output_path=report_path,
            )
        )

        if report:
            report.report_path = report_path
        else:
            report = Report(
                id=str(uuid.uuid4()),
                experiment_id=experiment_id,
                report_path=report_path,
            )
            db.add(report)
        await db.commit()

    return FileResponse(
        path=report.report_path,
        filename=f"dataforge_report_{experiment_id[:8]}.pdf",
        media_type="application/pdf",
    )


# ── Helpers ───────────────────────────────────────────────────────────────────

async def _get_owned(db: AsyncSession, exp_id: str, user_id: str) -> Experiment:
    result = await db.execute(
        select(Experiment).where(Experiment.id == exp_id, Experiment.user_id == user_id)
    )
    exp = result.scalar_one_or_none()
    if not exp:
        raise HTTPException(404, "Experiment not found")
    return exp


def _exp_dict(e: Experiment, include_results: bool = True) -> dict:
    d = {
        "id": e.id, "user_id": e.user_id, "dataset_id": e.dataset_id,
        "name": e.name, "mode": e.mode, "status": e.status,
        "task_type": e.task_type, "target_column": e.target_column,
        "selected_pipeline": e.selected_pipeline,
        "final_metrics": e.final_metrics,
        "baseline_metrics": e.baseline_metrics,
        "improvement": e.improvement,
        "explanation": e.explanation,
        "feature_importance": e.feature_importance,
        "historical_suggestion": e.historical_suggestion,
        "n_candidates": e.n_candidates,
        "n_valid": e.n_valid,
        "numeric_features": e.numeric_features,
        "categorical_features": e.categorical_features,
        "error_message": e.error_message,
        "progress": e.progress or 0,
        "progress_step": e.progress_step or "",
        "created_at": e.created_at.isoformat() if e.created_at else None,
        "completed_at": e.completed_at.isoformat() if e.completed_at else None,
    }
    if include_results:
        d["all_results"] = e.all_results
    return d


def _pipeline_dict(p: Pipeline) -> dict:
    return {
        "id": p.id, "experiment_id": p.experiment_id,
        "pipeline_id": p.pipeline_id,
        "preprocessing": p.preprocessing,
        "feature_selection": p.feature_selection,
        "balancing": p.balancing,
        "model": p.model,
        "metrics": p.metrics,
        "execution_time": p.execution_time,
        "status": p.status,
        "primary_metric": p.primary_metric,
    }


def _ds_to_dict(d: Dataset) -> dict:
    return {
        "id": d.id, "original_filename": d.original_filename,
        "size": d.size, "row_count": d.row_count, "column_count": d.column_count,
        "created_at": d.created_at.isoformat() if d.created_at else None,
    }
