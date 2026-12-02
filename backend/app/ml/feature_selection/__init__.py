"""
Feature selection utilities.
Used by pipeline_builder.py via SelectKBest and SelectFromModel.
This module re-exports the key selectors for convenience.
"""
from sklearn.feature_selection import (
    SelectKBest,
    SelectFromModel,
    mutual_info_classif,
    mutual_info_regression,
    f_classif,
    f_regression,
)

__all__ = [
    "SelectKBest",
    "SelectFromModel",
    "mutual_info_classif",
    "mutual_info_regression",
    "f_classif",
    "f_regression",
]
