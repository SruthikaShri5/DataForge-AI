"""
Model registry — convenience re-exports of all supported ML models.
Actual model instantiation and selection is done in pipeline_builder.py.
"""
from sklearn.linear_model import LogisticRegression, LinearRegression, Lasso, Ridge
from sklearn.ensemble import (
    RandomForestClassifier,
    RandomForestRegressor,
    GradientBoostingClassifier,
    GradientBoostingRegressor,
)
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
from sklearn.svm import SVC, SVR
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor

try:
    from xgboost import XGBClassifier, XGBRegressor  # type: ignore
    HAS_XGBOOST = True
except ImportError:
    HAS_XGBOOST = False

CLASSIFICATION_MODELS = [
    "LogisticRegression",
    "DecisionTree",
    "RandomForest",
    "GradientBoosting",
    "SVM",
    "KNN",
    *(["XGBoost"] if HAS_XGBOOST else []),
]

REGRESSION_MODELS = [
    "LinearRegression",
    "Lasso",
    "Ridge",
    "RandomForest",
    "GradientBoosting",
    *(["XGBoost"] if HAS_XGBOOST else []),
]

__all__ = [
    "LogisticRegression", "LinearRegression", "Lasso", "Ridge",
    "RandomForestClassifier", "RandomForestRegressor",
    "GradientBoostingClassifier", "GradientBoostingRegressor",
    "DecisionTreeClassifier", "DecisionTreeRegressor",
    "SVC", "SVR",
    "KNeighborsClassifier", "KNeighborsRegressor",
    "CLASSIFICATION_MODELS", "REGRESSION_MODELS",
    "HAS_XGBOOST",
]
