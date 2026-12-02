"""
Dataset profiler — computes feature-level statistics.
"""
import pandas as pd
import numpy as np
from scipy import stats
from typing import Dict, Any, Optional
import logging

logger = logging.getLogger(__name__)


def profile_dataset(df: pd.DataFrame, target_column: Optional[str] = None) -> Dict[str, Any]:
    """
    Compute comprehensive feature-level statistics.
    Returns a dict with keys: feature_statistics, target_statistics, summary.
    """
    feature_stats = {}
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    categorical_cols = df.select_dtypes(include=["object", "category"]).columns.tolist()
    datetime_cols = df.select_dtypes(include=["datetime64"]).columns.tolist()

    for col in df.columns:
        series = df[col]
        n = len(series)
        null_count = int(series.isnull().sum())
        null_pct = round(null_count / n * 100, 2) if n > 0 else 0.0
        unique_count = int(series.nunique())
        cardinality_ratio = round(unique_count / n, 4) if n > 0 else 0.0

        col_type = "unknown"
        if col in numeric_cols:
            col_type = "numerical"
        elif col in categorical_cols:
            col_type = "categorical"
        elif col in datetime_cols:
            col_type = "datetime"

        stat = {
            "name": col,
            "dtype": str(series.dtype),
            "col_type": col_type,
            "count": n,
            "null_count": null_count,
            "null_pct": null_pct,
            "unique_count": unique_count,
            "cardinality_ratio": cardinality_ratio,
        }

        if col_type == "numerical":
            non_null = series.dropna()
            if len(non_null) > 0:
                stat.update({
                    "mean": _safe_float(non_null.mean()),
                    "median": _safe_float(non_null.median()),
                    "std": _safe_float(non_null.std()),
                    "min": _safe_float(non_null.min()),
                    "max": _safe_float(non_null.max()),
                    "q25": _safe_float(non_null.quantile(0.25)),
                    "q75": _safe_float(non_null.quantile(0.75)),
                    "skewness": _safe_float(float(stats.skew(non_null))),
                    "kurtosis": _safe_float(float(stats.kurtosis(non_null))),
                    "outlier_count": _count_outliers_iqr(non_null),
                    "outlier_pct": round(
                        _count_outliers_iqr(non_null) / len(non_null) * 100, 2
                    ) if len(non_null) > 0 else 0,
                    "is_constant": bool(non_null.nunique() <= 1),
                    "is_near_constant": bool(
                        non_null.value_counts(normalize=True).iloc[0] > 0.95
                        if non_null.nunique() > 0 else False
                    ),
                })
            else:
                stat.update({
                    "mean": None, "median": None, "std": None,
                    "min": None, "max": None, "q25": None, "q75": None,
                    "skewness": None, "kurtosis": None,
                    "outlier_count": 0, "outlier_pct": 0.0,
                    "is_constant": True, "is_near_constant": True,
                })
        elif col_type == "categorical":
            vc = series.value_counts()
            top_value = str(vc.index[0]) if len(vc) > 0 else None
            top_freq = int(vc.iloc[0]) if len(vc) > 0 else 0
            top_freq_pct = round(top_freq / n * 100, 2) if n > 0 else 0
            stat.update({
                "top_value": top_value,
                "top_freq": top_freq,
                "top_freq_pct": top_freq_pct,
                "is_constant": bool(unique_count <= 1),
                "is_near_constant": bool(top_freq_pct > 95),
                "sample_values": [str(v) for v in series.dropna().unique()[:5].tolist()],
            })

        feature_stats[col] = stat

    # Target statistics
    target_stats = None
    if target_column and target_column in df.columns:
        target_stats = _compute_target_stats(df[target_column])

    # Correlation matrix for numeric columns (top pairs)
    correlation_pairs = []
    if len(numeric_cols) >= 2:
        try:
            corr_matrix = df[numeric_cols].corr(numeric_only=True)
            pairs = []
            for i in range(len(corr_matrix.columns)):
                for j in range(i + 1, len(corr_matrix.columns)):
                    c1 = corr_matrix.columns[i]
                    c2 = corr_matrix.columns[j]
                    val = corr_matrix.iloc[i, j]
                    if not np.isnan(val):
                        pairs.append({
                            "feature_a": c1,
                            "feature_b": c2,
                            "correlation": round(float(val), 4),
                            "abs_correlation": round(abs(float(val)), 4),
                        })
            correlation_pairs = sorted(pairs, key=lambda x: x["abs_correlation"], reverse=True)[:20]
        except Exception as e:
            logger.warning(f"Correlation computation failed: {e}")

    return {
        "feature_statistics": feature_stats,
        "target_statistics": target_stats,
        "correlation_pairs": correlation_pairs,
        "summary": {
            "total_features": len(df.columns),
            "numerical_features": len(numeric_cols),
            "categorical_features": len(categorical_cols),
            "datetime_features": len(datetime_cols),
        },
    }


def _safe_float(val) -> Optional[float]:
    try:
        f = float(val)
        if np.isnan(f) or np.isinf(f):
            return None
        return round(f, 6)
    except (TypeError, ValueError):
        return None


def _count_outliers_iqr(series: pd.Series) -> int:
    """Count outliers using IQR method."""
    q1 = series.quantile(0.25)
    q3 = series.quantile(0.75)
    iqr = q3 - q1
    if iqr == 0:
        return 0
    lower = q1 - 1.5 * iqr
    upper = q3 + 1.5 * iqr
    return int(((series < lower) | (series > upper)).sum())


def _compute_target_stats(series: pd.Series) -> Dict[str, Any]:
    """Compute target column statistics."""
    n = len(series)
    null_count = int(series.isnull().sum())

    # Treat as categorical if: dtype is object/category, OR integer with low cardinality (≤20 unique values)
    unique_count = int(series.nunique())
    is_categorical = (
        series.dtype == object
        or hasattr(series.dtype, 'categories')
        or (pd.api.types.is_integer_dtype(series) and unique_count <= 20)
    )

    if not is_categorical and pd.api.types.is_numeric_dtype(series):
        non_null = series.dropna()
        return {
            "type": "numerical",
            "count": n,
            "null_count": null_count,
            "unique_count": unique_count,
            "mean": _safe_float(non_null.mean()),
            "std": _safe_float(non_null.std()),
            "min": _safe_float(non_null.min()),
            "max": _safe_float(non_null.max()),
            "skewness": _safe_float(float(stats.skew(non_null))) if len(non_null) > 1 else None,
        }
    else:
        vc = series.value_counts()
        class_dist = {str(k): int(v) for k, v in vc.items()}
        minority_count = int(vc.min()) if len(vc) > 0 else 0
        majority_count = int(vc.max()) if len(vc) > 0 else 0
        minority_ratio = round(minority_count / n, 4) if n > 0 else 0
        imbalance_ratio = round(majority_count / minority_count, 2) if minority_count > 0 else float("inf")

        return {
            "type": "categorical",
            "count": n,
            "null_count": null_count,
            "num_classes": unique_count,
            "class_distribution": class_dist,
            "minority_ratio": minority_ratio,
            "imbalance_ratio": imbalance_ratio,
            "is_imbalanced": minority_ratio < 0.3,
            "imbalance_severity": _imbalance_severity(minority_ratio),
        }


def _imbalance_severity(minority_ratio: float) -> str:
    if minority_ratio < 0.05:
        return "severe"
    elif minority_ratio < 0.15:
        return "high"
    elif minority_ratio < 0.3:
        return "moderate"
    else:
        return "none"
