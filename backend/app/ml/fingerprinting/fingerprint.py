"""
Dataset Fingerprint — a compact summary of dataset characteristics.
Used for recommendation, history matching, and health scoring.
"""
import pandas as pd
import numpy as np
from typing import Dict, Any, Optional
from app.ml.profiling.profiler import profile_dataset, _imbalance_severity
import logging

logger = logging.getLogger(__name__)


def generate_fingerprint(
    df: pd.DataFrame,
    profile: Dict[str, Any],
    target_column: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Generate a Dataset Fingerprint from a DataFrame and its profile.
    All values are computed from actual data.
    """
    n_rows, n_cols = df.shape
    feature_stats = profile["feature_statistics"]
    target_stats = profile.get("target_statistics")
    summary = profile["summary"]

    # Missingness
    null_pcts = [f["null_pct"] for f in feature_stats.values()]
    missing_pct = round(sum(null_pcts) / len(null_pcts), 2) if null_pcts else 0.0
    cols_with_missing = sum(1 for p in null_pcts if p > 0)
    high_missing_cols = sum(1 for p in null_pcts if p > 30)

    # Duplicates
    duplicate_count = int(df.duplicated().sum())
    duplicate_pct = round(duplicate_count / n_rows * 100, 2) if n_rows > 0 else 0.0

    # Outliers (average over numerical columns)
    num_stats = [f for f in feature_stats.values() if f.get("col_type") == "numerical"]
    outlier_pct_values = [f.get("outlier_pct", 0) for f in num_stats if f.get("outlier_pct") is not None]
    avg_outlier_pct = round(sum(outlier_pct_values) / len(outlier_pct_values), 2) if outlier_pct_values else 0.0
    outlier_level = _level_label(avg_outlier_pct, thresholds=[5, 15, 30])

    # Skewness
    skew_values = [abs(f.get("skewness", 0) or 0) for f in num_stats]
    avg_skewness = round(sum(skew_values) / len(skew_values), 2) if skew_values else 0.0
    high_skew_cols = sum(1 for s in skew_values if s > 1.0)

    # Constant / near-constant
    constant_cols = sum(1 for f in feature_stats.values() if f.get("is_constant"))
    near_constant_cols = sum(1 for f in feature_stats.values() if f.get("is_near_constant") and not f.get("is_constant"))

    # Correlation-based redundancy
    corr_pairs = profile.get("correlation_pairs", [])
    high_corr_pairs = [p for p in corr_pairs if p["abs_correlation"] > 0.90]
    moderate_corr_pairs = [p for p in corr_pairs if 0.70 < p["abs_correlation"] <= 0.90]
    redundancy_level = (
        "high" if len(high_corr_pairs) > 2
        else "moderate" if len(moderate_corr_pairs) > 2 or len(high_corr_pairs) > 0
        else "low"
    )

    # Class imbalance
    class_imbalance = "n/a"
    minority_ratio = None
    if target_stats and target_stats.get("type") == "categorical":
        minority_ratio = target_stats.get("minority_ratio", 1.0)
        class_imbalance = _imbalance_severity(minority_ratio)

    # Cardinality
    cat_stats = [f for f in feature_stats.values() if f.get("col_type") == "categorical"]
    high_card_cols = sum(
        1 for f in cat_stats
        if f.get("cardinality_ratio", 0) > 0.5 and f.get("unique_count", 0) > 20
    )

    fp = {
        "row_count": n_rows,
        "column_count": n_cols,
        "numerical_features": summary["numerical_features"],
        "categorical_features": summary["categorical_features"],
        "datetime_features": summary["datetime_features"],
        # Missingness
        "missing_pct": missing_pct,
        "cols_with_missing": cols_with_missing,
        "high_missing_cols": high_missing_cols,
        # Duplicates
        "duplicate_count": duplicate_count,
        "duplicate_pct": duplicate_pct,
        # Outliers
        "avg_outlier_pct": avg_outlier_pct,
        "outlier_level": outlier_level,
        # Skewness
        "avg_skewness": avg_skewness,
        "high_skew_cols": high_skew_cols,
        # Constant features
        "constant_cols": constant_cols,
        "near_constant_cols": near_constant_cols,
        # Redundancy
        "redundancy_level": redundancy_level,
        "high_corr_pairs": len(high_corr_pairs),
        "moderate_corr_pairs": len(moderate_corr_pairs),
        # Class balance
        "class_imbalance": class_imbalance,
        "minority_ratio": minority_ratio,
        # Cardinality
        "high_card_cols": high_card_cols,
        # Target
        "target_column": target_column,
        "has_target": target_column is not None and target_column in df.columns,
    }

    return fp


def _level_label(value: float, thresholds: list) -> str:
    """Map a numeric value to low/moderate/high/severe."""
    if value < thresholds[0]:
        return "low"
    elif value < thresholds[1]:
        return "moderate"
    elif value < thresholds[2]:
        return "high"
    else:
        return "severe"
