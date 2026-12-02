"""
Pipeline builder — constructs scikit-learn pipelines from configuration.
All preprocessing is encapsulated to prevent data leakage.
"""
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional, Tuple
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler, RobustScaler, MinMaxScaler, PowerTransformer, OneHotEncoder, LabelEncoder
from sklearn.impute import SimpleImputer, KNNImputer
from sklearn.feature_selection import SelectKBest, mutual_info_classif, mutual_info_regression, SelectFromModel
from sklearn.linear_model import LogisticRegression, LinearRegression, Lasso
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor, GradientBoostingClassifier, GradientBoostingRegressor
from sklearn.tree import DecisionTreeClassifier
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from imblearn.pipeline import Pipeline as ImbPipeline
from imblearn.over_sampling import SMOTE, ADASYN
import logging

logger = logging.getLogger(__name__)

try:
    from xgboost import XGBClassifier, XGBRegressor  # type: ignore
    HAS_XGBOOST = True
    # Verify constructor works (catches XGBoost ≥2.0 API changes)
    _test = XGBClassifier(n_estimators=1, verbosity=0)
    del _test
except Exception:
    HAS_XGBOOST = False
    XGBClassifier = None  # type: ignore
    XGBRegressor = None   # type: ignore
    logger.warning("XGBoost not available or incompatible — using RandomForest/GradientBoosting")


def get_model(model_name: str, task_type: str, seed: int = 42):
    """Return a model instance by name."""
    if task_type == "classification":
        models = {
            "LogisticRegression": LogisticRegression(max_iter=1000, random_state=seed),
            "DecisionTree": DecisionTreeClassifier(random_state=seed),
            "RandomForest": RandomForestClassifier(n_estimators=100, random_state=seed, n_jobs=-1),
            "GradientBoosting": GradientBoostingClassifier(n_estimators=100, random_state=seed),
            "SVM": SVC(probability=True, random_state=seed),
            "KNN": KNeighborsClassifier(n_neighbors=5),
        }
        if HAS_XGBOOST:
            models["XGBoost"] = XGBClassifier(
                n_estimators=100, random_state=seed,
                eval_metric="logloss", n_jobs=-1, verbosity=0
            )
    else:
        models = {
            "LinearRegression": LinearRegression(),
            "RandomForest": RandomForestRegressor(n_estimators=100, random_state=seed, n_jobs=-1),
            "GradientBoosting": GradientBoostingRegressor(n_estimators=100, random_state=seed),
        }
        if HAS_XGBOOST:
            models["XGBoost"] = XGBRegressor(
                n_estimators=100, random_state=seed, n_jobs=-1, verbosity=0
            )

    return models.get(model_name)


def build_preprocessor(
    config: Dict[str, Any],
    numeric_features: List[str],
    categorical_features: List[str],
) -> ColumnTransformer:
    """
    Build a ColumnTransformer for preprocessing.
    config keys:
      - imputer_numeric: "median" | "mean" | "knn"
      - imputer_categorical: "mode" | "constant"
      - scaler: "standard" | "robust" | "minmax" | "power"
      - encode_categorical: True/False
    """
    numeric_steps = []
    categorical_steps = []

    # Numeric imputation
    imputer_num = config.get("imputer_numeric", "median")
    if imputer_num == "knn":
        numeric_steps.append(("imputer", KNNImputer(n_neighbors=5)))
    elif imputer_num == "mean":
        numeric_steps.append(("imputer", SimpleImputer(strategy="mean")))
    else:
        numeric_steps.append(("imputer", SimpleImputer(strategy="median")))

    # Skew transformation (before scaling)
    if config.get("power_transform", False):
        numeric_steps.append(("power", PowerTransformer(method="yeo-johnson")))

    # Scaling
    scaler_name = config.get("scaler", "standard")
    if scaler_name == "robust":
        numeric_steps.append(("scaler", RobustScaler()))
    elif scaler_name == "minmax":
        numeric_steps.append(("scaler", MinMaxScaler()))
    elif scaler_name == "none":
        pass  # No scaling
    else:
        numeric_steps.append(("scaler", StandardScaler()))

    numeric_pipeline = Pipeline(numeric_steps) if numeric_steps else "passthrough"

    # Categorical imputation + encoding
    cat_imputer = config.get("imputer_categorical", "mode")
    if cat_imputer == "constant":
        categorical_steps.append(("imputer", SimpleImputer(strategy="constant", fill_value="Unknown")))
    else:
        categorical_steps.append(("imputer", SimpleImputer(strategy="most_frequent")))

    if config.get("encode_categorical", True) and categorical_features:
        categorical_steps.append((
            "encoder",
            OneHotEncoder(handle_unknown="ignore", sparse_output=False)
        ))

    categorical_pipeline = Pipeline(categorical_steps) if categorical_steps else "passthrough"

    transformers = []
    if numeric_features:
        transformers.append(("numeric", numeric_pipeline, numeric_features))
    if categorical_features:
        transformers.append(("categorical", categorical_pipeline, categorical_features))

    if not transformers:
        return "passthrough"

    return ColumnTransformer(transformers=transformers, remainder="drop")


def build_full_pipeline(
    config: Dict[str, Any],
    numeric_features: List[str],
    categorical_features: List[str],
    task_type: str,
    seed: int = 42,
) -> Tuple[Any, Dict[str, Any]]:
    """
    Build a complete ML pipeline including preprocessing, optional feature selection,
    optional SMOTE (imbalanced-learn Pipeline), and model.

    Returns (pipeline, pipeline_description).
    SMOTE is embedded within the pipeline — it is only applied to training data.
    """
    preprocessor = build_preprocessor(config, numeric_features, categorical_features)

    steps = []
    description = {
        "preprocessing": {
            "imputer_numeric": config.get("imputer_numeric", "median"),
            "imputer_categorical": config.get("imputer_categorical", "mode"),
            "scaler": config.get("scaler", "standard"),
            "power_transform": config.get("power_transform", False),
        },
        "feature_selection": None,
        "balancing": None,
        "model": config.get("model", "RandomForest"),
        "task_type": task_type,
    }

    steps.append(("preprocessor", preprocessor))

    # Feature selection (inside pipeline = no leakage)
    fs_config = config.get("feature_selection")
    if fs_config and fs_config != "none":
        n_features = config.get("n_features", 20)
        if task_type == "classification":
            score_func = mutual_info_classif
        else:
            score_func = mutual_info_regression

        if fs_config == "mutual_info":
            selector = SelectKBest(score_func=score_func, k="all")
        elif fs_config == "tree_importance":
            if task_type == "classification":
                base_est = RandomForestClassifier(n_estimators=50, random_state=seed, n_jobs=-1)
            else:
                base_est = RandomForestRegressor(n_estimators=50, random_state=seed, n_jobs=-1)
            selector = SelectFromModel(base_est, max_features=n_features)
        else:
            selector = SelectKBest(score_func=score_func, k="all")

        steps.append(("feature_selection", selector))
        description["feature_selection"] = fs_config

    # Build model
    model_name = config.get("model", "RandomForest")
    model = get_model(model_name, task_type, seed)
    if model is None:
        logger.warning(f"Model {model_name} not found, falling back to RandomForest")
        model_name = "RandomForest"
        model = get_model(model_name, task_type, seed)
        description["model"] = model_name

    # Balancing — use imbalanced-learn Pipeline to embed SMOTE in training step
    balancing = config.get("balancing", "none")
    if balancing != "none" and task_type == "classification":
        description["balancing"] = balancing

        if balancing == "smote":
            sampler = SMOTE(random_state=seed, k_neighbors=1)
        elif balancing == "adasyn":
            sampler = ADASYN(random_state=seed, n_neighbors=1)
        else:
            sampler = None

        if sampler:
            # imbalanced-learn Pipeline applies sampler only during fit
            pipeline = ImbPipeline(steps + [("sampler", sampler), ("model", model)])
        else:
            # Use class_weight for LogisticRegression / RandomForest / SVM
            model = _set_class_weight(model, config)
            steps.append(("model", model))
            pipeline = Pipeline(steps)
    else:
        steps.append(("model", model))
        pipeline = Pipeline(steps)

    return pipeline, description


def _set_class_weight(model, config: Dict[str, Any]):
    """Set class_weight='balanced' on models that support it."""
    if hasattr(model, "class_weight"):
        try:
            model.set_params(class_weight="balanced")
        except Exception:
            pass
    return model


def generate_candidate_configs(
    fingerprint: Dict[str, Any],
    task_type: str,
) -> List[Dict[str, Any]]:
    """
    Generate a set of candidate pipeline configurations based on dataset fingerprint.
    Uses intelligent pruning — does not test irrelevant combinations.
    Returns at most MAX_PIPELINES configurations.
    """
    from app.core.config import settings
    configs = []

    missing_pct = fingerprint.get("missing_pct", 0)
    outlier_level = fingerprint.get("outlier_level", "low")
    imbalance = fingerprint.get("class_imbalance", "n/a")
    redundancy = fingerprint.get("redundancy_level", "low")
    n_cols = fingerprint.get("column_count", 0)
    has_skew = fingerprint.get("high_skew_cols", 0) > 2

    # Determine imputer options
    num_imputers = ["median"]
    if missing_pct > 10:
        num_imputers.append("knn")

    # Determine scaler options
    scalers = ["standard"]
    if outlier_level in ("high", "severe"):
        scalers = ["robust", "standard"]

    # Determine balancing options
    balancing_opts = ["none"]
    if imbalance in ("severe", "high") and task_type == "classification":
        balancing_opts = ["smote", "class_weight", "none"]
    elif imbalance == "moderate" and task_type == "classification":
        balancing_opts = ["class_weight", "smote"]

    # Determine feature selection options
    fs_opts = ["none"]
    if redundancy in ("moderate", "high") or n_cols > 20:
        fs_opts = ["mutual_info", "none"]
    if n_cols > 40:
        fs_opts = ["mutual_info", "tree_importance", "none"]

    # Models to evaluate
    if task_type == "classification":
        base_models = ["RandomForest", "LogisticRegression"]
        if HAS_XGBOOST:
            base_models.append("XGBoost")
    else:
        base_models = ["RandomForest", "LinearRegression"]
        if HAS_XGBOOST:
            base_models.append("XGBoost")

    # Generate combinations (pruned)
    seen = set()
    for model in base_models:
        for balancing in balancing_opts:
            for fs in fs_opts:
                for scaler in scalers:
                    for imputer in num_imputers:
                        cfg = {
                            "model": model,
                            "imputer_numeric": imputer,
                            "imputer_categorical": "mode",
                            "scaler": scaler,
                            "balancing": balancing,
                            "feature_selection": fs if fs != "none" else None,
                            "power_transform": has_skew and scaler == "standard",
                            "encode_categorical": True,
                        }
                        key = (model, balancing, fs, scaler, imputer)
                        if key not in seen:
                            seen.add(key)
                            configs.append(cfg)
                        if len(configs) >= settings.MAX_PIPELINES:
                            break
                    if len(configs) >= settings.MAX_PIPELINES:
                        break
                if len(configs) >= settings.MAX_PIPELINES:
                    break
            if len(configs) >= settings.MAX_PIPELINES:
                break
        if len(configs) >= settings.MAX_PIPELINES:
            break

    return configs[:settings.MAX_PIPELINES]
