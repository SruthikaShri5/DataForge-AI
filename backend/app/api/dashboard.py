from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.api.deps import get_current_user
from app.database.base import get_db
from app.database.models import Dataset, Experiment, User

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("")
async def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    uid = current_user.id

    total_datasets = (await db.execute(
        select(func.count()).select_from(Dataset).where(Dataset.user_id == uid)
    )).scalar()

    total_experiments = (await db.execute(
        select(func.count()).select_from(Experiment).where(Experiment.user_id == uid)
    )).scalar()

    # Best score
    best_score = None
    best_exp_res = await db.execute(
        select(Experiment)
        .where(Experiment.user_id == uid, Experiment.status == "completed")
        .order_by(Experiment.created_at.desc())
        .limit(50)
    )
    completed = best_exp_res.scalars().all()

    for exp in completed:
        m = exp.final_metrics or {}
        score = m.get("f1") or m.get("r2")
        if score is not None:
            if best_score is None or score > best_score:
                best_score = score

    # Avg improvement
    improvements = []
    for exp in completed:
        imp = exp.improvement or {}
        delta = imp.get("f1_improvement") or imp.get("r2_improvement")
        if delta is not None:
            improvements.append(delta)
    avg_improvement = round(sum(improvements) / len(improvements), 4) if improvements else None

    # Recent datasets
    ds_res = await db.execute(
        select(Dataset).where(Dataset.user_id == uid)
        .order_by(Dataset.created_at.desc()).limit(5)
    )
    recent_datasets = [_ds(d) for d in ds_res.scalars().all()]

    # Recent experiments
    exp_res = await db.execute(
        select(Experiment).where(Experiment.user_id == uid)
        .order_by(Experiment.created_at.desc()).limit(5)
    )
    recent_experiments = [_exp(e) for e in exp_res.scalars().all()]

    return {
        "stats": {
            "total_datasets": total_datasets,
            "total_experiments": total_experiments,
            "best_model_score": best_score,
            "avg_improvement": avg_improvement,
        },
        "recent_datasets": recent_datasets,
        "recent_experiments": recent_experiments,
    }


def _ds(d: Dataset) -> dict:
    return {
        "id": d.id, "original_filename": d.original_filename, "filename": d.filename,
        "size": d.size, "row_count": d.row_count, "column_count": d.column_count,
        "task_type": d.task_type, "status": d.status,
        "created_at": d.created_at.isoformat() if d.created_at else None,
    }


def _exp(e: Experiment) -> dict:
    return {
        "id": e.id, "name": e.name, "mode": e.mode,
        "task_type": e.task_type, "status": e.status,
        "final_metrics": e.final_metrics,
        "improvement": e.improvement,
        "created_at": e.created_at.isoformat() if e.created_at else None,
    }
