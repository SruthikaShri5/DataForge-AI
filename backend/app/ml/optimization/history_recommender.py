"""
Historical similarity-based recommendations.
Compares new dataset fingerprint against stored experiment history
to prioritize strategies that worked on similar datasets.
"""
import numpy as np
from typing import Dict, Any, List, Optional
import logging

logger = logging.getLogger(__name__)

FINGERPRINT_KEYS = [
    "missing_pct",
    "duplicate_pct",
    "avg_outlier_pct",
    "avg_skewness",
    "high_skew_cols",
    "constant_cols",
    "near_constant_cols",
    "high_corr_pairs",
    "high_card_cols",
]


def _encode_fingerprint(fp: Dict[str, Any]) -> np.ndarray:
    """Encode a fingerprint as a numeric vector."""
    vec = []
    for key in FINGERPRINT_KEYS:
        val = fp.get(key, 0)
        if val is None:
            val = 0
        vec.append(float(val))
    # Add categorical codes
    outlier_map = {"low": 0, "moderate": 1, "high": 2, "severe": 3}
    redundancy_map = {"low": 0, "moderate": 1, "high": 2}
    imbalance_map = {"none": 0, "moderate": 1, "high": 2, "severe": 3, "n/a": 0}

    vec.append(outlier_map.get(fp.get("outlier_level", "low"), 0))
    vec.append(redundancy_map.get(fp.get("redundancy_level", "low"), 0))
    vec.append(imbalance_map.get(fp.get("class_imbalance", "n/a"), 0))
    return np.array(vec, dtype=float)


def _cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    norm_a = np.linalg.norm(a)
    norm_b = np.linalg.norm(b)
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return float(np.dot(a, b) / (norm_a * norm_b))


def find_similar_experiments(
    current_fingerprint: Dict[str, Any],
    history: List[Dict[str, Any]],
    top_k: int = 5,
    min_similarity: float = 0.7,
) -> List[Dict[str, Any]]:
    """
    Find experiments from history with similar dataset fingerprints.
    Returns top_k most similar experiments with their similarity scores.
    """
    if not history:
        return []

    current_vec = _encode_fingerprint(current_fingerprint)
    similarities = []

    for record in history:
        stored_fp = record.get("fingerprint", {})
        if not stored_fp:
            continue
        stored_vec = _encode_fingerprint(stored_fp)
        sim = _cosine_similarity(current_vec, stored_vec)
        if sim >= min_similarity:
            similarities.append({**record, "similarity": round(sim, 4)})

    similarities.sort(key=lambda x: x["similarity"], reverse=True)
    return similarities[:top_k]


def generate_historical_suggestions(
    current_fingerprint: Dict[str, Any],
    history: List[Dict[str, Any]],
) -> Optional[Dict[str, Any]]:
    """
    Generate recommendations based on similar historical experiments.
    Returns None if no similar history found.
    """
    similar = find_similar_experiments(current_fingerprint, history)
    if not similar:
        return None

    # Aggregate successful strategies from similar datasets
    strategy_counts: Dict[str, int] = {}
    strategy_scores: Dict[str, List[float]] = {}

    for record in similar:
        config = record.get("selected_config", {})
        score = record.get("primary_metric", 0)
        if not config or score <= 0:
            continue

        model = config.get("model", "unknown")
        balancing = config.get("balancing", "none")
        fs = config.get("feature_selection", "none")

        key = f"{model}+{balancing}+{fs}"
        strategy_counts[key] = strategy_counts.get(key, 0) + 1
        if key not in strategy_scores:
            strategy_scores[key] = []
        strategy_scores[key].append(score)

    if not strategy_counts:
        return None

    # Find best strategy by average score
    best_strategy = max(
        strategy_scores.items(),
        key=lambda x: np.mean(x[1])
    )
    best_key = best_strategy[0]
    avg_score = round(float(np.mean(best_strategy[1])), 4)

    model, balancing, fs = best_key.split("+")

    return {
        "similar_experiments_found": len(similar),
        "top_similarity": similar[0]["similarity"] if similar else 0,
        "suggested_model": model,
        "suggested_balancing": balancing,
        "suggested_feature_selection": fs if fs != "none" else None,
        "historical_avg_score": avg_score,
        "message": (
            f"Based on {len(similar)} similar historical experiment(s), "
            f"{model} with {balancing} balancing "
            f"{'and ' + fs + ' feature selection' if fs != 'none' else ''} "
            f"achieved an average primary metric of {avg_score:.4f}. "
            "This strategy will be prioritized during evaluation. "
            "This is a recommendation based on similarity — not a guarantee."
        ),
        "disclaimer": (
            "Historical recommendations are based on dataset fingerprint similarity "
            "and are used to prioritize evaluation order, not to skip validation."
        ),
    }
