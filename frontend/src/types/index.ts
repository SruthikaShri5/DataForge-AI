export interface User {
  id: string
  name: string
  email: string
  created_at?: string
}

export interface Dataset {
  id: string
  user_id: string
  filename: string
  original_filename: string
  size: number
  row_count: number | null
  column_count: number | null
  task_type: string | null
  target_column: string | null
  status: 'uploaded' | 'profiling' | 'ready' | 'error'
  columns?: string[]
  error_message?: string
  created_at: string
}

export interface FeatureStat {
  name: string
  dtype: string
  col_type: 'numerical' | 'categorical' | 'datetime' | 'unknown'
  count: number
  null_count: number
  null_pct: number
  unique_count: number
  cardinality_ratio: number
  // numerical
  mean?: number | null
  median?: number | null
  std?: number | null
  min?: number | null
  max?: number | null
  q25?: number | null
  q75?: number | null
  skewness?: number | null
  kurtosis?: number | null
  outlier_count?: number
  outlier_pct?: number
  is_constant?: boolean
  is_near_constant?: boolean
  // categorical
  top_value?: string | null
  top_freq?: number
  top_freq_pct?: number
  sample_values?: string[]
}

export interface Fingerprint {
  row_count: number
  column_count: number
  numerical_features: number
  categorical_features: number
  datetime_features: number
  missing_pct: number
  cols_with_missing: number
  high_missing_cols: number
  duplicate_count: number
  duplicate_pct: number
  avg_outlier_pct: number
  outlier_level: 'low' | 'moderate' | 'high' | 'severe'
  avg_skewness: number
  high_skew_cols: number
  constant_cols: number
  near_constant_cols: number
  redundancy_level: 'low' | 'moderate' | 'high'
  high_corr_pairs: number
  moderate_corr_pairs: number
  class_imbalance: 'none' | 'moderate' | 'high' | 'severe' | 'n/a'
  minority_ratio: number | null
  high_card_cols: number
  target_column: string | null
  has_target: boolean
}

export interface HealthScoreComponent {
  score: number
  rationale: string
  weight: number
}

export interface HealthScore {
  overall: number
  grade: 'A' | 'B' | 'C' | 'D' | 'F'
  components: Record<string, HealthScoreComponent>
  interpretation: string
}

export interface Risk {
  risk_type: string
  title: string
  severity: 'low' | 'moderate' | 'high' | 'critical'
  description: string
  affected_columns: string[]
  details: Record<string, unknown>
  recommendation: string
}

export interface Recommendation {
  problem: string
  affected_features: string[]
  techniques: string[]
  primary_technique: string
  reason: string
  expected_benefit: string
  potential_risk: string
  priority: 'critical' | 'high' | 'moderate' | 'low'
}

export interface CorrelationPair {
  feature_a: string
  feature_b: string
  correlation: number
  abs_correlation: number
}

export interface DatasetProfile {
  id: string
  dataset_id: string
  fingerprint: Fingerprint
  health_score: HealthScore
  risks: Risk[]
  feature_statistics: Record<string, FeatureStat>
  target_statistics: Record<string, unknown> | null
  correlation_pairs: CorrelationPair[]
  recommendations: Recommendation[]
  created_at: string
}

export interface PipelineResult {
  pipeline_id: number
  config: PipelineConfig
  description: Record<string, unknown>
  metrics: Metrics
  primary_metric: number
  status: 'success' | 'failed'
}

export interface PipelineConfig {
  model: string
  imputer_numeric: string
  imputer_categorical: string
  scaler: string
  balancing: string
  feature_selection: string | null
  power_transform: boolean
  encode_categorical: boolean
}

export interface Metrics {
  accuracy?: number | null
  f1?: number | null
  precision?: number | null
  recall?: number | null
  roc_auc?: number | null
  mae?: number | null
  mse?: number | null
  rmse?: number | null
  r2?: number | null
  execution_time?: number
  cv_folds?: number
  n_classes?: number
  error?: string
}

export interface Experiment {
  id: string
  user_id: string
  dataset_id: string
  name: string
  mode: 'auto' | 'manual'
  status: 'queued' | 'running' | 'evaluating' | 'completed' | 'failed'
  task_type: string
  target_column: string
  selected_pipeline?: PipelineResult
  final_metrics?: Metrics
  baseline_metrics?: Metrics
  all_results?: PipelineResult[]
  improvement?: Record<string, number | null>
  explanation?: ExplanationResult
  feature_importance?: FeatureImportance
  historical_suggestion?: HistoricalSuggestion
  n_candidates?: number
  n_valid?: number
  numeric_features?: string[]
  categorical_features?: string[]
  error_message?: string
  progress?: number
  progress_step?: string
  created_at: string
  completed_at?: string | null
}

export interface ExplanationResult {
  selected_pipeline: PipelineConfig
  selected_metrics: Metrics
  explanations: Array<{ topic: string; explanation: string }>
  total_pipelines_evaluated: number
}

export interface FeatureImportance {
  method: string
  feature_importance: Record<string, number>
  top_features: string[]
  error?: string
}

export interface HistoricalSuggestion {
  similar_experiments_found: number
  top_similarity: number
  suggested_model: string
  suggested_balancing: string
  historical_avg_score: number
  message: string
  disclaimer: string
}

export interface DashboardStats {
  total_datasets: number
  total_experiments: number
  best_model_score: number | null
  avg_improvement: number | null
}

export interface WhatIfResult {
  config_a: { config: PipelineConfig; metrics: Metrics; status: string }
  config_b: { config: PipelineConfig; metrics: Metrics; status: string }
  comparison: {
    metric_name: string
    score_a: number
    score_b: number
    delta: number
    winner: 'A' | 'B' | 'Tie'
  }
}
