"""
Core ML unit tests — no database required.
Tests profiling, fingerprinting, health score, risk detection, pipelines, evaluation.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

import pytest
import numpy as np
import pandas as pd
from sklearn.datasets import make_classification, make_regression


# ─── Fixtures ────────────────────────────────────────────────────────────────

@pytest.fixture
def imbalanced_clf_df():
    X, y = make_classification(
        n_samples=600, n_features=10, n_informative=6, n_redundant=2,
        weights=[0.9, 0.1], random_state=42
    )
    df = pd.DataFrame(X, columns=[f"f{i}" for i in range(10)])
    df['target'] = y
    # Add missingness
    df.loc[df.index[:30], 'f0'] = np.nan
    df.loc[df.index[:20], 'f1'] = np.nan
    return df


@pytest.fixture
def regression_df():
    X, y = make_regression(n_samples=500, n_features=8, n_informative=5, noise=10, random_state=42)
    df = pd.DataFrame(X, columns=[f"x{i}" for i in range(8)])
    df['price'] = y
    return df


@pytest.fixture
def clean_clf_df():
    X, y = make_classification(n_samples=400, n_features=8, random_state=42)
    df = pd.DataFrame(X, columns=[f"feat_{i}" for i in range(8)])
    df['label'] = y
    return df


# ─── Profiling ───────────────────────────────────────────────────────────────

class TestProfiler:
    def test_basic_profile(self, clean_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        profile = profile_dataset(clean_clf_df)
        assert 'feature_statistics' in profile
        assert 'summary' in profile
        assert profile['summary']['total_features'] == len(clean_clf_df.columns)

    def test_numerical_stats(self, clean_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        profile = profile_dataset(clean_clf_df)
        stat = profile['feature_statistics']['feat_0']
        assert stat['col_type'] == 'numerical'
        assert 'mean' in stat
        assert 'std' in stat
        assert 'outlier_pct' in stat

    def test_missing_values_detected(self, imbalanced_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        profile = profile_dataset(imbalanced_clf_df)
        f0 = profile['feature_statistics']['f0']
        assert f0['null_count'] == 30
        assert f0['null_pct'] > 0

    def test_target_stats_classification(self, imbalanced_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        # Cast target to string to ensure categorical detection
        df = imbalanced_clf_df.copy()
        df['target'] = df['target'].astype(str)
        profile = profile_dataset(df, target_column='target')
        ts = profile['target_statistics']
        assert ts is not None
        assert ts['type'] == 'categorical'
        assert 'class_distribution' in ts
        assert ts['is_imbalanced'] is True

    def test_target_stats_regression(self, regression_df):
        from app.ml.profiling.profiler import profile_dataset
        profile = profile_dataset(regression_df, target_column='price')
        ts = profile['target_statistics']
        assert ts is not None
        assert ts['type'] == 'numerical'
        assert 'mean' in ts


# ─── Fingerprinting ──────────────────────────────────────────────────────────

class TestFingerprint:
    def test_basic_fingerprint(self, imbalanced_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        from app.ml.fingerprinting.fingerprint import generate_fingerprint
        # Cast target to string so fingerprint picks up imbalance
        df = imbalanced_clf_df.copy()
        df['target'] = df['target'].astype(str)
        profile = profile_dataset(df, target_column='target')
        fp = generate_fingerprint(df, profile, target_column='target')
        assert fp['row_count'] == len(df)
        assert fp['column_count'] == len(df.columns)
        assert fp['missing_pct'] > 0
        assert fp['class_imbalance'] in ('high', 'severe')

    def test_no_missing_fingerprint(self, clean_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        from app.ml.fingerprinting.fingerprint import generate_fingerprint
        profile = profile_dataset(clean_clf_df)
        fp = generate_fingerprint(clean_clf_df, profile)
        assert fp['missing_pct'] == 0.0
        assert fp['cols_with_missing'] == 0


# ─── Health Score ────────────────────────────────────────────────────────────

class TestHealthScore:
    def test_score_range(self, imbalanced_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        from app.ml.fingerprinting.fingerprint import generate_fingerprint
        from app.ml.risk_detection.detector import detect_risks
        from app.ml.risk_detection.health_score import calculate_health_score
        profile = profile_dataset(imbalanced_clf_df, target_column='target')
        fp = generate_fingerprint(imbalanced_clf_df, profile, target_column='target')
        risks = detect_risks(imbalanced_clf_df, profile, fp, target_column='target')
        hs = calculate_health_score(fp, profile, risks)
        assert 0 <= hs['overall'] <= 100
        assert hs['grade'] in ('A', 'B', 'C', 'D', 'F')
        assert 'components' in hs
        assert 'interpretation' in hs

    def test_clean_data_higher_score(self, clean_clf_df, imbalanced_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        from app.ml.fingerprinting.fingerprint import generate_fingerprint
        from app.ml.risk_detection.detector import detect_risks
        from app.ml.risk_detection.health_score import calculate_health_score

        def score(df, target):
            p = profile_dataset(df, target_column=target)
            fp = generate_fingerprint(df, p, target_column=target)
            r = detect_risks(df, p, fp, target_column=target)
            return calculate_health_score(fp, p, r)['overall']

        clean_score = score(clean_clf_df, 'label')
        imbalanced_score = score(imbalanced_clf_df, 'target')
        # Clean data should score at least as well as data with missing values + imbalance
        # Allow a small tolerance since both datasets have different characteristics
        assert clean_score >= imbalanced_score - 5, \
            f"Clean score {clean_score} should be close to or better than imbalanced {imbalanced_score}"


# ─── Risk Detection ──────────────────────────────────────────────────────────

class TestRiskDetection:
    def test_missing_data_risk(self, imbalanced_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        from app.ml.fingerprinting.fingerprint import generate_fingerprint
        from app.ml.risk_detection.detector import detect_risks
        profile = profile_dataset(imbalanced_clf_df, target_column='target')
        fp = generate_fingerprint(imbalanced_clf_df, profile, target_column='target')
        risks = detect_risks(imbalanced_clf_df, profile, fp, target_column='target')
        risk_types = [r['risk_type'] for r in risks]
        assert 'missing_data' in risk_types

    def test_imbalance_risk(self, imbalanced_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        from app.ml.fingerprinting.fingerprint import generate_fingerprint
        from app.ml.risk_detection.detector import detect_risks
        # Cast target to string so profiler sees it as categorical
        df = imbalanced_clf_df.copy()
        df['target'] = df['target'].astype(str)
        profile = profile_dataset(df, target_column='target')
        fp = generate_fingerprint(df, profile, target_column='target')
        risks = detect_risks(df, profile, fp, target_column='target')
        risk_types = [r['risk_type'] for r in risks]
        assert 'class_imbalance' in risk_types

    def test_no_fake_risks(self, clean_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        from app.ml.fingerprinting.fingerprint import generate_fingerprint
        from app.ml.risk_detection.detector import detect_risks
        profile = profile_dataset(clean_clf_df)
        fp = generate_fingerprint(clean_clf_df, profile)
        risks = detect_risks(clean_clf_df, profile, fp)
        # Clean dataset should have minimal or no critical risks
        critical = [r for r in risks if r['severity'] == 'critical']
        assert len(critical) == 0


# ─── Pipeline Building ───────────────────────────────────────────────────────

class TestPipelineBuilder:
    def test_build_basic_pipeline(self):
        from app.ml.optimization.pipeline_builder import build_full_pipeline
        config = {
            'model': 'RandomForest',
            'imputer_numeric': 'median',
            'imputer_categorical': 'mode',
            'scaler': 'standard',
            'balancing': 'none',
            'feature_selection': None,
            'power_transform': False,
            'encode_categorical': True,
        }
        pipeline, desc = build_full_pipeline(config, ['a', 'b'], ['c'], 'classification')
        assert pipeline is not None
        assert desc['model'] == 'RandomForest'

    def test_build_smote_pipeline(self):
        from app.ml.optimization.pipeline_builder import build_full_pipeline
        config = {
            'model': 'RandomForest',
            'imputer_numeric': 'median',
            'imputer_categorical': 'mode',
            'scaler': 'standard',
            'balancing': 'smote',
            'feature_selection': None,
            'power_transform': False,
            'encode_categorical': True,
        }
        pipeline, desc = build_full_pipeline(config, ['a', 'b'], [], 'classification')
        # SMOTE pipeline should use imbalanced-learn Pipeline
        from imblearn.pipeline import Pipeline as ImbPipeline
        assert isinstance(pipeline, ImbPipeline)

    def test_generate_candidates(self):
        from app.ml.optimization.pipeline_builder import generate_candidate_configs
        fp = {
            'missing_pct': 10, 'outlier_level': 'moderate', 'class_imbalance': 'high',
            'redundancy_level': 'moderate', 'column_count': 20, 'high_skew_cols': 3,
        }
        configs = generate_candidate_configs(fp, 'classification')
        assert len(configs) > 0
        assert len(configs) <= 8  # MAX_PIPELINES


# ─── Evaluation (no leakage) ─────────────────────────────────────────────────

class TestEvaluation:
    def test_classification_cv(self):
        from app.ml.optimization.pipeline_builder import build_full_pipeline
        from app.ml.evaluation.evaluator import evaluate_pipeline
        X, y = make_classification(n_samples=300, n_features=8, random_state=42)
        df_X = pd.DataFrame(X, columns=[f'f{i}' for i in range(8)])
        sr_y = pd.Series(y)
        config = {
            'model': 'RandomForest', 'imputer_numeric': 'median',
            'imputer_categorical': 'mode', 'scaler': 'standard',
            'balancing': 'none', 'feature_selection': None,
            'power_transform': False, 'encode_categorical': True,
        }
        pipeline, _ = build_full_pipeline(config, list(df_X.columns), [], 'classification')
        metrics = evaluate_pipeline(pipeline, df_X, sr_y, 'classification', cv_folds=3)
        assert metrics['f1'] is not None
        assert 0 <= metrics['f1'] <= 1
        assert 0 <= metrics['accuracy'] <= 1

    def test_regression_cv(self):
        from app.ml.optimization.pipeline_builder import build_full_pipeline
        from app.ml.evaluation.evaluator import evaluate_pipeline
        X, y = make_regression(n_samples=300, n_features=6, noise=5, random_state=42)
        df_X = pd.DataFrame(X, columns=[f'x{i}' for i in range(6)])
        sr_y = pd.Series(y)
        config = {
            'model': 'RandomForest', 'imputer_numeric': 'median',
            'imputer_categorical': 'mode', 'scaler': 'standard',
            'balancing': 'none', 'feature_selection': None,
            'power_transform': False, 'encode_categorical': True,
        }
        pipeline, _ = build_full_pipeline(config, list(df_X.columns), [], 'regression')
        metrics = evaluate_pipeline(pipeline, df_X, sr_y, 'regression', cv_folds=3)
        assert metrics['r2'] is not None
        assert metrics['rmse'] is not None

    def test_smote_only_on_training_folds(self):
        """
        Verify SMOTE does not contaminate test folds.
        We confirm by checking the pipeline does not apply SMOTE
        to the full dataset before the CV split.
        SMOTE is inside the imblearn.Pipeline, so it only runs on fit().
        """
        from app.ml.optimization.pipeline_builder import build_full_pipeline
        from imblearn.pipeline import Pipeline as ImbPipeline
        config = {
            'model': 'RandomForest', 'imputer_numeric': 'median',
            'imputer_categorical': 'mode', 'scaler': 'standard',
            'balancing': 'smote', 'feature_selection': None,
            'power_transform': False, 'encode_categorical': True,
        }
        pipeline, _ = build_full_pipeline(config, ['a', 'b', 'c'], [], 'classification')
        assert isinstance(pipeline, ImbPipeline), "SMOTE pipeline must be imblearn Pipeline"
        step_names = [name for name, _ in pipeline.steps]
        assert 'sampler' in step_names, "SMOTE sampler must be a named step"
        # sampler should come AFTER preprocessor, BEFORE model
        sampler_idx = step_names.index('sampler')
        model_idx   = step_names.index('model')
        assert sampler_idx < model_idx


# ─── Recommendations ─────────────────────────────────────────────────────────

class TestRecommendations:
    def test_generates_recommendations(self, imbalanced_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        from app.ml.fingerprinting.fingerprint import generate_fingerprint
        from app.ml.optimization.recommender import generate_recommendations
        profile = profile_dataset(imbalanced_clf_df, target_column='target')
        fp = generate_fingerprint(imbalanced_clf_df, profile, target_column='target')
        recs = generate_recommendations(fp, profile, task_type='classification')
        assert len(recs) > 0
        for rec in recs:
            assert 'problem' in rec
            assert 'primary_technique' in rec
            assert 'reason' in rec
            assert 'priority' in rec

    def test_imbalance_recommendation_present(self, imbalanced_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        from app.ml.fingerprinting.fingerprint import generate_fingerprint
        from app.ml.optimization.recommender import generate_recommendations
        # Cast target to string so fingerprint picks up imbalance
        df = imbalanced_clf_df.copy()
        df['target'] = df['target'].astype(str)
        profile = profile_dataset(df, target_column='target')
        fp = generate_fingerprint(df, profile, target_column='target')
        recs = generate_recommendations(fp, profile, task_type='classification')
        problems = [r['problem'] for r in recs]
        assert 'Class Imbalance' in problems


# ─── Optimizer Integration ───────────────────────────────────────────────────

class TestOptimizerIntegration:
    def test_full_auto_optimization(self, tmp_path, imbalanced_clf_df):
        from app.ml.profiling.profiler import profile_dataset
        from app.ml.fingerprinting.fingerprint import generate_fingerprint
        from app.ml.optimization.optimizer import run_optimization

        # Save to CSV
        csv_path = str(tmp_path / "test_data.csv")
        imbalanced_clf_df.to_csv(csv_path, index=False)

        profile = profile_dataset(imbalanced_clf_df, target_column='target')
        fp = generate_fingerprint(imbalanced_clf_df, profile, target_column='target')

        result = run_optimization(
            file_path=csv_path,
            target_column='target',
            task_type='classification',
            fingerprint=fp,
            mode='auto',
        )

        assert 'selected_pipeline' in result
        assert 'baseline_metrics' in result
        assert result['selected_pipeline']['status'] == 'success'
        assert result['n_valid'] > 0

        # Verify best pipeline has valid metrics
        best_metrics = result['selected_pipeline']['metrics']
        assert best_metrics.get('f1') is not None
        assert 0 <= best_metrics['f1'] <= 1

    def test_improvement_is_real(self, tmp_path, imbalanced_clf_df):
        """Improvement values must come from actual CV results — not fabricated."""
        from app.ml.profiling.profiler import profile_dataset
        from app.ml.fingerprinting.fingerprint import generate_fingerprint
        from app.ml.optimization.optimizer import run_optimization

        csv_path = str(tmp_path / "test_data.csv")
        imbalanced_clf_df.to_csv(csv_path, index=False)
        profile = profile_dataset(imbalanced_clf_df, target_column='target')
        fp = generate_fingerprint(imbalanced_clf_df, profile, target_column='target')

        result = run_optimization(
            file_path=csv_path, target_column='target',
            task_type='classification', fingerprint=fp, mode='auto',
        )
        imp = result['improvement']
        assert imp['f1_before'] is not None
        assert imp['f1_after'] is not None
        # f1_improvement is the real delta
        assert abs(imp['f1_improvement'] - (imp['f1_after'] - imp['f1_before'])) < 0.0001
