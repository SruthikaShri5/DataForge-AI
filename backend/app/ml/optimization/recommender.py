"""
Optimization Recommendation Engine.
Analyzes dataset fingerprint to recommend appropriate preprocessing techniques.
Every recommendation is grounded in actual dataset characteristics.
"""
from typing import Dict, Any, List, Optional
import logging

logger = logging.getLogger(__name__)


def generate_recommendations(
    fingerprint: Dict[str, Any],
    profile: Dict[str, Any],
    task_type: str = "classification",
) -> List[Dict[str, Any]]:
    """
    Generate prioritized preprocessing recommendations based on dataset characteristics.
    Returns a list of recommendation objects with problem, technique, reason, and risks.
    """
    recommendations = []
    feature_stats = profile.get("feature_statistics", {})

    # --- Missing Values ---
    missing_num_cols = [
        k for k, v in feature_stats.items()
        if v.get("col_type") == "numerical" and v.get("null_pct", 0) > 0
    ]
    missing_cat_cols = [
        k for k, v in feature_stats.items()
        if v.get("col_type") == "categorical" and v.get("null_pct", 0) > 0
    ]
    missing_pct = fingerprint.get("missing_pct", 0)

    if missing_num_cols:
        avg_missing = sum(
            feature_stats[c]["null_pct"] for c in missing_num_cols
        ) / len(missing_num_cols)

        if avg_missing > 30 or fingerprint.get("high_missing_cols", 0) > 0:
            techniques = ["KNN Imputation", "Iterative Imputation (MICE)"]
        else:
            techniques = ["Median Imputation", "Mean Imputation", "KNN Imputation"]

        recommendations.append({
            "problem": "Missing Numerical Values",
            "affected_features": missing_num_cols[:8],
            "techniques": techniques,
            "primary_technique": techniques[0],
            "reason": (
                f"{len(missing_num_cols)} numerical feature(s) contain missing values "
                f"(average {avg_missing:.1f}% missing). "
                + ("KNN imputation is preferred when missingness is high or structured." 
                   if avg_missing > 30 else
                   "Median imputation is preferred when outliers are present.")
            ),
            "expected_benefit": "Enables models to use all features without dropping rows.",
            "potential_risk": "Imputation introduces assumptions about missing data mechanisms.",
            "priority": "critical" if missing_pct > 20 else "high",
        })

    if missing_cat_cols:
        recommendations.append({
            "problem": "Missing Categorical Values",
            "affected_features": missing_cat_cols[:8],
            "techniques": ["Mode Imputation", "'Unknown' Category"],
            "primary_technique": "Mode Imputation",
            "reason": (
                f"{len(missing_cat_cols)} categorical feature(s) contain missing values. "
                "Mode imputation fills with the most frequent category. "
                "Adding 'Unknown' preserves missingness as a distinct category."
            ),
            "expected_benefit": "Avoids dropping rows with missing categorical values.",
            "potential_risk": "Mode imputation may over-represent common categories.",
            "priority": "high",
        })

    # --- Encoding ---
    cat_cols = [k for k, v in feature_stats.items() if v.get("col_type") == "categorical"]
    high_card_cats = [
        k for k in cat_cols
        if feature_stats[k].get("cardinality_ratio", 0) > 0.5
    ]
    low_card_cats = [k for k in cat_cols if k not in high_card_cats]

    if low_card_cats:
        recommendations.append({
            "problem": "Categorical Feature Encoding",
            "affected_features": low_card_cats[:8],
            "techniques": ["One-Hot Encoding", "Ordinal Encoding"],
            "primary_technique": "One-Hot Encoding",
            "reason": (
                f"{len(low_card_cats)} categorical feature(s) require encoding. "
                "One-hot encoding is suitable for nominal categories with moderate cardinality."
            ),
            "expected_benefit": "Allows ML models to process categorical variables.",
            "potential_risk": "Can increase dimensionality significantly with many categories.",
            "priority": "critical",
        })

    if high_card_cats:
        recommendations.append({
            "problem": "High-Cardinality Categorical Encoding",
            "affected_features": high_card_cats[:5],
            "techniques": ["Target Encoding", "Frequency Encoding", "Hashing"],
            "primary_technique": "Target Encoding",
            "reason": (
                f"{len(high_card_cats)} categorical feature(s) have very high cardinality. "
                "Standard one-hot encoding would create an impractically wide matrix."
            ),
            "expected_benefit": "Encodes high-cardinality features without excessive dimensionality.",
            "potential_risk": "Target encoding can cause leakage if not done within CV folds.",
            "priority": "high",
        })

    # --- Scaling ---
    num_cols = [k for k, v in feature_stats.items() if v.get("col_type") == "numerical"]
    if num_cols:
        outlier_level = fingerprint.get("outlier_level", "low")
        if outlier_level in ("high", "severe"):
            primary_scaler = "RobustScaler"
            scaler_reason = (
                f"Outlier level is {outlier_level}. "
                "RobustScaler uses IQR and is not sensitive to outliers."
            )
        else:
            primary_scaler = "StandardScaler"
            scaler_reason = (
                "Numerical features have varying scales. "
                "StandardScaler centers and scales to unit variance."
            )

        recommendations.append({
            "problem": "Feature Scaling",
            "affected_features": num_cols[:8],
            "techniques": ["StandardScaler", "RobustScaler", "MinMaxScaler"],
            "primary_technique": primary_scaler,
            "reason": scaler_reason,
            "expected_benefit": (
                "Prevents features with large ranges from dominating distance-based "
                "and gradient-based models."
            ),
            "potential_risk": "MinMaxScaler is sensitive to outliers. StandardScaler assumes approximate normality.",
            "priority": "high",
        })

    # --- Skewness ---
    skewed_cols = [
        k for k, v in feature_stats.items()
        if v.get("col_type") == "numerical"
        and abs(v.get("skewness") or 0) > 1.5
    ]
    if skewed_cols:
        recommendations.append({
            "problem": "Skewed Numerical Features",
            "affected_features": skewed_cols[:8],
            "techniques": ["Log Transformation", "Power Transformation (Yeo-Johnson)", "Box-Cox"],
            "primary_technique": "Power Transformation (Yeo-Johnson)",
            "reason": (
                f"{len(skewed_cols)} feature(s) show high skewness (|skew| > 1.5). "
                "Yeo-Johnson handles both positive and negative values and reduces skewness."
            ),
            "expected_benefit": "Reduces skewness, improving performance of linear models.",
            "potential_risk": "Transformation may make features less interpretable.",
            "priority": "moderate",
        })

    # --- Class Imbalance ---
    imbalance = fingerprint.get("class_imbalance", "n/a")
    if imbalance in ("severe", "high", "moderate") and task_type == "classification":
        minority_ratio = fingerprint.get("minority_ratio", 0)

        if imbalance == "severe":
            techniques = ["SMOTE", "Class Weighting", "ADASYN"]
        elif imbalance == "high":
            techniques = ["SMOTE", "Class Weighting"]
        else:
            techniques = ["Class Weighting", "SMOTE"]

        recommendations.append({
            "problem": "Class Imbalance",
            "affected_features": ["target"],
            "techniques": techniques,
            "primary_technique": techniques[0],
            "reason": (
                f"Minority class ratio is {minority_ratio*100:.1f}% (severity: {imbalance}). "
                "Without intervention, models will be biased toward the majority class. "
                "SMOTE must be applied only to training folds to prevent data leakage."
            ),
            "expected_benefit": (
                "Improved minority-class recall and F1 score. "
                "More balanced decision boundaries."
            ),
            "potential_risk": (
                "SMOTE generates synthetic samples — effectiveness varies by dataset. "
                "Oversampling applied to the full dataset before splitting causes data leakage."
            ),
            "priority": "critical" if imbalance == "severe" else "high",
        })

    # --- Feature Redundancy / Selection ---
    redundancy = fingerprint.get("redundancy_level", "low")
    n_cols = fingerprint.get("column_count", 0)

    if redundancy in ("moderate", "high") or n_cols > 30:
        if n_cols > 50:
            techniques = ["L1 Regularization (Lasso)", "Tree-based Importance", "RFE", "PCA"]
            primary = "L1 Regularization (Lasso)"
        elif redundancy == "high":
            techniques = ["Mutual Information", "Correlation-based Selection", "RFE"]
            primary = "Mutual Information"
        else:
            techniques = ["Correlation-based Selection", "Mutual Information", "Tree-based Importance"]
            primary = "Correlation-based Selection"

        high_corr_pairs = fingerprint.get("high_corr_pairs", 0)
        recommendations.append({
            "problem": "Feature Redundancy / High Dimensionality",
            "affected_features": [],
            "techniques": techniques,
            "primary_technique": primary,
            "reason": (
                f"Redundancy level: {redundancy}. "
                f"{high_corr_pairs} highly correlated feature pair(s). "
                f"Dataset has {n_cols} features. "
                "Feature selection reduces overfitting and training time."
            ),
            "expected_benefit": (
                "Reduced dimensionality, less overfitting, faster training, "
                "improved generalization."
            ),
            "potential_risk": (
                "Aggressive selection may remove informative features. "
                "Selection must be performed inside CV folds to prevent leakage."
            ),
            "priority": "high" if redundancy == "high" else "moderate",
        })

    # --- Duplicate Rows ---
    if fingerprint.get("duplicate_pct", 0) > 0:
        recommendations.append({
            "problem": "Duplicate Rows",
            "affected_features": [],
            "techniques": ["Drop Duplicate Rows"],
            "primary_technique": "Drop Duplicate Rows",
            "reason": (
                f"{fingerprint['duplicate_pct']:.2f}% of rows are duplicates. "
                "Duplicates can inflate training accuracy and bias evaluation metrics."
            ),
            "expected_benefit": "Cleaner training set and unbiased evaluation.",
            "potential_risk": "None — removing exact duplicates is always appropriate.",
            "priority": "moderate",
        })

    return recommendations
