"""
Adaptive Optimization Engine — the core intelligence layer.
Generates candidate pipelines, evaluates them via cross-validation,
and selects the best validated pipeline.
"""
import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional, Tuple
import logging
import time
from sklearn.preprocessing import LabelEncoder

from app.ml.optimization.pipeline_builder import (
    generate_candidate_configs,
    build_full_pipeline,
)
from app.ml.evaluation.evaluator import (
    evaluate_pipeline,
    get_primary_metric,
    compute_baseline_metrics,
)
from app.ml.explainability.explainer import (
    compute_shap_importance,
    compute_tree_importance,
    explain_optimization_decisions,
)
from app.core.config import settings

logger = logging.getLogger(__name__)


def load_dataset(file_path: str, target_column: str) -> Tuple[pd.DataFrame, pd.Series]:
    """Load dataset and separate features/target."""
    df = pd.read_csv(file_path)
    df = df.drop_duplicates()

    if target_column not in df.columns:
        raise ValueError(f"Target column '{target_column}' not found in dataset")

    X = df.drop(columns=[target_column])
    y = df[target_column]

    # Drop rows where target is missing
    mask = y.notna()
    X = X[mask].reset_index(drop=True)
    y = y[mask].reset_index(drop=True)

    # Validate target
    if len(y) < 10:
        raise ValueError(f"Too few rows with non-null target (got {len(y)})")

    # Detect ID columns — only for classification (regression targets are naturally unique)
    if y.nunique() == len(y) and not pd.api.types.is_numeric_dtype(y):
        raise ValueError(
            f"Column '{target_column}' appears to be an ID column — every value is unique. "
            "Please select a meaningful target column."
        )

    # For regression: check variance
    if pd.api.types.is_numeric_dtype(y):
        if y.std() == 0:
            raise ValueError(
                f"Target column '{target_column}' has zero variance (all values are the same). "
                "Cannot train a regression model on a constant target."
            )

    # For classification: check minimum class count
    else:
        vc = y.value_counts()
        if len(vc) < 2:
            raise ValueError(
                f"Target column '{target_column}' has only one class. "
                "Classification requires at least 2 classes."
            )
        if vc.min() < 2:
            rare = vc[vc < 2].index.tolist()
            raise ValueError(
                f"Some classes in '{target_column}' have only 1 sample: {rare}. "
                "Cross-validation requires at least 2 samples per class."
            )

    return X, y


def get_feature_types(
    X: pd.DataFrame,
) -> Tuple[List[str], List[str]]:
    """Identify numeric and categorical columns."""
    numeric_features = X.select_dtypes(include=[np.number]).columns.tolist()
    categorical_features = X.select_dtypes(
        include=["object", "category"]
    ).columns.tolist()
    # Drop datetime (not yet supported in pipelines)
    return numeric_features, categorical_features


def run_optimization(
    file_path: str,
    target_column: str,
    task_type: str,
    fingerprint: Dict[str, Any],
    mode: str = "auto",
    manual_config: Optional[Dict[str, Any]] = None,
    progress_callback=None,
) -> Dict[str, Any]:
    """
    Core optimization loop.
    """
    seed = settings.RANDOM_SEED
    cv_folds = settings.CV_FOLDS

    def _progress(step: str, pct: int):
        if progress_callback:
            progress_callback(step, pct)
        logger.info(f"[Optimizer] {step} ({pct}%)")

    _progress("Loading dataset", 5)
    X, y = load_dataset(file_path, target_column)

    # ── Pre-flight validation ─────────────────────────────────────────────────
    if task_type == "classification":
        le = LabelEncoder()
        y_encoded = le.fit_transform(y.astype(str))
        n_classes = len(le.classes_)

        if n_classes < 2:
            raise ValueError(
                f"Target column '{target_column}' has only {n_classes} unique class. "
                "Classification requires at least 2 classes."
            )

        class_counts = np.bincount(y_encoded)
        min_count = int(class_counts.min())
        min_class = str(le.classes_[int(class_counts.argmin())])

        if min_count < 2:
            single = [str(le.classes_[i]) for i, c in enumerate(class_counts) if c < 2]
            raise ValueError(
                f"Target column '{target_column}' appears to be an ID or high-cardinality "
                f"column — {len(single)} class(es) have only 1 sample: "
                f"{single[:8]}{'...' if len(single)>8 else ''}.\n"
                "Cross-validation requires at least 2 samples per class.\n"
                "Fix: choose a column representing a real outcome "
                "(e.g. 'label', 'category', 'status') rather than an ID field."
            )

        if n_classes > len(y) * 0.1 and n_classes > 20:
            raise ValueError(
                f"Target column '{target_column}' has {n_classes} unique classes "
                f"({n_classes/len(y)*100:.1f}% of rows). "
                "This looks like an ID or free-text column, not a classification target.\n"
                "Fix: choose a column with a small number of meaningful categories (2–20)."
            )

        if min_count < cv_folds:
            logger.warning(
                f"Minority class '{min_class}' has only {min_count} samples. "
                f"Reducing CV folds from {cv_folds} to {min_count}."
            )
            cv_folds = max(2, min_count)

    elif task_type == "regression":
        # Use pd.to_numeric for robust check — handles object-dtype numeric columns
        numeric_y = pd.to_numeric(y, errors="coerce")
        if numeric_y.isna().sum() > len(y) * 0.1:
            raise ValueError(
                f"Target column '{target_column}' cannot be converted to numeric "
                f"(too many non-numeric values). "
                "Regression requires a numerical target. "
                "Try 'classification' instead, or choose a different column."
            )
        # Use the coerced version
        y = numeric_y.dropna()
        if len(y) < 20:
            raise ValueError(
                f"Regression target '{target_column}' has only {len(y)} valid numeric rows."
            )
        if y.nunique() < 5:
            raise ValueError(
                f"Target column '{target_column}' has only {y.nunique()} unique values. "
                "Consider using 'classification' instead of 'regression'."
            )

    # ── Minimum dataset size ──────────────────────────────────────────────────
    if len(X) < 20:
        raise ValueError(
            f"Dataset has only {len(X)} rows after removing missing targets. "
            "At least 20 rows are required for optimization."
        )

    numeric_features, categorical_features = get_feature_types(X)

    _progress("Computing baseline metrics", 15)
    baseline_metrics = compute_baseline_metrics(
        X, y, task_type, numeric_features, categorical_features, seed
    )

    # Generate candidate configurations
    _progress("Generating candidate pipelines", 25)
    if mode == "manual" and manual_config:
        candidate_configs = [manual_config]
    else:
        candidate_configs = generate_candidate_configs(fingerprint, task_type)

    _progress("Evaluating candidate pipelines", 30)
    results = []
    n = len(candidate_configs)

    for i, config in enumerate(candidate_configs):
        pct = 30 + int((i / n) * 50)
        _progress(f"Evaluating pipeline {i+1}/{n}", pct)

        try:
            pipeline, description = build_full_pipeline(
                config, numeric_features, categorical_features, task_type, seed
            )
            metrics = evaluate_pipeline(
                pipeline, X, y, task_type, cv_folds=cv_folds, seed=seed
            )
            results.append({
                "pipeline_id": i + 1,
                "config": config,
                "description": description,
                "metrics": metrics,
                "primary_metric": get_primary_metric(metrics, task_type),
                "status": "success" if "error" not in metrics else "failed",
            })
        except Exception as e:
            logger.error(f"Pipeline {i+1} failed: {e}")
            results.append({
                "pipeline_id": i + 1,
                "config": config,
                "description": {},
                "metrics": {"error": str(e)},
                "primary_metric": -999.0,
                "status": "failed",
            })

    # Filter successful results
    valid_results = [r for r in results if r["status"] == "success"]

    if not valid_results:
        raise RuntimeError("All candidate pipelines failed. Check dataset and target column.")

    _progress("Selecting best pipeline", 82)
    # Sort by primary metric descending
    valid_results.sort(key=lambda x: x["primary_metric"], reverse=True)
    best_result = valid_results[0]

    # Compute feature importance for best pipeline
    _progress("Computing feature importance", 88)
    try:
        best_pipeline, _ = build_full_pipeline(
            best_result["config"],
            numeric_features,
            categorical_features,
            task_type,
            seed,
        )
        if task_type == "classification":
            le_fit = LabelEncoder()
            y_enc = le_fit.fit_transform(y.astype(str))
            best_pipeline.fit(X, y_enc)
        else:
            best_pipeline.fit(X, y)

        importance = compute_tree_importance(
            best_pipeline, X, y, task_type, numeric_features + categorical_features, seed
        )
        # Also try SHAP
        shap_result = compute_shap_importance(
            best_pipeline, X, y, task_type, seed=seed
        )
        if "error" not in shap_result:
            importance = shap_result
    except Exception as e:
        logger.warning(f"Feature importance failed: {e}")
        importance = {"method": "unavailable", "feature_importance": {}}

    _progress("Generating explanations", 94)
    explanation = explain_optimization_decisions(
        best_result, fingerprint, valid_results, task_type
    )

    _progress("Finalizing results", 98)

    # Compute before/after comparison
    before = baseline_metrics
    after = best_result["metrics"]

    if task_type == "classification":
        improvement = {
            "f1_before": before.get("f1"),
            "f1_after": after.get("f1"),
            "f1_improvement": (
                round((after.get("f1", 0) or 0) - (before.get("f1", 0) or 0), 4)
            ),
            "accuracy_before": before.get("accuracy"),
            "accuracy_after": after.get("accuracy"),
        }
    else:
        improvement = {
            "r2_before": before.get("r2"),
            "r2_after": after.get("r2"),
            "r2_improvement": (
                round((after.get("r2", 0) or 0) - (before.get("r2", 0) or 0), 4)
            ),
            "rmse_before": before.get("rmse"),
            "rmse_after": after.get("rmse"),
        }

    _progress("Completed", 100)

    return {
        "baseline_metrics": baseline_metrics,
        "all_results": results,
        "valid_results": valid_results,
        "selected_pipeline": best_result,
        "feature_importance": importance,
        "explanation": explanation,
        "improvement": improvement,
        "n_candidates": len(candidate_configs),
        "n_valid": len(valid_results),
        "numeric_features": numeric_features,
        "categorical_features": categorical_features,
        "n_features_used": len(numeric_features) + len(categorical_features),
    }
