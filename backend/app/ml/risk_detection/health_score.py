"""
Dataset Health Score — transparent, deterministic calculation.
Score 0–100 based on multiple weighted components.
"""
from typing import Dict, Any, List


COMPONENT_WEIGHTS = {
    "completeness": 0.20,
    "uniqueness": 0.10,
    "consistency": 0.15,
    "feature_quality": 0.20,
    "class_balance": 0.15,
    "ml_readiness": 0.20,
}


def calculate_health_score(
    fingerprint: Dict[str, Any],
    profile: Dict[str, Any],
    risks: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Compute a transparent health score.
    Returns score breakdown and overall score (0–100).
    All components are explained.
    """
    components = {}

    # 1. Completeness: penalize missing data
    missing_pct = fingerprint.get("missing_pct", 0)
    completeness = max(0.0, 100 - missing_pct * 2.5)
    n_missing_cols = fingerprint.get("cols_with_missing", 0)
    components["completeness"] = {
        "score": round(completeness),
        "rationale": (
            f"Average missingness: {missing_pct:.1f}%. "
            + ("No missing values." if missing_pct == 0
               else f"{n_missing_cols} column(s) have missing values.")
        ),
        "weight": COMPONENT_WEIGHTS["completeness"],
    }

    # 2. Uniqueness: penalize duplicates
    dup_pct = fingerprint.get("duplicate_pct", 0)
    uniqueness = max(0.0, 100 - dup_pct * 5)
    components["uniqueness"] = {
        "score": round(uniqueness),
        "rationale": (
            f"Duplicate rows: {fingerprint.get('duplicate_count', 0)} "
            f"({dup_pct:.2f}% of total rows)."
        ),
        "weight": COMPONENT_WEIGHTS["uniqueness"],
    }

    # 3. Consistency: penalize constant features, high cardinality, extreme skew
    constant_penalty = min(40, fingerprint.get("constant_cols", 0) * 10
                           + fingerprint.get("near_constant_cols", 0) * 5)
    high_card_penalty = min(20, fingerprint.get("high_card_cols", 0) * 5)
    skew_penalty = min(20, fingerprint.get("high_skew_cols", 0) * 3)
    consistency = max(0.0, 100 - constant_penalty - high_card_penalty - skew_penalty)
    components["consistency"] = {
        "score": round(consistency),
        "rationale": (
            f"Constant features: {fingerprint.get('constant_cols', 0)}, "
            f"near-constant: {fingerprint.get('near_constant_cols', 0)}, "
            f"high-cardinality categoricals: {fingerprint.get('high_card_cols', 0)}, "
            f"highly skewed features: {fingerprint.get('high_skew_cols', 0)}."
        ),
        "weight": COMPONENT_WEIGHTS["consistency"],
    }

    # 4. Feature Quality: penalize outliers and redundancy
    outlier_penalty = min(40, fingerprint.get("avg_outlier_pct", 0) * 2)
    redundancy = fingerprint.get("redundancy_level", "low")
    redundancy_penalty = {"low": 0, "moderate": 15, "high": 30}.get(redundancy, 0)
    feature_quality = max(0.0, 100 - outlier_penalty - redundancy_penalty)
    components["feature_quality"] = {
        "score": round(feature_quality),
        "rationale": (
            f"Average outlier rate: {fingerprint.get('avg_outlier_pct', 0):.1f}%, "
            f"feature redundancy level: {redundancy}."
        ),
        "weight": COMPONENT_WEIGHTS["feature_quality"],
    }

    # 5. Class Balance (only for classification targets)
    imbalance = fingerprint.get("class_imbalance", "n/a")
    if imbalance == "n/a":
        # Regression target — give neutral score
        class_balance_score = 70
        balance_rationale = "Not applicable (regression task or no target set)."
    else:
        balance_map = {"none": 100, "moderate": 70, "high": 45, "severe": 20}
        class_balance_score = balance_map.get(imbalance, 70)
        minority_ratio = fingerprint.get("minority_ratio")
        balance_rationale = (
            f"Class imbalance severity: {imbalance}. "
            + (f"Minority class ratio: {minority_ratio*100:.1f}%." if minority_ratio else "")
        )
    components["class_balance"] = {
        "score": round(class_balance_score),
        "rationale": balance_rationale,
        "weight": COMPONENT_WEIGHTS["class_balance"],
    }

    # 6. ML Readiness: reward sufficient rows, penalize issues
    n_rows = fingerprint.get("row_count", 0)
    n_cols = fingerprint.get("column_count", 0)

    row_score = (
        100 if n_rows >= 10000
        else 80 if n_rows >= 1000
        else 60 if n_rows >= 200
        else 30 if n_rows >= 50
        else 10
    )
    has_target_penalty = 0 if fingerprint.get("has_target") else 20
    leakage_risk = any(r["risk_type"] == "potential_leakage" for r in risks)
    leakage_penalty = 15 if leakage_risk else 0

    ml_readiness = max(0.0, row_score - has_target_penalty - leakage_penalty)
    components["ml_readiness"] = {
        "score": round(ml_readiness),
        "rationale": (
            f"Dataset has {n_rows:,} rows and {n_cols} features. "
            + ("Target column set. " if fingerprint.get("has_target") else "No target column set. ")
            + ("Potential leakage detected — score penalized." if leakage_risk else "No leakage signals.")
        ),
        "weight": COMPONENT_WEIGHTS["ml_readiness"],
    }

    # Overall weighted score
    overall = sum(
        comp["score"] * comp["weight"]
        for comp in components.values()
    )
    overall = round(overall)

    grade = (
        "A" if overall >= 85
        else "B" if overall >= 70
        else "C" if overall >= 55
        else "D" if overall >= 40
        else "F"
    )

    return {
        "overall": overall,
        "grade": grade,
        "components": components,
        "interpretation": _interpret_score(overall),
    }


def _interpret_score(score: int) -> str:
    if score >= 85:
        return "Excellent dataset quality. Minimal preprocessing required."
    elif score >= 70:
        return "Good dataset quality. Some preprocessing will improve model performance."
    elif score >= 55:
        return "Moderate quality. Significant preprocessing is recommended before training."
    elif score >= 40:
        return "Poor quality. Multiple data issues need to be addressed."
    else:
        return "Very poor quality. The dataset requires substantial cleaning and investigation."
