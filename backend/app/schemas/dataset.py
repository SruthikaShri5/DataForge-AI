from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime


class DatasetResponse(BaseModel):
    id: str
    user_id: str
    filename: str
    original_filename: str
    size: int
    row_count: Optional[int] = None
    column_count: Optional[int] = None
    task_type: Optional[str] = None
    target_column: Optional[str] = None
    status: str
    file_path: str
    created_at: datetime

    class Config:
        from_attributes = True


class DatasetListResponse(BaseModel):
    datasets: List[DatasetResponse]
    total: int


class SetTaskRequest(BaseModel):
    task_type: str  # "classification" or "regression"
    target_column: str


class DatasetProfileResponse(BaseModel):
    dataset_id: str
    fingerprint: Dict[str, Any]
    health_score: Dict[str, Any]
    risks: List[Dict[str, Any]]
    feature_statistics: Dict[str, Any]
    target_statistics: Optional[Dict[str, Any]] = None
    recommendations: List[Dict[str, Any]]
    created_at: datetime
