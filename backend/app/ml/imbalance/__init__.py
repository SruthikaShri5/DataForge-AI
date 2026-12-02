"""
Class imbalance handling utilities.
SMOTE and ADASYN are applied inside the imbalanced-learn Pipeline
in pipeline_builder.py so they only operate on training folds.
This module re-exports samplers for convenience.
"""
try:
    from imblearn.over_sampling import SMOTE, ADASYN
    from imblearn.under_sampling import RandomUnderSampler
    from imblearn.pipeline import Pipeline as ImbPipeline

    __all__ = ["SMOTE", "ADASYN", "RandomUnderSampler", "ImbPipeline"]
except ImportError:
    # imbalanced-learn not installed — graceful degradation
    __all__ = []
