"""
Generate demo datasets for DataForge AI.
Run: python demo_data/generate_demos.py
"""
import numpy as np
import pandas as pd
from sklearn.datasets import make_classification, make_regression
import os

np.random.seed(42)
OUT = os.path.dirname(os.path.abspath(__file__))


def save(df, name):
    path = os.path.join(OUT, name)
    df.to_csv(path, index=False)
    print(f"Saved {path}  ({len(df)} rows, {len(df.columns)} cols)")


# 1. Imbalanced classification
X, y = make_classification(
    n_samples=3000, n_features=18, n_informative=10, n_redundant=4,
    weights=[0.92, 0.08], flip_y=0.01, random_state=42
)
df = pd.DataFrame(X, columns=[f"feature_{i}" for i in range(18)])
df["target"] = y
# Inject missing values
for col in ["feature_0", "feature_3", "feature_7"]:
    mask = np.random.choice([True, False], size=len(df), p=[0.08, 0.92])
    df.loc[mask, col] = np.nan
save(df, "imbalanced_classification.csv")


# 2. Missing-value classification
X, y = make_classification(
    n_samples=2000, n_features=10, n_informative=7, n_redundant=2,
    weights=[0.55, 0.45], random_state=42
)
df = pd.DataFrame(X, columns=[f"num_{i}" for i in range(10)])
# Add categorical features
cats = ["A", "B", "C", "D"]
for i in range(5):
    df[f"cat_{i}"] = np.random.choice(cats, size=len(df))
df["target"] = y
# Heavy missingness
for col in df.columns[:8]:
    pct = np.random.uniform(0.05, 0.25)
    mask = np.random.random(len(df)) < pct
    df.loc[mask, col] = np.nan
save(df, "missing_values_classification.csv")


# 3. Redundant features classification
X, y = make_classification(
    n_samples=2500, n_features=30, n_informative=6, n_redundant=20,
    n_repeated=4, weights=[0.6, 0.4], random_state=42
)
df = pd.DataFrame(X, columns=[f"feat_{i}" for i in range(30)])
df["target"] = y
save(df, "redundant_features_classification.csv")


# 4. Regression dataset
X, y = make_regression(
    n_samples=2000, n_features=20, n_informative=12,
    noise=15, random_state=42
)
df = pd.DataFrame(X, columns=[f"x_{i}" for i in range(20)])
df["price"] = y
# Apply log-like transformation to create skew
df["x_0"] = np.exp(df["x_0"].clip(-3, 3))
df["x_1"] = df["x_1"] ** 2
# Some missingness
for col in ["x_2", "x_5", "x_10"]:
    mask = np.random.random(len(df)) < 0.06
    df.loc[mask, col] = np.nan
save(df, "regression_dataset.csv")

print("\nAll demo datasets generated.")
