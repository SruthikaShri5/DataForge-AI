from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import pandas as pd
import numpy as np
from scipy import stats

from app.api.deps import get_current_user
from app.database.base import get_db
from app.database.models import Dataset, User
from app.storage.file_storage import file_storage

router = APIRouter(prefix="/drift", tags=["Drift Detection"])


@router.post("/{dataset_id}/compare")
async def compare_drift(
    dataset_id: str,
    new_file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Dataset).where(Dataset.id == dataset_id, Dataset.user_id == current_user.id)
    )
    dataset = result.scalar_one_or_none()
    if not dataset:
        raise HTTPException(404, "Reference dataset not found")

    tmp_path, _ = await file_storage.save_upload(new_file, current_user.id)

    try:
        ref_df = pd.read_csv(dataset.file_path)
        new_df = pd.read_csv(tmp_path)
    except Exception as e:
        file_storage.delete_file(tmp_path)
        raise HTTPException(400, f"Could not read CSV: {str(e)}")

    common_cols = [c for c in ref_df.columns if c in new_df.columns]
    if not common_cols:
        file_storage.delete_file(tmp_path)
        raise HTTPException(400, "No common columns between datasets")

    drift_results = []
    for col in common_cols:
        ref_col = ref_df[col].dropna()
        new_col = new_df[col].dropna()
        if len(ref_col) == 0 or len(new_col) == 0:
            continue

        result_item = {"feature": col, "shift": "unknown", "details": {}}

        if pd.api.types.is_numeric_dtype(ref_col):
            try:
                ks_stat, p_value = stats.ks_2samp(ref_col, new_col)
                ref_mean = float(ref_col.mean())
                new_mean = float(new_col.mean())
                ref_std  = float(ref_col.std()) + 1e-9
                mean_shift = abs(new_mean - ref_mean) / ref_std
                shift = "high" if p_value < 0.01 or mean_shift > 1.0 else "medium" if p_value < 0.05 or mean_shift > 0.5 else "low"
                result_item.update({
                    "shift": shift,
                    "details": {
                        "ks_statistic": round(ks_stat, 4), "p_value": round(p_value, 4),
                        "ref_mean": round(ref_mean, 4), "new_mean": round(new_mean, 4),
                        "normalized_mean_shift": round(mean_shift, 4),
                    },
                })
            except Exception:
                pass
        else:
            try:
                ref_counts = ref_col.value_counts(normalize=True)
                new_counts = new_col.value_counts(normalize=True)
                all_cats = set(ref_counts.index) | set(new_counts.index)
                ref_freqs = np.array([ref_counts.get(c, 0) for c in all_cats])
                new_freqs = np.array([new_counts.get(c, 0) for c in all_cats])
                m = (ref_freqs + new_freqs) / 2
                js_div = float((
                    np.sum(ref_freqs * np.log(ref_freqs / (m + 1e-9) + 1e-9)) +
                    np.sum(new_freqs * np.log(new_freqs / (m + 1e-9) + 1e-9))
                ) / 2)
                new_cats = list(set(new_counts.index) - set(ref_counts.index))[:5]
                shift = "high" if js_div > 0.2 or len(new_cats) > 3 else "medium" if js_div > 0.05 else "low"
                result_item.update({
                    "shift": shift,
                    "details": {
                        "js_divergence": round(js_div, 4),
                        "ref_unique_cats": int(ref_col.nunique()),
                        "new_unique_cats": int(new_col.nunique()),
                        "new_categories": new_cats,
                    },
                })
            except Exception:
                pass

        drift_results.append(result_item)

    file_storage.delete_file(tmp_path)

    high_drift   = sum(1 for r in drift_results if r["shift"] == "high")
    medium_drift = sum(1 for r in drift_results if r["shift"] == "medium")

    return {
        "reference_dataset": dataset.original_filename,
        "new_dataset": new_file.filename,
        "features_compared": len(drift_results),
        "has_significant_drift": high_drift > 0 or medium_drift > 2,
        "summary": {
            "high_shift": high_drift, "medium_shift": medium_drift,
            "low_shift": sum(1 for r in drift_results if r["shift"] == "low"),
        },
        "feature_drift": sorted(drift_results,
            key=lambda x: {"high": 2, "medium": 1, "low": 0, "unknown": -1}.get(x["shift"], -1),
            reverse=True),
        "warning": (
            "Potential Distribution Shift Detected — Review Recommended"
            if high_drift > 0 or medium_drift > 2
            else "No significant distribution shift detected"
        ),
    }
