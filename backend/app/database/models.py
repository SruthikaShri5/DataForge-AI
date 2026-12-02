"""
SQLAlchemy ORM models — all tables for DataForge AI.
JSON columns store flexible ML metadata (fingerprints, metrics, configs, etc.)
"""
from sqlalchemy import (
    Column, String, Integer, Float, Boolean,
    DateTime, Text, ForeignKey, BigInteger
)
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.sqlite import JSON
from datetime import datetime
import uuid

from app.database.base import Base


def _uuid() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id            = Column(String, primary_key=True, default=_uuid)
    name          = Column(String, nullable=False)
    email         = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    created_at    = Column(DateTime, default=datetime.utcnow)
    updated_at    = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    datasets    = relationship("Dataset",    back_populates="user", cascade="all, delete-orphan")
    experiments = relationship("Experiment", back_populates="user", cascade="all, delete-orphan")


class Dataset(Base):
    __tablename__ = "datasets"

    id                = Column(String, primary_key=True, default=_uuid)
    user_id           = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    filename          = Column(String, nullable=False)
    original_filename = Column(String, nullable=False)
    file_path         = Column(String, nullable=False)
    size              = Column(BigInteger, default=0)
    row_count         = Column(Integer, nullable=True)
    column_count      = Column(Integer, nullable=True)
    task_type         = Column(String, nullable=True)
    target_column     = Column(String, nullable=True)
    status            = Column(String, default="uploaded")   # uploaded|profiling|ready|error
    columns_list      = Column(JSON, default=list)           # list of column names
    error_message     = Column(Text, nullable=True)
    created_at        = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at        = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user    = relationship("User",    back_populates="datasets")
    profile = relationship("DatasetProfile", back_populates="dataset", uselist=False, cascade="all, delete-orphan")
    experiments = relationship("Experiment", back_populates="dataset")


class DatasetProfile(Base):
    __tablename__ = "dataset_profiles"

    id               = Column(String, primary_key=True, default=_uuid)
    dataset_id       = Column(String, ForeignKey("datasets.id"), unique=True, nullable=False, index=True)
    fingerprint      = Column(JSON, default=dict)
    health_score     = Column(JSON, default=dict)
    risks            = Column(JSON, default=list)
    feature_statistics = Column(JSON, default=dict)
    target_statistics  = Column(JSON, nullable=True)
    correlation_pairs  = Column(JSON, default=list)
    recommendations    = Column(JSON, default=list)
    created_at       = Column(DateTime, default=datetime.utcnow)
    updated_at       = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    dataset = relationship("Dataset", back_populates="profile")


class Experiment(Base):
    __tablename__ = "experiments"

    id                = Column(String, primary_key=True, default=_uuid)
    user_id           = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    dataset_id        = Column(String, ForeignKey("datasets.id"), nullable=False, index=True)
    name              = Column(String, nullable=False)
    mode              = Column(String, nullable=False)           # auto|manual
    status            = Column(String, default="queued")         # queued|running|evaluating|completed|failed
    task_type         = Column(String, nullable=True)
    target_column     = Column(String, nullable=True)
    manual_config     = Column(JSON, nullable=True)
    selected_pipeline = Column(JSON, nullable=True)
    final_metrics     = Column(JSON, nullable=True)
    baseline_metrics  = Column(JSON, nullable=True)
    all_results       = Column(JSON, nullable=True)
    improvement       = Column(JSON, nullable=True)
    explanation       = Column(JSON, nullable=True)
    feature_importance = Column(JSON, nullable=True)
    historical_suggestion = Column(JSON, nullable=True)
    n_candidates      = Column(Integer, nullable=True)
    n_valid           = Column(Integer, nullable=True)
    numeric_features  = Column(JSON, nullable=True)
    categorical_features = Column(JSON, nullable=True)
    error_message     = Column(Text, nullable=True)
    progress          = Column(Integer, default=0)
    progress_step     = Column(String, default="Queued")
    created_at        = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at        = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    completed_at      = Column(DateTime, nullable=True)

    user    = relationship("User",    back_populates="experiments")
    dataset = relationship("Dataset", back_populates="experiments")
    pipelines = relationship("Pipeline", back_populates="experiment", cascade="all, delete-orphan")
    report    = relationship("Report",   back_populates="experiment", uselist=False, cascade="all, delete-orphan")


class Pipeline(Base):
    __tablename__ = "pipelines"

    id              = Column(String, primary_key=True, default=_uuid)
    experiment_id   = Column(String, ForeignKey("experiments.id"), nullable=False, index=True)
    pipeline_id     = Column(Integer, nullable=True)
    preprocessing   = Column(JSON, default=dict)
    feature_selection = Column(String, nullable=True)
    balancing       = Column(String, nullable=True)
    model           = Column(String, nullable=True)
    metrics         = Column(JSON, default=dict)
    execution_time  = Column(Float, nullable=True)
    status          = Column(String, default="unknown")
    primary_metric  = Column(Float, nullable=True)
    created_at      = Column(DateTime, default=datetime.utcnow)

    experiment = relationship("Experiment", back_populates="pipelines")


class Report(Base):
    __tablename__ = "reports"

    id            = Column(String, primary_key=True, default=_uuid)
    experiment_id = Column(String, ForeignKey("experiments.id"), unique=True, nullable=False, index=True)
    report_path   = Column(String, nullable=False)
    created_at    = Column(DateTime, default=datetime.utcnow)

    experiment = relationship("Experiment", back_populates="report")


class OptimizationHistory(Base):
    __tablename__ = "optimization_history"

    id              = Column(String, primary_key=True, default=_uuid)
    user_id         = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    dataset_id      = Column(String, nullable=True)
    fingerprint     = Column(JSON, default=dict)
    selected_config = Column(JSON, default=dict)
    primary_metric  = Column(Float, nullable=True)
    task_type       = Column(String, nullable=True)
    created_at      = Column(DateTime, default=datetime.utcnow)
