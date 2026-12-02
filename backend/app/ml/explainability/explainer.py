"""
Explainability — SHAP-based feature importance and optimization decision explanations.
"""
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional
import logging

logger = logging.getLogger(__name__)

try:
    import shap
    HAS_SHAP = True
except ImportError:
    HAS_SHAP = False
    logger.warning("SHAP not available — explainability limited")

try:
    from xgboost import XGBClassifier, XGBRegressor  # type: ignore
    HAS_XGBOOST = True
except Exception:
    HAS_XGBOOST = False


def compute_shap_importance(
    pipeline,
    X: pd.DataFrame,
    y: pd.Series,
    task_type: str,
    max_samples: int = 200,
    seed: int = 42,
) -> Dict[str, Any]:
    """
    Compute SHAP feature importance.
    Returns global importance values.
    """
    if not HAS_SHAP:
        return {"error": "SHAP not installed", "feature_importance": {}}

    try:
        # Fit on full data for explainability (not for evaluation — CV handles that)
        from sklearn.preprocessing import LabelEncoder
        if task_type == "classification":
            le = LabelEncoder()
            y_enc = le.fit_transform(y.astype(str))
        else:
            y_enc = y.values

        pipeline.fit(X, y_enc)

        # Get the model step
        model = pipeline.named_steps.get("model") or pipeline.steps[-1][1]

        # Transform X through preprocessing steps
        X_transformed = X.copy()
        for name, step in pipeline.steps[:-1]:
            if hasattr(step, "transform"):
                try:
                    X_transformed = step.transform(X_transformed)
                except Exception:
                    pass

        # Sample for performance
        if hasattr(X_transformed, "shape") and X_transformed.shape[0] > max_samples:
            np.random.seed(seed)
            idx = np.random.choice(X_transformed.shape[0], max_samples, replace=False)
            X_sample = (
                X_transformed[idx] if not isinstance(X_transformed, pd.DataFrame)
                else X_transformed.iloc[idx]
            )
        else:
            X_sample = X_transformed

        # Choose explainer
        model_type = type(model).__name__
        tree_models = {
            "RandomForestClassifier", "RandomForestRegressor",
            "GradientBoostingClassifier", "GradientBoostingRegressor",
            "DecisionTreeClassifier",
        }
        if HAS_XGBOOST:
            tree_models.update({"XGBClassifier", "XGBRegressor"})

        if model_type in tree_models:
            explainer = shap.TreeExplainer(model)
            shap_values = explainer.shap_values(X_sample)
        else:
            explainer = shap.LinearExplainer(model, X_sample)
            shap_values = explainer.shap_values(X_sample)

        # For binary classification, shap_values may be a list
        if isinstance(shap_values, list):
            shap_arr = np.abs(shap_values[1]) if len(shap_values) == 2 else np.abs(shap_values[0])
        else:
            shap_arr = np.abs(shap_values)

        mean_importance = np.mean(shap_arr, axis=0)

        # Map back to real feature names via ColumnTransformer
        feature_names = _get_feature_names(pipeline, X, n_features=mean_importance.shape[0])

        importance_dict = {
            name: round(float(val), 6)
            for name, val in zip(feature_names, mean_importance)
        }
        sorted_importance = dict(
            sorted(importance_dict.items(), key=lambda x: x[1], reverse=True)[:20]
        )

        return {
            "method": "SHAP",
            "feature_importance": sorted_importance,
            "top_features": list(sorted_importance.keys())[:10],
        }

    except Exception as e:
        logger.error(f"SHAP computation failed: {e}")
        return {"error": str(e), "feature_importance": {}}


def compute_tree_importance(
    pipeline,
    X: pd.DataFrame,
    y: pd.Series,
    task_type: str,
    original_feature_names: List[str],
    seed: int = 42,
) -> Dict[str, Any]:
    """
    Fallback: tree-based feature importance when SHAP fails or is unavailable.
    """
    try:
        from sklearn.preprocessing import LabelEncoder
        if task_type == "classification":
            le = LabelEncoder()
            y_enc = le.fit_transform(y.astype(str))
        else:
            y_enc = y.values

        pipeline.fit(X, y_enc)
        model = pipeline.steps[-1][1]

        if hasattr(model, "feature_importances_"):
            importances = model.feature_importances_
            names = _get_feature_names(pipeline, X, n_features=len(importances))
            imp_dict = dict(zip(names, [round(float(v), 6) for v in importances]))
            sorted_imp = dict(sorted(imp_dict.items(), key=lambda x: x[1], reverse=True)[:20])
            return {
                "method": "Tree Feature Importance",
                "feature_importance": sorted_imp,
                "top_features": list(sorted_imp.keys())[:10],
            }
        elif hasattr(model, "coef_"):
            coefs = np.abs(model.coef_).flatten()
            names = _get_feature_names(pipeline, X, n_features=len(coefs))
            imp_dict = dict(zip(names, [round(float(v), 6) for v in coefs]))
            sorted_imp = dict(sorted(imp_dict.items(), key=lambda x: x[1], reverse=True)[:20])
            return {
                "method": "Coefficient Magnitude",
                "feature_importance": sorted_imp,
                "top_features": list(sorted_imp.keys())[:10],
            }
    except Exception as e:
        logger.error(f"Feature importance computation failed: {e}")

    return {"method": "unavailable", "feature_importance": {}, "top_features": []}


def _get_feature_names(pipeline, X: pd.DataFrame, n_features: int) -> List[str]:
    """
    Recover real feature names from a fitted ColumnTransformer pipeline.
    Falls back to generic names if introspection fails.
    """
    try:
        preprocessor = pipeline.named_steps.get("preprocessor")
        if preprocessor is None or preprocessor == "passthrough":
            return list(X.columns[:n_features])

        if hasattr(preprocessor, "get_feature_names_out"):
            raw = preprocessor.get_feature_names_out()
            names = [str(n).replace("numeric__", "").replace("categorical__", "").split("__")[-1] for n in raw]
            return names[:n_features]

        # Manual fallback for older sklearn
        names: List[str] = []
        for transformer_name, transformer, columns in preprocessor.transformers_:
            if transformer_name == "remainder":
                continue
            if isinstance(transformer, str) and transformer == "passthrough":
                names.extend(columns)
                continue
            last_step = transformer.steps[-1][1] if hasattr(transformer, "steps") else transformer
            if hasattr(last_step, "get_feature_names_out"):
                try:
                    ohe_names = last_step.get_feature_names_out(columns)
                    names.extend([str(n) for n in ohe_names])
                    continue
                except Exception:
                    pass
            names.extend(columns)

        if names:
            return names[:n_features]
    except Exception as e:
        logger.debug(f"Feature name recovery failed: {e}")

    return [f"feature_{i}" for i in range(n_features)]


def explain_optimization_decisions(
    selected_config: Dict[str, Any],
    fingerprint: Dict[str, Any],
    all_results: List[Dict[str, Any]],
    task_type: str,
) -> Dict[str, Any]:
    """
    Generate human-readable explanations for why the selected pipeline was chosen
    and why specific techniques were applied.
    All explanations are grounded in actual data characteristics.
    """
    explanations = []
    config = selected_config.get("config", {})
    metrics = selected_config.get("metrics", {})

    # Why this pipeline was selected
    best_metric = metrics.get("f1") or metrics.get("r2") or 0
    metric_name = "F1 Score" if task_type == "classification" else "R²"
    explanations.append({
        "topic": "Pipeline Selection",
        "explanation": (
            f"This pipeline was selected because it achieved the highest {metric_name} "
            f"({best_metric:.4f}) in cross-validation among {len(all_results)} candidate pipelines. "
            f"Selection is based on {metrics.get('cv_folds', 5)}-fold cross-validation to ensure "
            "the estimate generalizes beyond the training data."
        ),
    })

    # Imputation
    imputer = config.get("imputer_numeric", "median")
    missing_pct = fingerprint.get("missing_pct", 0)
    if missing_pct > 0:
        if imputer == "knn":
            imp_reason = (
                f"KNN imputation was selected because the dataset has {missing_pct:.1f}% missingness, "
                "which is high enough to benefit from pattern-based imputation."
            )
        else:
            imp_reason = (
                f"Median imputation was applied to {missing_pct:.1f}% missing numerical values. "
                "Median is preferred when outliers are present as it is robust to extreme values."
            )
        explanations.append({"topic": "Imputation Strategy", "explanation": imp_reason})

    # Scaling
    scaler = config.get("scaler", "standard")
    outlier_level = fingerprint.get("outlier_level", "low")
    if scaler == "robust":
        scale_reason = (
            f"RobustScaler was used because outlier level is '{outlier_level}'. "
            "RobustScaler uses median and IQR, making it insensitive to extreme values."
        )
    elif scaler == "standard":
        scale_reason = "StandardScaler was applied to normalize numerical features to zero mean and unit variance."
    else:
        scale_reason = f"{scaler} scaling was applied based on dataset characteristics."
    explanations.append({"topic": "Feature Scaling", "explanation": scale_reason})

    # Balancing
    balancing = config.get("balancing", "none")
    imbalance = fingerprint.get("class_imbalance", "n/a")
    minority_ratio = fingerprint.get("minority_ratio")
    if balancing != "none" and balancing is not None:
        if balancing == "smote":
            bal_reason = (
                f"SMOTE was applied because the minority class represents only "
                f"{minority_ratio*100:.1f}% of observations (imbalance severity: {imbalance}). "
                "SMOTE generates synthetic minority-class samples within the training fold only "
                "to prevent data leakage into validation."
            )
        elif balancing == "class_weight":
            bal_reason = (
                f"Class weighting was applied because imbalance severity is '{imbalance}'. "
                "The model assigns higher loss to minority-class errors without synthetic oversampling."
            )
        else:
            bal_reason = f"{balancing} was applied to address class imbalance."
        explanations.append({"topic": "Class Imbalance Handling", "explanation": bal_reason})

    # Feature selection
    fs = config.get("feature_selection")
    redundancy = fingerprint.get("redundancy_level", "low")
    n_cols = fingerprint.get("column_count", 0)
    if fs and fs != "none":
        fs_reason = (
            f"Feature selection ({fs}) was applied because feature redundancy is '{redundancy}' "
            f"and the dataset has {n_cols} features. "
            "Feature selection was performed inside the cross-validation pipeline to prevent leakage."
        )
        explanations.append({"topic": "Feature Selection", "explanation": fs_reason})

    # Compare with no-balancing pipeline if applicable
    if balancing == "smote" and task_type == "classification":
        no_balance = [
            r for r in all_results
            if r.get("config", {}).get("balancing") in ("none", "class_weight")
            and r.get("config", {}).get("model") == config.get("model")
        ]
        if no_balance:
            best_no_balance_f1 = max(r.get("metrics", {}).get("f1", 0) or 0 for r in no_balance)
            if best_metric > best_no_balance_f1:
                explanations.append({
                    "topic": "SMOTE Effectiveness",
                    "explanation": (
                        f"Pipelines using SMOTE achieved F1={best_metric:.4f} vs "
                        f"F1={best_no_balance_f1:.4f} without SMOTE — an improvement of "
                        f"{best_metric - best_no_balance_f1:.4f}. "
                        "This confirms that class balancing was beneficial for this dataset."
                    ),
                })

    return {
        "selected_pipeline": config,
        "selected_metrics": metrics,
        "explanations": explanations,
        "total_pipelines_evaluated": len(all_results),
    }
