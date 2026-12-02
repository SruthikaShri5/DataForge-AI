"""
Model evaluation — cross-validation, metrics, and benchmarking.
Proper scikit-learn pipeline usage ensures no data leakage.
"""
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional, Tuple
from sklearn.model_selection import StratifiedKFold, KFold, cross_validate
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, confusion_matrix, mean_absolute_error,
    mean_squared_error, r2_score
)
from sklearn.preprocessing import LabelEncoder
import time
import logging

logger = logging.getLogger(__name__)


def evaluate_pipeline(
    pipeline,
    X: pd.DataFrame,
    y: pd.Series,
    task_type: str,
    cv_folds: int = 5,
    seed: int = 42,
) -> Dict[str, Any]:
    """
    Evaluate a pipeline using cross-validation.
    The pipeline includes preprocessing — fitting happens only on training folds.
    Returns metrics dict.
    """
    start_time = time.time()

    if task_type == "classification":
        # Encode target if needed
        le = LabelEncoder()
        y_encoded = le.fit_transform(y.astype(str))
        n_classes = len(le.classes_)
        is_binary = n_classes == 2

        # Need at least cv_folds samples per class
        from collections import Counter
        counts = Counter(y_encoded)
        min_count = min(counts.values())
        actual_folds = min(cv_folds, min_count)
        if actual_folds < 2:
            return {
                "error": f"Insufficient samples per class for cross-validation (min class count={min_count}). Use a dataset with more samples.",
                "accuracy": None, "f1": None, "precision": None, "recall": None, "roc_auc": None,
                "execution_time": 0,
            }
        cv = StratifiedKFold(n_splits=actual_folds, shuffle=True, random_state=seed)

        scoring = {
            "accuracy": "accuracy",
            "f1": "f1_weighted",
            "precision": "precision_weighted",
            "recall": "recall_weighted",
        }
        if is_binary:
            scoring["roc_auc"] = "roc_auc"

        try:
            cv_results = cross_validate(
                pipeline, X, y_encoded,
                cv=cv,
                scoring=scoring,
                return_train_score=False,
                error_score="raise",
            )

            roc_auc_val = None
            if is_binary and "test_roc_auc" in cv_results:
                raw = float(np.mean(cv_results["test_roc_auc"]))
                roc_auc_val = round(raw, 4) if not np.isnan(raw) else None

            metrics = {
                "accuracy":  round(float(np.mean(cv_results["test_accuracy"])), 4),
                "accuracy_std": round(float(np.std(cv_results["test_accuracy"])), 4),
                "f1":        round(float(np.mean(cv_results["test_f1"])), 4),
                "f1_std":    round(float(np.std(cv_results["test_f1"])), 4),
                "precision": round(float(np.mean(cv_results["test_precision"])), 4),
                "recall":    round(float(np.mean(cv_results["test_recall"])), 4),
                "roc_auc":   roc_auc_val,
                "cv_folds":  actual_folds,   # actual folds used, not requested
                "n_classes": n_classes,
                "classes":   [str(c) for c in le.classes_],
            }
        except Exception as e:
            logger.error(f"Cross-validation failed: {e}")
            metrics = {
                "error": str(e),
                "accuracy": None, "f1": None, "precision": None,
                "recall": None, "roc_auc": None,
            }

    else:  # regression
        cv = KFold(n_splits=cv_folds, shuffle=True, random_state=seed)
        scoring = {
            "neg_mae": "neg_mean_absolute_error",
            "neg_mse": "neg_mean_squared_error",
            "r2": "r2",
        }
        try:
            cv_results = cross_validate(
                pipeline, X, y,
                cv=cv,
                scoring=scoring,
                return_train_score=False,
                error_score="raise",
            )
            mae = -float(np.mean(cv_results["test_neg_mae"]))
            mse = -float(np.mean(cv_results["test_neg_mse"]))
            metrics = {
                "mae": round(mae, 4),
                "mse": round(mse, 4),
                "rmse": round(float(np.sqrt(mse)), 4),
                "r2": round(float(np.mean(cv_results["test_r2"])), 4),
                "r2_std": round(float(np.std(cv_results["test_r2"])), 4),
                "cv_folds": cv_folds,
            }
        except Exception as e:
            logger.error(f"Regression CV failed: {e}")
            metrics = {
                "error": str(e),
                "mae": None, "mse": None, "rmse": None, "r2": None,
            }

    elapsed = round(time.time() - start_time, 2)
    metrics["execution_time"] = elapsed
    return metrics


def get_primary_metric(metrics: Dict[str, Any], task_type: str) -> float:
    """Return the primary metric for pipeline comparison."""
    if task_type == "classification":
        return metrics.get("f1") or 0.0
    else:
        r2 = metrics.get("r2")
        return r2 if r2 is not None else -999.0


def compute_baseline_metrics(
    X: pd.DataFrame,
    y: pd.Series,
    task_type: str,
    numeric_features: List[str],
    categorical_features: List[str],
    seed: int = 42,
) -> Dict[str, Any]:
    """
    Compute baseline metrics with no preprocessing beyond what's needed to fit a model.
    Used for before/after comparison.
    """
    from app.ml.optimization.pipeline_builder import build_full_pipeline

    baseline_config = {
        "model": "RandomForest",
        "imputer_numeric": "median",
        "imputer_categorical": "mode",
        "scaler": "none",
        "balancing": "none",
        "feature_selection": None,
        "power_transform": False,
        "encode_categorical": True,
    }
    try:
        pipeline, _ = build_full_pipeline(
            baseline_config, numeric_features, categorical_features, task_type, seed
        )
        metrics = evaluate_pipeline(pipeline, X, y, task_type, cv_folds=3, seed=seed)
        metrics["description"] = "Baseline (no optimization)"
        return metrics
    except Exception as e:
        logger.error(f"Baseline evaluation failed: {e}")
        return {"error": str(e), "description": "Baseline evaluation failed"}
