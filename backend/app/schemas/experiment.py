from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime


class CreateExperimentRequest(BaseModel):
    dataset_id: str
    mode: str  # "auto" or "manual"
    name: Optional[str] = None
    manual_config: Optional[Dict[str, Any]] = None  # for manual mode


class PredictRequest(BaseModel):
    features: Dict[str, Any]  # {column_name: value, ...}


class ExperimentResponse(BaseModel):
    id: str
    dataset_id: str
    user_id: str
    name: str
    mode: str
    status: str  # queued, running, evaluating, completed, failed
    selected_pipeline: Optional[Dict[str, Any]] = None
    final_metrics: Optional[Dict[str, Any]] = None
    before_metrics: Optional[Dict[str, Any]] = None
    after_metrics: Optional[Dict[str, Any]] = None
    explanation: Optional[Dict[str, Any]] = None
    created_at: datetime
    completed_at: Optional[datetime] = None


class WhatIfRequest(BaseModel):
    config_a: Dict[str, Any]
    config_b: Dict[str, Any]
    description_a: Optional[str] = "Configuration A"
    description_b: Optional[str] = "Configuration B"
