"""
Data Risk Radar — detects ML risks from dataset fingerprint and profile.
"""
import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional
import logging

logger = logging.getLogger(__name__)


def detect_risks(
    df: pd.DataFrame,
    profile: Dict[str, Any],
    fingerprint: Dict[str, Any],
    target_column: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """
    Detect data quality and ML risks.
    Returns a list of risk objects with severity, description, and affected columns.
    """
    risks = []
    feature_stats = profile["feature_statistics"]

    # 1. Missing Data Risk
    missing_cols = [
        {"col": k, "null_pct": v["null_pct"]}
        for k, v in feature_stats.items()
        if v.get("null_pct", 0) > 0 and k != target_column
    ]
    if missing_cols:
        max_missing = max(c["null_pct"] for c in missing_cols)
        severity = "critical" if max_missing > 40 else "high" if max_missing > 20 else "moderate" if max_missing > 5 else "low"
        risks.append({
            "risk_type": "missing_data",
            "title": "Missing Values Detected",
            "severity": severity,
            "description": (
                f"{len(missing_cols)} feature(s) contain missing values. "
                f"Highest missingness: {max_missing:.1f}%. "
                f"Missing data can introduce bias and degrade model performance."
            ),
            "affected_columns": [c["col"] for c in missing_cols],
            "details": sorted(missing_cols, key=lambda x: x["null_pct"], reverse=True)[:10],
            "recommendation": "Apply appropriate imputation strategy before training.",
        })

    # 2. Duplicate Records Risk
    dup_pct = fingerprint.get("duplicate_pct", 0)
    if dup_pct > 0:
        severity = "high" if dup_pct > 5 else "moderate" if dup_pct > 1 else "low"
        risks.append({
            "risk_type": "duplicates",
            "title": "Duplicate Records Detected",
            "severity": severity,
            "description": (
                f"{fingerprint['duplicate_count']} duplicate rows found ({dup_pct:.2f}%). "
                "Duplicates can skew model evaluation and inflate performance estimates."
            ),
            "affected_columns": [],
            "details": {"count": fingerprint["duplicate_count"], "percentage": dup_pct},
            "recommendation": "Consider removing duplicate rows before training.",
        })

    # 3. Outlier Risk
    outlier_cols = [
        {"col": k, "outlier_pct": v.get("outlier_pct", 0)}
        for k, v in feature_stats.items()
        if v.get("col_type") == "numerical" and v.get("outlier_pct", 0) > 5
        and k != target_column
    ]
    if outlier_cols:
        max_outlier_pct = max(c["outlier_pct"] for c in outlier_cols)
        severity = "high" if max_outlier_pct > 20 else "moderate" if max_outlier_pct > 10 else "low"
        risks.append({
            "risk_type": "outliers",
            "title": "Outliers Detected",
            "severity": severity,
            "description": (
                f"{len(outlier_cols)} feature(s) contain notable outliers (IQR method). "
                "Outliers can distort distance-based and linear models. "
                "Not all outliers should be removed — context matters."
            ),
            "affected_columns": [c["col"] for c in outlier_cols],
            "details": sorted(outlier_cols, key=lambda x: x["outlier_pct"], reverse=True)[:10],
            "recommendation": (
                "Consider robust scaling or targeted clipping. "
                "Review outliers before removal."
            ),
        })

    # 4. Class Imbalance Risk
    target_stats = profile.get("target_statistics")
    if target_stats and target_stats.get("type") == "categorical":
        minority_ratio = target_stats.get("minority_ratio", 1.0)
        severity_label = target_stats.get("imbalance_severity", "none") if hasattr(target_stats, "get") else "none"
        # Recalculate from fingerprint
        severity_label = fingerprint.get("class_imbalance", "none")

        if severity_label in ("severe", "high", "moderate"):
            severity_map = {"severe": "critical", "high": "high", "moderate": "moderate"}
            severity = severity_map.get(severity_label, "low")
            class_dist = target_stats.get("class_distribution", {})
            risks.append({
                "risk_type": "class_imbalance",
                "title": "Class Imbalance Detected",
                "severity": severity,
                "description": (
                    f"Minority class represents only {minority_ratio*100:.1f}% of observations. "
                    f"Imbalance severity: {severity_label}. "
                    "Imbalanced classes cause models to be biased toward the majority class."
                ),
                "affected_columns": [target_column] if target_column else [],
                "details": {
                    "minority_ratio": minority_ratio,
                    "imbalance_ratio": target_stats.get("imbalance_ratio"),
                    "class_distribution": class_dist,
                    "severity": severity_label,
                },
                "recommendation": (
                    "Consider class weighting or SMOTE resampling. "
                    "Use F1/Recall rather than accuracy alone as primary metric."
                ),
            })

    # 5. Feature Redundancy Risk
    redundancy = fingerprint.get("redundancy_level", "low")
    high_corr_pairs = fingerprint.get("high_corr_pairs", 0)
    moderate_corr_pairs = fingerprint.get("moderate_corr_pairs", 0)
    corr_pairs = profile.get("correlation_pairs", [])
    top_high_corr = [p for p in corr_pairs if p["abs_correlation"] > 0.90][:5]

    if redundancy in ("moderate", "high"):
        severity = "moderate" if redundancy == "moderate" else "high"
        risks.append({
            "risk_type": "feature_redundancy",
            "title": "Feature Redundancy Detected",
            "severity": severity,
            "description": (
                f"{high_corr_pairs} highly correlated feature pairs (r > 0.90) found. "
                f"{moderate_corr_pairs} moderately correlated pairs (r > 0.70). "
                "Redundant features increase dimensionality without adding information."
            ),
            "affected_columns": list({
                col
                for p in top_high_corr
                for col in [p["feature_a"], p["feature_b"]]
            }),
            "details": {"high_correlation_pairs": top_high_corr},
            "recommendation": (
                "Consider feature selection to remove redundant features. "
                "This can improve model generalization and reduce training time."
            ),
        })

    # 6. Constant Feature Risk
    constant_cols_list = [k for k, v in feature_stats.items() if v.get("is_constant")]
    near_constant_list = [k for k, v in feature_stats.items()
                          if v.get("is_near_constant") and not v.get("is_constant")]
    if constant_cols_list or near_constant_list:
        risks.append({
            "risk_type": "constant_features",
            "title": "Constant or Near-Constant Features",
            "severity": "moderate",
            "description": (
                f"{len(constant_cols_list)} constant feature(s) and "
                f"{len(near_constant_list)} near-constant feature(s) detected. "
                "These features provide no discriminative information for ML models."
            ),
            "affected_columns": constant_cols_list + near_constant_list,
            "details": {
                "constant": constant_cols_list,
                "near_constant": near_constant_list,
            },
            "recommendation": "Remove constant features before training.",
        })

    # 7. Potential Data Leakage (heuristic — never certain)
    leakage_candidates = _detect_leakage_heuristics(
        df, feature_stats, target_column
    )
    if leakage_candidates:
        risks.append({
            "risk_type": "potential_leakage",
            "title": "Potential Data Leakage — Review Recommended",
            "severity": "high",
            "description": (
                "Certain features show unusually high correlation with the target variable, "
                "or appear to be derived from the target. "
                "This is a statistical heuristic — manual review is required. "
                "Confirmed leakage would invalidate model performance metrics."
            ),
            "affected_columns": leakage_candidates,
            "details": {"candidates": leakage_candidates},
            "recommendation": (
                "Review these features manually. "
                "Remove any features that are derived from or directly encode the target."
            ),
        })

    # 8. High Cardinality Categorical Risk
    high_card = [
        k for k, v in feature_stats.items()
        if v.get("col_type") == "categorical"
        and v.get("cardinality_ratio", 0) > 0.5
        and v.get("unique_count", 0) > 20
        and k != target_column
    ]
    if high_card:
        risks.append({
            "risk_type": "high_cardinality",
            "title": "High-Cardinality Categorical Features",
            "severity": "moderate",
            "description": (
                f"{len(high_card)} categorical feature(s) have very high cardinality. "
                "Direct one-hot encoding of these features will produce an extremely wide, sparse matrix."
            ),
            "affected_columns": high_card,
            "details": {"columns": high_card},
            "recommendation": (
                "Consider target encoding, frequency encoding, or reducing cardinality "
                "by grouping rare categories."
            ),
        })

    # 9. Skewness Risk
    skewed_cols = [
        {"col": k, "skewness": v.get("skewness", 0)}
        for k, v in feature_stats.items()
        if v.get("col_type") == "numerical"
        and abs(v.get("skewness") or 0) > 1.5
        and k != target_column
    ]
    if skewed_cols:
        risks.append({
            "risk_type": "skewed_features",
            "title": "Highly Skewed Numerical Features",
            "severity": "low",
            "description": (
                f"{len(skewed_cols)} numerical feature(s) show high skewness (|skew| > 1.5). "
                "Skewed features can reduce performance of linear and distance-based models."
            ),
            "affected_columns": [c["col"] for c in skewed_cols],
            "details": sorted(skewed_cols, key=lambda x: abs(x["skewness"]), reverse=True)[:10],
            "recommendation": "Consider log or power transformation for skewed features.",
        })

    return risks


def _detect_leakage_heuristics(
    df: pd.DataFrame,
    feature_stats: Dict[str, Any],
    target_column: Optional[str],
) -> List[str]:
    """
    Statistical heuristics for potential leakage.
    Never claims certainty — only flags for review.
    """
    if not target_column or target_column not in df.columns:
        return []

    candidates = []
    target = df[target_column]

    # Heuristic 1: columns with "target", "label", "y_", "output" in name (case-insensitive)
    suspicious_names = []
    target_lower = target_column.lower()
    for col in df.columns:
        if col == target_column:
            continue
        col_lower = col.lower()
        if any(kw in col_lower for kw in ["target", "label", "output", "result", "prediction", "y_pred"]):
            suspicious_names.append(col)

    candidates.extend(suspicious_names)

    # Heuristic 2: near-perfect correlation with target (numerical target)
    if pd.api.types.is_numeric_dtype(target):
        for col in df.columns:
            if col == target_column:
                continue
            if feature_stats.get(col, {}).get("col_type") == "numerical":
                try:
                    non_null_mask = df[col].notna() & target.notna()
                    if non_null_mask.sum() > 10:
                        corr = abs(df.loc[non_null_mask, col].corr(target[non_null_mask]))
                        if corr > 0.98 and col not in candidates:
                            candidates.append(col)
                except Exception:
                    pass

    return candidates[:5]  # Cap at 5 candidates
