import os
import logging
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional
import pandas as pd
from datetime import datetime
import uuid

from app.api.deps import get_current_user
from app.database.base import get_db
from app.database.models import Dataset, DatasetProfile, User
from app.storage.file_storage import file_storage
from app.schemas.dataset import SetTaskRequest
from app.core.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/datasets", tags=["Datasets"])


async def _analyze_background(dataset_id: str, file_path: str, user_id: str):
    """Run profiling in background — uses its own DB session."""
    from app.database.base import AsyncSessionLocal
    from app.services.dataset_service import analyze_dataset
    db = AsyncSessionLocal()
    try:
        await analyze_dataset(db, dataset_id, file_path, user_id)
    except Exception as e:
        logger.error(f"Background analysis {dataset_id} failed: {e}", exc_info=True)
    finally:
        await db.close()


@router.post("/upload", status_code=201)
async def upload_dataset(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not file.filename:
        raise HTTPException(400, "No filename provided")

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(400, f"Only CSV files are supported. Got: {ext}")

    first_chunk = await file.read(64)
    if not first_chunk:
        raise HTTPException(400, "File is empty")
    await file.seek(0)

    file_path, size = await file_storage.save_upload(file, current_user.id)

    if size > settings.MAX_UPLOAD_SIZE:
        file_storage.delete_file(file_path)
        raise HTTPException(400, f"File exceeds {settings.MAX_UPLOAD_SIZE // 1048576} MB limit")

    try:
        df_check = pd.read_csv(file_path, nrows=5)
        if df_check.empty:
            file_storage.delete_file(file_path); raise HTTPException(400, "CSV has no data rows")
        if len(df_check.columns) < 2:
            file_storage.delete_file(file_path); raise HTTPException(400, "CSV must have at least 2 columns")
        cols = list(df_check.columns)
        if len(cols) != len(set(cols)):
            file_storage.delete_file(file_path); raise HTTPException(400, "CSV has duplicate column names")
    except pd.errors.ParserError as e:
        file_storage.delete_file(file_path)
        raise HTTPException(400, f"Malformed CSV: {str(e)[:100]}")

    dataset = Dataset(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        filename=os.path.basename(file_path),
        original_filename=file.filename,
        file_path=file_path,
        size=size,
        status="uploaded",
    )
    db.add(dataset)
    await db.commit()
    await db.refresh(dataset)

    background_tasks.add_task(_analyze_background, dataset.id, file_path, current_user.id)

    return {
        "id": dataset.id, "filename": file.filename,
        "size": size, "status": "uploaded",
        "message": "Dataset uploaded. Analysis started.",
    }


@router.get("")
async def list_datasets(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    skip: int = 0, limit: int = 20,
):
    result = await db.execute(
        select(Dataset)
        .where(Dataset.user_id == current_user.id)
        .order_by(Dataset.created_at.desc())
        .offset(skip).limit(limit)
    )
    datasets = result.scalars().all()
    total_res = await db.execute(
        select(func.count()).select_from(Dataset).where(Dataset.user_id == current_user.id)
    )
    total = total_res.scalar()
    return {"datasets": [_ds_dict(d) for d in datasets], "total": total}


@router.get("/{dataset_id}")
async def get_dataset(
    dataset_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    d = await _get_owned(db, dataset_id, current_user.id)
    return _ds_dict(d)


@router.get("/{dataset_id}/columns")
async def get_columns(
    dataset_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    d = await _get_owned(db, dataset_id, current_user.id)
    columns = d.columns_list or []
    if not columns:
        try:
            df = pd.read_csv(d.file_path, nrows=1)
            columns = list(df.columns)
        except Exception:
            columns = []
    return {"columns": columns}


@router.post("/{dataset_id}/task")
async def set_task(
    dataset_id: str,
    req: SetTaskRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    d = await _get_owned(db, dataset_id, current_user.id)
    if req.task_type not in ("classification", "regression"):
        raise HTTPException(400, "task_type must be classification or regression")
    if req.target_column not in (d.columns_list or []):
        raise HTTPException(400, f"Column '{req.target_column}' not found in dataset")

    # ── Pre-validate target column before saving ──────────────────────────────
    try:
        df_check = pd.read_csv(d.file_path, usecols=[req.target_column])
        col = df_check[req.target_column].dropna()

        if req.task_type == "classification":
            n_classes = col.nunique()
            n_rows = len(col)

            if n_classes < 2:
                raise HTTPException(400,
                    f"Column '{req.target_column}' has only {n_classes} unique value — "
                    "classification needs at least 2 classes.")

            if n_classes > n_rows * 0.1 and n_classes > 20:
                raise HTTPException(400,
                    f"Column '{req.target_column}' has {n_classes} unique values "
                    f"({n_classes/n_rows*100:.1f}% of rows) — this looks like an ID column. "
                    "Choose a column with fewer categories (e.g. 2–20 classes).")

            min_count = int(col.value_counts().min())
            if min_count < 2:
                few = col.value_counts()[col.value_counts() < 2].index.tolist()[:5]
                raise HTTPException(400,
                    f"Column '{req.target_column}' has classes with only 1 sample: {few}. "
                    "This is likely an ID column. "
                    "Choose a column representing a real outcome (e.g. label, status, category).")

        elif req.task_type == "regression":
            numeric_col = pd.to_numeric(col, errors="coerce")
            if numeric_col.isna().sum() > len(col) * 0.1:
                raise HTTPException(400,
                    f"Column '{req.target_column}' cannot be converted to numeric. "
                    "Regression requires a numerical target. "
                    "Try 'classification' instead or choose a numeric column.")
            if numeric_col.dropna().nunique() < 5:
                raise HTTPException(400,
                    f"Column '{req.target_column}' has only {numeric_col.dropna().nunique()} "
                    "unique values. Consider using 'classification' instead.")

    except HTTPException:
        raise
    except Exception as e:
        logger.warning(f"Target column validation could not be completed: {e}")
        # Don't silently continue — surface the error so user knows something is wrong
        raise HTTPException(500,
            f"Could not validate target column '{req.target_column}': {str(e)[:200]}. "
            "Check that the dataset file is accessible.")
    # ─────────────────────────────────────────────────────────────────────────

    d.task_type = req.task_type
    d.target_column = req.target_column
    d.status = "profiling"
    d.updated_at = datetime.utcnow()
    await db.commit()

    background_tasks.add_task(_analyze_background, d.id, d.file_path, current_user.id)
    return {"status": "ok", "message": "Task configuration saved. Re-analysis started."}


@router.get("/{dataset_id}/profile")
async def get_profile(
    dataset_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _get_owned(db, dataset_id, current_user.id)
    result = await db.execute(select(DatasetProfile).where(DatasetProfile.dataset_id == dataset_id))
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(404, "Profile not yet available. Analysis may still be running.")
    return _profile_dict(profile)


@router.get("/{dataset_id}/risks")
async def get_risks(
    dataset_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _get_owned(db, dataset_id, current_user.id)
    result = await db.execute(select(DatasetProfile).where(DatasetProfile.dataset_id == dataset_id))
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(404, "Profile not available")
    return {"risks": profile.risks, "health_score": profile.health_score}


@router.get("/{dataset_id}/recommendations")
async def get_recommendations(
    dataset_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _get_owned(db, dataset_id, current_user.id)
    result = await db.execute(select(DatasetProfile).where(DatasetProfile.dataset_id == dataset_id))
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(404, "Profile not available")
    return {"recommendations": profile.recommendations}


@router.get("/{dataset_id}/download")
async def download_dataset(
    dataset_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    d = await _get_owned(db, dataset_id, current_user.id)
    if not d.file_path or not os.path.exists(d.file_path):
        raise HTTPException(404, "File not found on server")
    return FileResponse(path=d.file_path, filename=d.original_filename, media_type="text/csv")


@router.get("/{dataset_id}/download-cleaned")
async def download_cleaned(
    dataset_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return a cleaned CSV — missing values imputed, duplicates dropped, categoricals encoded."""
    from io import StringIO
    from fastapi.responses import StreamingResponse
    from sklearn.impute import SimpleImputer
    from sklearn.preprocessing import LabelEncoder
    import numpy as np

    d = await _get_owned(db, dataset_id, current_user.id)
    if not d.file_path or not os.path.exists(d.file_path):
        raise HTTPException(404, "File not found on server")

    try:
        df = pd.read_csv(d.file_path)
        df = df.drop_duplicates()

        # Impute numeric columns with median
        num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        if num_cols:
            imp = SimpleImputer(strategy="median")
            df[num_cols] = imp.fit_transform(df[num_cols])

        # Impute categorical columns with mode
        cat_cols = df.select_dtypes(include=["object", "category"]).columns.tolist()
        for col in cat_cols:
            if df[col].isnull().any():
                df[col] = df[col].fillna(df[col].mode().iloc[0] if not df[col].mode().empty else "Unknown")

        buf = StringIO()
        df.to_csv(buf, index=False)
        buf.seek(0)
        clean_name = d.original_filename.replace(".csv", "_cleaned.csv")
        return StreamingResponse(
            iter([buf.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="{clean_name}"'},
        )
    except Exception as e:
        raise HTTPException(500, f"Cleaning failed: {str(e)}")


@router.delete("/{dataset_id}", status_code=204)
async def delete_dataset(
    dataset_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    d = await _get_owned(db, dataset_id, current_user.id)
    file_storage.delete_file(d.file_path or "")
    await db.delete(d)
    await db.commit()
    return None


# ── Helpers ───────────────────────────────────────────────────────────────────

async def _get_owned(db: AsyncSession, dataset_id: str, user_id: str) -> Dataset:
    result = await db.execute(
        select(Dataset).where(Dataset.id == dataset_id, Dataset.user_id == user_id)
    )
    d = result.scalar_one_or_none()
    if not d:
        raise HTTPException(404, "Dataset not found")
    return d


def _ds_dict(d: Dataset) -> dict:
    return {
        "id": d.id, "user_id": d.user_id,
        "filename": d.filename, "original_filename": d.original_filename,
        "size": d.size, "row_count": d.row_count, "column_count": d.column_count,
        "task_type": d.task_type, "target_column": d.target_column,
        "status": d.status, "columns": d.columns_list or [],
        "error_message": d.error_message,
        "created_at": d.created_at.isoformat() if d.created_at else None,
    }


def _profile_dict(p: DatasetProfile) -> dict:
    return {
        "id": p.id, "dataset_id": p.dataset_id,
        "fingerprint": p.fingerprint or {},
        "health_score": p.health_score or {},
        "risks": p.risks or [],
        "feature_statistics": p.feature_statistics or {},
        "target_statistics": p.target_statistics,
        "correlation_pairs": p.correlation_pairs or [],
        "recommendations": p.recommendations or [],
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }
