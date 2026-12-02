# DataForge AI — Adaptive ML Platform

An end-to-end AutoML platform that takes a raw CSV file and produces a trained, deployable machine learning model — automatically.

---

## What It Does

| Step | What happens |
|------|-------------|
| **Upload** | User uploads a CSV file |
| **Profile** | System analyzes every column — missing values, outliers, skewness, cardinality |
| **Fingerprint** | 20+ dataset characteristics computed (imbalance level, redundancy, outlier severity…) |
| **Health Score** | 0–100 score across 6 components: completeness, uniqueness, consistency, feature quality, class balance, ML readiness |
| **Risk Detection** | Flags missing data, class imbalance, redundant features, potential data leakage |
| **Auto Optimize** | Generates up to 8 candidate pipelines adapted to the dataset fingerprint, evaluates each with 5-fold cross-validation, selects the best |
| **Explainability** | SHAP values + tree importance show which features drive predictions |
| **Predict** | Enter new feature values → get a prediction from the trained model |
| **Export** | Download the trained model as `.pkl` or the cleaned dataset as CSV |

---

## Architecture

```
frontend/          React + TypeScript + Tailwind (Vite)
backend/
  app/
    api/           FastAPI route handlers
    ml/
      profiling/   Statistical analysis of every column
      fingerprinting/  20+ dataset characteristics
      risk_detection/  Health score + risk flags
      optimization/    Pipeline generation + cross-validation
      explainability/  SHAP + tree importance
      evaluation/      StratifiedKFold CV metrics
    services/      Business logic (experiment lifecycle)
    database/      SQLAlchemy ORM (SQLite)
    reports/       PDF report generation
```

---

## ML Pipeline (How Auto Optimize Works)

1. Load CSV → drop duplicates → separate features (X) and target (y)
2. Read dataset fingerprint to decide which preprocessing to try:
   - High missing % → try KNN imputer
   - High outliers → try RobustScaler
   - Severe class imbalance → try SMOTE / class_weight
   - High redundancy → try mutual_info feature selection
3. Generate up to 8 candidate pipeline configurations
4. For each candidate: build sklearn Pipeline → run StratifiedKFold(5) cross-validation
5. Rank by F1 (classification) or R² (regression)
6. Fit best pipeline on full dataset → compute SHAP importance
7. Save metrics, pipeline config, and feature importance to database

**Key design decision:** SMOTE is embedded inside the sklearn Pipeline so it only applies to training folds — no data leakage.

---

## Models Supported

**Classification:** LogisticRegression, DecisionTree, RandomForest, GradientBoosting, SVM, KNN, XGBoost (if installed)

**Regression:** LinearRegression, RandomForest, GradientBoosting, XGBoost (if installed)

---

## Health Score Components

| Component | Weight | What it measures |
|-----------|--------|-----------------|
| Completeness | 20% | % of non-missing values |
| Uniqueness | 10% | Duplicate row ratio |
| Consistency | 15% | Constant/near-constant columns |
| Feature Quality | 20% | Outlier levels, skewness |
| Class Balance | 15% | Minority class ratio (classification) |
| ML Readiness | 20% | Overall readiness for modeling |

Grades: A ≥ 85 · B ≥ 70 · C ≥ 55 · D ≥ 40 · F < 40

---

## Running Locally

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

App runs at `http://localhost:5173`

---

## Demo Datasets

Four pre-built datasets are available on the Upload page:

| Dataset | Rows | Features | Challenge |
|---------|------|----------|-----------|
| Imbalanced Classification | 3,000 | 18 | 92/8 class split |
| Missing Values | 2,000 | 15 | Up to 25% missing per column |
| Redundant Features | 2,500 | 30 | 20 redundant features |
| Regression | 2,000 | 20 | Skewed target, missing values |

---

## Key Features for Examiner Demo

1. **Upload** `imbalanced_classification.csv` from the Upload page (one click)
2. Set task = Classification, target = `target` → Save
3. View the **Health Score** and **Risk Detection** — shows class imbalance detected
4. Click **Optimize** → watch real-time progress bar
5. View **Pipeline Leaderboard** — see all 8 candidates ranked
6. View **Explainability** tab — SHAP feature importance
7. Click **Predict** → enter feature values → get prediction with class probabilities
8. Click **Export .pkl** → download the trained model
9. Click **Cleaned CSV** → download imputed dataset
10. Click **PDF Report** → download full experiment report

---

## Tech Stack

- **Backend:** Python 3.11, FastAPI, SQLAlchemy, scikit-learn, imbalanced-learn, SHAP, XGBoost, ReportLab
- **Frontend:** React 18, TypeScript, Tailwind CSS v4, Recharts, Vite
- **Database:** SQLite (development), PostgreSQL-compatible
- **Auth:** JWT (7-day tokens)
